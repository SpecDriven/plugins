// The kept sessions (src/server/store.ts): the file under the settings
// home, what a new or edited session must look like, and the port a new
// one gets.

import { beforeEach, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import {
  basePort,
  DEFAULT_BASE_PORT,
  DraftError,
  draftSession,
  nextPort,
  patchSession,
  portFree,
  profileDir,
  proxyHome,
  readSessions,
  writeSessions,
  type SessionRecord,
} from "../src/server/store";
import { freshHome } from "./fakes";

let home: string;
beforeEach(() => {
  home = freshHome();
});

const portal: SessionRecord = { id: "s-0000aaaa", name: "Portal", port: 48880, hosts: ["portal.example.com"] };

test("the sessions are kept under the settings home, never in a data folder", async () => {
  expect(proxyHome()).toBe(join(home, "tokenless-proxy"));
  expect(profileDir("s-0000aaaa")).toBe(join(home, "tokenless-proxy", "profiles", "s-0000aaaa"));
  expect(await readSessions()).toEqual([]);
  const wiki: SessionRecord = { id: "s-0000bbbb", name: "Wiki", port: 48881, hosts: [], startUrl: "https://wiki.example.com/" };
  await writeSessions([portal, wiki]);
  expect(await readSessions()).toEqual([portal, wiki]);
  expect(existsSync(join(home, "tokenless-proxy", "sessions.json"))).toBe(true);
  // A row someone broke by hand is left out, not fatal.
  const file = join(home, "tokenless-proxy", "sessions.json");
  const kept = JSON.parse(readFileSync(file, "utf8")) as { sessions: unknown[] };
  await Bun.write(file, JSON.stringify({ sessions: [...kept.sessions, { id: "../x", name: "Bad", port: 1, hosts: [] }] }));
  expect((await readSessions()).map((s) => s.name)).toEqual(["Portal", "Wiki"]);
});

test("a new session gets the first port from 8888 that is free", async () => {
  expect(DEFAULT_BASE_PORT).toBe(8888);
  delete process.env.TOKENLESS_PROXY_BASE_PORT;
  try {
    expect(basePort()).toBe(8888);
    const everyPortFree = async () => true;
    expect(await nextPort([], everyPortFree)).toBe(8888);
    expect(await nextPort([{ ...portal, port: 8888 }], everyPortFree)).toBe(8889);
    // 8889 is another session's, 8890 another program's.
    expect(
      await nextPort(
        [
          { ...portal, port: 8888 },
          { ...portal, id: "s-2", port: 8889 },
        ],
        async (port) => port !== 8890,
      ),
    ).toBe(8891);
  } finally {
    process.env.TOKENLESS_PROXY_BASE_PORT = "48880";
  }
});

test("a port another program listens on is not free", async () => {
  const taken = createServer();
  await new Promise<void>((resolve) => taken.listen(48870, "127.0.0.1", resolve));
  try {
    expect(await portFree(48870)).toBe(false);
    expect(await portFree(48871)).toBe(true);
  } finally {
    await new Promise((resolve) => taken.close(resolve));
  }
});

test("a new session needs a name of its own; its hosts are kept as bare names", () => {
  const made = draftSession(
    { name: "  Company   portal ", hosts: ["https://Portal.example.com/login", "*.example.com", "portal.example.com", " "], startUrl: "portal.example.com/login" },
    [],
    48880,
  );
  expect(made.id).toMatch(/^s-[0-9a-f]{8}$/);
  expect(made.name).toBe("Company portal");
  expect(made.port).toBe(48880);
  expect(made.hosts).toEqual(["portal.example.com", "*.example.com"]);
  expect(made.startUrl).toBe("https://portal.example.com/login");
  // Hosts can come later: until then every call is refused.
  expect(draftSession({ name: "Wiki" }, [portal], 48881)).toMatchObject({ name: "Wiki", port: 48881, hosts: [] });

  const refusal = (draft: Parameters<typeof draftSession>[0]) => {
    try {
      draftSession(draft, [portal], 48881);
    } catch (e) {
      expect(e).toBeInstanceOf(DraftError);
      return (e as Error).message;
    }
    throw new Error("the draft was accepted");
  };
  expect(refusal({})).toBe("A session needs a name.");
  expect(refusal({ name: "portal" })).toBe("There is already a session named “portal”.");
  expect(refusal({ name: "x".repeat(61) })).toBe("A session's name is 60 characters at most.");
  expect(refusal({ name: "Wiki", port: 48880 })).toBe("Port 48880 belongs to the session “Portal”.");
  expect(refusal({ name: "Wiki", port: 80 })).toBe("A port is a number from 1024 to 65535.");
  expect(refusal({ name: "Wiki", hosts: ["not a host"] })).toContain("“not a host” is not a host.");
  expect(refusal({ name: "Wiki", hosts: "portal.example.com" })).toBe("The allowed hosts are a list.");
  expect(refusal({ name: "Wiki", startUrl: "file:///etc/passwd" })).toBe("The start page is an http or https url.");
});

test("an edit changes what it names and keeps the rest, the id above all", () => {
  const other: SessionRecord = { id: "s-0000bbbb", name: "Wiki", port: 48881, hosts: [] };
  const all = [{ ...portal, startUrl: "https://portal.example.com/" }, other];
  const renamed = patchSession(all[0]!, { name: "Intranet" }, all);
  expect(renamed).toEqual({ ...all[0]!, name: "Intranet" });
  // Its own name and port are not "taken".
  expect(patchSession(all[0]!, { name: "portal", port: "48880" }, all).name).toBe("portal");
  expect(patchSession(all[0]!, { hosts: ["a.example.com"], startUrl: "" }, all)).toEqual({
    id: "s-0000aaaa",
    name: "Portal",
    port: 48880,
    hosts: ["a.example.com"],
  });
  expect(() => patchSession(all[0]!, { name: "wiki" }, all)).toThrow("There is already a session named “wiki”.");
  expect(() => patchSession(all[0]!, { port: 48881 }, all)).toThrow("Port 48881 belongs to the session “Wiki”.");
});
