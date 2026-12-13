// The plugin mounted in the app (src/host.ts): the routes the tab and a
// script manage sessions by, the answers a mistake gets, and what
// switching the plugin off leaves behind — nothing running.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { handleApi } from "@specdriven/app/src/server/api";
import type { SessionView } from "../src/server/sessions";
import { mountPlugin } from "./app";
import { call, fakeBrowsers, freshHome, refused, response, type FakeBrowsers } from "./fakes";

const ROUTE = "/api/tokenless-proxy/sessions";

let fakes: FakeBrowsers;
let unmount: (() => Promise<void>) | null = null;

beforeEach(async () => {
  freshHome();
  fakes = fakeBrowsers(() => response(200, "from the site"));
  unmount = await mountPlugin();
});

afterEach(async () => {
  await unmount?.();
  unmount = null;
  fakes.restore();
  delete process.env.DEMO_MODE;
  delete process.env.SPECDRIVEN_HOSTED;
});

async function api<T = { session: SessionView; sessions: SessionView[]; error: string }>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<{ status: number; data: T }> {
  const res = await handleApi(
    new Request(`http://localhost${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    }),
  );
  // No route by that name: what the server answers with 404.
  if (!res) return { status: 404, data: {} as T };
  return { status: res.status, data: (await res.json()) as T };
}

test("a session is made, opened, called through, closed and deleted over the routes", async () => {
  expect((await api(ROUTE)).data.sessions).toEqual([]);

  const made = await api(ROUTE, "POST", { name: "Portal", hosts: ["portal.example.com"] });
  expect(made.status).toBe(201);
  const { id, port } = made.data.session;
  expect(made.data.session).toMatchObject({ name: "Portal", port: 48880, hosts: ["portal.example.com"], state: "closed" });

  const opened = await api(`${ROUTE}/${id}/open`, "POST");
  expect(opened.status).toBe(200);
  expect(opened.data.session).toMatchObject({ state: "open", browser: "Chrome" });
  expect((await call(port, "/https://portal.example.com/api")).body).toBe("from the site");

  const edited = await api(`${ROUTE}/${id}`, "PUT", { hosts: ["portal.example.com", "*.example.com"] });
  expect(edited.data.session.hosts).toEqual(["portal.example.com", "*.example.com"]);
  expect((await api(ROUTE)).data.sessions.map((s) => [s.name, s.state])).toEqual([["Portal", "open"]]);

  const closed = await api(`${ROUTE}/${id}/close`, "POST");
  expect(closed.data.session.state).toBe("closed");
  expect(await refused(port)).toBe(true);

  expect((await api(`${ROUTE}/${id}`, "DELETE")).status).toBe(200);
  expect((await api(ROUTE)).data.sessions).toEqual([]);
});

test("a session's calls are listed, shown one by one and cleared over the routes, and kept until it is deleted", async () => {
  const { id, port } = (await api(ROUTE, "POST", { name: "Portal", hosts: ["portal.example.com"] })).data.session;
  type Traces = { traces: Array<{ id: number; url: string; status: number }>; trace: { request: { url: string }; response: { body: { text: string } } }; error: string };
  expect((await api<Traces>(`${ROUTE}/${id}/traces`)).data.traces).toEqual([]);

  await api(`${ROUTE}/${id}/open`, "POST");
  await call(port, "/https://portal.example.com/one");
  await call(port, "/https://portal.example.com/two");
  const listed = (await api<Traces>(`${ROUTE}/${id}/traces`)).data.traces;
  expect(listed.map((t) => [t.url, t.status])).toEqual([
    ["https://portal.example.com/two", 200],
    ["https://portal.example.com/one", 200],
  ]);

  const one = await api<Traces>(`${ROUTE}/${id}/traces/${listed[1]!.id}`);
  expect(one.status).toBe(200);
  expect(one.data.trace.request.url).toBe("https://portal.example.com/one");
  expect(one.data.trace.response.body.text).toBe("from the site");

  // Closed and opened again, the calls are still there.
  await api(`${ROUTE}/${id}/close`, "POST");
  await api(`${ROUTE}/${id}/open`, "POST");
  await call(port, "/https://portal.example.com/three");
  expect((await api<Traces>(`${ROUTE}/${id}/traces`)).data.traces).toHaveLength(3);

  const gone = await api<Traces>(`${ROUTE}/${id}/traces/999`);
  expect([gone.status, gone.data.error]).toEqual([404, "That call is no longer kept."]);
  expect((await api<Traces>(`${ROUTE}/${id}/traces/abc`)).status).toBe(404);
  expect((await api<Traces>(`${ROUTE}/s-nope/traces`)).status).toBe(404);

  expect((await api(`${ROUTE}/${id}/traces`, "DELETE")).status).toBe(200);
  expect((await api<Traces>(`${ROUTE}/${id}/traces`)).data.traces).toEqual([]);

  // A session made again under the same name starts with none.
  await call(port, "/https://portal.example.com/four");
  await api(`${ROUTE}/${id}`, "DELETE");
  const again = (await api(ROUTE, "POST", { name: "Portal", hosts: ["portal.example.com"] })).data.session;
  expect((await api<Traces>(`${ROUTE}/${again.id}/traces`)).data.traces).toEqual([]);
  expect((await api<Traces>(`${ROUTE}/${id}/traces`)).status).toBe(404);
});

test("a mistake is answered in words, with the status it deserves", async () => {
  const noName = await api(ROUTE, "POST", {});
  expect([noName.status, noName.data.error]).toEqual([400, "A session needs a name."]);
  expect((await api(ROUTE, "POST", ["Portal"])).status).toBe(400);
  const { id } = (await api(ROUTE, "POST", { name: "Portal" })).data.session;
  const twice = await api(ROUTE, "POST", { name: "Portal" });
  expect([twice.status, twice.data.error]).toEqual([400, "There is already a session named “Portal”."]);

  const missing = await api(`${ROUTE}/s-nope/open`, "POST");
  expect([missing.status, missing.data.error]).toEqual([404, "There is no such session."]);

  await api(`${ROUTE}/${id}/open`, "POST");
  const moved = await api(`${ROUTE}/${id}`, "PUT", { port: 48899 });
  expect([moved.status, moved.data.error]).toEqual([409, "Close the browser before changing the session's port."]);
  await api(`${ROUTE}/${id}/close`, "POST");

  fakes.failNext("Neither Google Chrome nor Microsoft Edge is installed on this computer.");
  const failed = await api(`${ROUTE}/${id}/open`, "POST");
  expect([failed.status, failed.data.error]).toEqual([502, "Neither Google Chrome nor Microsoft Edge is installed on this computer."]);
  expect((await api(ROUTE)).data.sessions[0]).toMatchObject({ state: "error" });
});

test("switching the plugin off closes every browser and port, and its routes are gone", async () => {
  const { id, port } = (await api(ROUTE, "POST", { name: "Portal", hosts: ["portal.example.com"] })).data.session;
  await api(`${ROUTE}/${id}/open`, "POST");
  expect((await call(port, "/https://portal.example.com/")).status).toBe(200);

  await unmount!();
  unmount = null;
  expect(fakes.launched[0]!.closed).toBe(true);
  expect(await refused(port)).toBe(true);
  expect((await api(ROUTE)).status).toBe(404);

  // Switched on again, the session is still there, closed.
  unmount = await mountPlugin();
  expect((await api(ROUTE)).data.sessions.map((s) => [s.name, s.state])).toEqual([["Portal", "closed"]]);
});

test("a hosted or demo app offers no sessions, since the browser would be the server's", async () => {
  process.env.DEMO_MODE = "1";
  const demo = await api(ROUTE, "POST", { name: "Portal" });
  expect([demo.status, demo.data.error]).toEqual([403, "This is not available in the demo"]);
  delete process.env.DEMO_MODE;
  process.env.SPECDRIVEN_HOSTED = "1";
  expect((await api(ROUTE)).status).toBe(403);
  expect(fakes.launched).toHaveLength(0);
});
