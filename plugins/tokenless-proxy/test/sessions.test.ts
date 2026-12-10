// The sessions while the app runs (src/server/sessions.ts): opening one
// takes its port and starts its browser on its own profile folder, closing
// it (or closing the browser window) lets the port go, and each session's
// calls reach its own browser only. The browsers are fakes; the ports are
// real.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";
import { ConflictError, createManager, NotFoundError, type SessionManager } from "../src/server/sessions";
import { profileDir, readSessions } from "../src/server/store";
import { call, fakeBrowsers, freshHome, refused, response, type FakeBrowsers } from "./fakes";

let home: string;
let fakes: FakeBrowsers;
let manager: SessionManager;

beforeEach(() => {
  home = freshHome();
  fakes = fakeBrowsers((request, browser) => response(200, `${browser.options.profileDir} ${request.url}`));
  manager = createManager();
});

afterEach(async () => {
  await manager.closeAll();
  fakes.restore();
});

test("an open session forwards on its port; a closed one does not", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"], startUrl: "https://portal.example.com/login" });
  expect(made).toMatchObject({ name: "Portal", port: 48880, state: "closed" });
  expect(await refused(made.port)).toBe(true);

  const open = await manager.open(made.id);
  expect(open).toMatchObject({ state: "open", browser: "Chrome" });
  expect(fakes.launched).toHaveLength(1);
  // Its own profile folder, made before the browser starts, and its start page.
  expect(fakes.launched[0]!.options.profileDir).toBe(join(home, "tokenless-proxy", "profiles", made.id));
  expect(existsSync(profileDir(made.id))).toBe(true);
  expect(fakes.launched[0]!.options.startUrl).toBe("https://portal.example.com/login");

  const answer = await call(made.port, "/https://portal.example.com/api/me");
  expect(answer.status).toBe(200);
  expect(answer.body).toBe(`${profileDir(made.id)} https://portal.example.com/api/me`);
  // Opening an open session starts nothing more.
  await manager.open(made.id);
  expect(fakes.launched).toHaveLength(1);

  expect(await manager.close(made.id)).toMatchObject({ state: "closed" });
  expect(fakes.launched[0]!.closed).toBe(true);
  expect(await refused(made.port)).toBe(true);
  // The profile, and so the sign-in, is kept for the next open.
  expect(existsSync(profileDir(made.id))).toBe(true);
  await manager.open(made.id);
  expect(fakes.launched[1]!.options.profileDir).toBe(profileDir(made.id));
  expect((await call(made.port, "/https://portal.example.com/")).status).toBe(200);
});

test("closing the browser window closes the port", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  await manager.open(made.id);
  fakes.launched[0]!.closeWindow();
  // The port's sockets close a moment after the window.
  for (let i = 0; i < 50 && !(await refused(made.port)); i++) await Bun.sleep(10);
  expect(await refused(made.port)).toBe(true);
  expect((await manager.list())[0]).toMatchObject({ state: "closed" });
});

test("each session has its own port, its own profile and its own browser", async () => {
  const a = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  const b = await manager.create({ name: "Wiki", hosts: ["wiki.example.com"] });
  expect([a.port, b.port]).toEqual([48880, 48881]);
  await Promise.all([manager.open(a.id), manager.open(b.id)]);
  expect(fakes.launched).toHaveLength(2);
  const [first, second] = [
    fakes.launched.find((f) => f.options.profileDir === profileDir(a.id))!,
    fakes.launched.find((f) => f.options.profileDir === profileDir(b.id))!,
  ];
  expect(profileDir(a.id)).not.toBe(profileDir(b.id));

  expect((await call(a.port, "/https://portal.example.com/x")).body).toBe(`${profileDir(a.id)} https://portal.example.com/x`);
  expect((await call(b.port, "/https://wiki.example.com/y")).body).toBe(`${profileDir(b.id)} https://wiki.example.com/y`);
  expect(first.requests.map((r) => r.url)).toEqual(["https://portal.example.com/x"]);
  expect(second.requests.map((r) => r.url)).toEqual(["https://wiki.example.com/y"]);
  // One session's port does not call the other's site.
  expect((await call(a.port, "/https://wiki.example.com/y")).status).toBe(403);
  expect(second.requests).toHaveLength(1);

  // Closing one leaves the other forwarding.
  await manager.close(a.id);
  expect(await refused(a.port)).toBe(true);
  expect((await call(b.port, "/https://wiki.example.com/z")).status).toBe(200);
});

test("an edit applies to an open session at once, except its port", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  await manager.open(made.id);
  expect((await call(made.port, "/https://api.example.com/")).status).toBe(403);
  const edited = await manager.update(made.id, { name: "Intranet", hosts: ["portal.example.com", "api.example.com"] });
  expect(edited).toMatchObject({ name: "Intranet", state: "open", hosts: ["portal.example.com", "api.example.com"] });
  expect((await call(made.port, "/https://api.example.com/")).status).toBe(200);
  expect((await readSessions())[0]).toMatchObject({ id: made.id, name: "Intranet" });

  await expect(manager.update(made.id, { port: 48895 })).rejects.toBeInstanceOf(ConflictError);
  await manager.close(made.id);
  expect((await manager.update(made.id, { port: 48895 })).port).toBe(48895);
  await manager.open(made.id);
  expect((await call(48895, "/https://portal.example.com/")).status).toBe(200);
  expect(await refused(made.port)).toBe(true);
});

test("a browser that will not start is said on the session, and its port let go", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  fakes.failNext("Neither Google Chrome nor Microsoft Edge is installed on this computer.");
  await expect(manager.open(made.id)).rejects.toThrow("Neither Google Chrome nor Microsoft Edge is installed");
  expect((await manager.list())[0]).toMatchObject({
    state: "error",
    error: "Neither Google Chrome nor Microsoft Edge is installed on this computer.",
  });
  expect(await refused(made.port)).toBe(true);
  // The next open starts clean.
  expect(await manager.open(made.id)).toMatchObject({ state: "open" });
  expect((await manager.list())[0]!.error).toBeUndefined();
});

test("a port another program holds fails the open before any browser starts", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  const other: Server = createServer();
  await new Promise<void>((resolve) => other.listen(made.port, "127.0.0.1", resolve));
  try {
    await expect(manager.open(made.id)).rejects.toThrow(
      `Port ${made.port} is in use by another program. Close it, or give the session “Portal” another port.`,
    );
    expect(fakes.launched).toHaveLength(0);
    expect((await manager.list())[0]!.state).toBe("error");
  } finally {
    await new Promise((resolve) => other.close(resolve));
  }
  // And a new session is not offered that port while it is held: see store.test.ts.
});

test("while playwright-core is fetched the session says it is setting up", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  let finish!: () => void;
  fakes.beforeLaunch = async (options) => {
    options.onSettingUp?.();
    await new Promise<void>((resolve) => (finish = resolve));
  };
  const opening = manager.open(made.id);
  for (let i = 0; i < 50 && (await manager.list())[0]!.state !== "setting-up"; i++) await Bun.sleep(5);
  expect((await manager.list())[0]!.state).toBe("setting-up");
  // The port is taken already, and says the browser is not there yet.
  expect((await call(made.port, "/https://portal.example.com/")).status).toBe(503);
  finish();
  expect(await opening).toMatchObject({ state: "open" });
  expect((await call(made.port, "/https://portal.example.com/")).status).toBe(200);
});

test("closing a session while its browser starts leaves nothing running", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  let finish!: () => void;
  fakes.beforeLaunch = () => new Promise<void>((resolve) => (finish = resolve));
  const opening = manager.open(made.id);
  for (let i = 0; i < 50 && (await manager.list())[0]!.state !== "opening"; i++) await Bun.sleep(5);
  await manager.close(made.id);
  finish();
  expect(await opening).toMatchObject({ state: "closed" });
  expect(fakes.launched[0]!.closed).toBe(true);
  expect(await refused(made.port)).toBe(true);
});

test("deleting a session closes it and removes its profile folder", async () => {
  const made = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  const kept = await manager.create({ name: "Wiki" });
  await manager.open(made.id);
  writeFileSync(join(profileDir(made.id), "Cookies"), "signed in");
  await manager.remove(made.id);
  expect(fakes.launched[0]!.closed).toBe(true);
  expect(await refused(made.port)).toBe(true);
  expect(existsSync(profileDir(made.id))).toBe(false);
  expect((await manager.list()).map((s) => s.id)).toEqual([kept.id]);
  expect((await readSessions()).map((s) => s.id)).toEqual([kept.id]);
  await expect(manager.open(made.id)).rejects.toBeInstanceOf(NotFoundError);
  // Its port is free for the next session.
  expect((await manager.create({ name: "Again" })).port).toBe(made.port);
});

test("the plugin going closes every browser and every port, and keeps the sessions", async () => {
  const a = await manager.create({ name: "Portal", hosts: ["portal.example.com"] });
  const b = await manager.create({ name: "Wiki", hosts: ["wiki.example.com"] });
  await manager.open(a.id);
  await manager.open(b.id);
  await manager.closeAll();
  expect(fakes.launched.every((f) => f.closed)).toBe(true);
  expect(await refused(a.port)).toBe(true);
  expect(await refused(b.port)).toBe(true);
  // Another run of the app finds them again, closed.
  expect((await createManager().list()).map((s) => [s.name, s.state])).toEqual([
    ["Portal", "closed"],
    ["Wiki", "closed"],
  ]);
});
