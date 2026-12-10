// The real thing, end to end: the installed Chrome, started headless by
// Playwright on two profile folders, and a local site that signs a browser
// in with a cookie. Skipped unless TOKENLESS_PROXY_LIVE=1, since it needs
// Chrome (or Edge) on the computer:
//
//   TOKENLESS_PROXY_LIVE=1 bun test test/live.test.ts
//
// playwright-core is the one in this package's node_modules, so nothing is
// downloaded.

import { afterAll, beforeAll, expect, test } from "bun:test";
import { join } from "node:path";
import { createManager, type SessionManager } from "../src/server/sessions";
import { call, freshHome, refused } from "./fakes";

const live = process.env.TOKENLESS_PROXY_LIVE === "1";

let site: ReturnType<typeof Bun.serve>;
let manager: SessionManager;
const seen: Array<{ path: string; cookie: string; agent: string }> = [];

beforeAll(() => {
  if (!live) return;
  freshHome();
  process.env.TOKENLESS_PROXY_PLAYWRIGHT = join(import.meta.dir, "..", "node_modules", "playwright-core");
  process.env.TOKENLESS_PROXY_HEADLESS = "1";
  // A site with a sign-in: /login sets the cookie, /api wants it.
  site = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const url = new URL(req.url);
      const cookie = req.headers.get("cookie") ?? "";
      seen.push({ path: url.pathname, cookie, agent: req.headers.get("user-agent") ?? "" });
      if (url.pathname === "/login") {
        return new Response("signed in", { headers: { "Set-Cookie": "sid=alice; Path=/; HttpOnly" } });
      }
      if (url.pathname === "/old") return new Response(null, { status: 302, headers: { Location: "/api/me" } });
      if (url.pathname.startsWith("/api")) {
        if (!/sid=alice/.test(cookie)) return Response.json({ error: "sign in first" }, { status: 401 });
        return Response.json(
          { user: "alice", method: req.method, body: await req.text() },
          { headers: { "Set-Cookie": "rotated=1; Path=/" } },
        );
      }
      return new Response("not found", { status: 404 });
    },
  });
  manager = createManager();
});

afterAll(async () => {
  if (!live) return;
  await manager.closeAll();
  await site.stop(true);
  delete process.env.TOKENLESS_PROXY_PLAYWRIGHT;
  delete process.env.TOKENLESS_PROXY_HEADLESS;
});

// prettier-ignore
test.skipIf(!live)("a call through a session's port carries that browser's sign-in, and only that browser's", async () => {
    const host = `127.0.0.1:${site.port}`;
    const base = `http://${host}`;
    // Session A opens on the sign-in page, as a person would sign in; B never signs in.
    const a = await manager.create({ name: "Signed in", hosts: [host], startUrl: `${base}/login` });
    const b = await manager.create({ name: "Signed out", hosts: [host] });
    expect((await manager.open(a.id)).state).toBe("open");
    expect((await manager.open(b.id)).state).toBe("open");
    for (let i = 0; i < 100 && !seen.some((s) => s.path === "/login"); i++) await Bun.sleep(50);
    expect(seen.some((s) => s.path === "/login")).toBe(true);

    const mine = await call(a.port, `/${base}/api/me`);
    expect(mine.status).toBe(200);
    expect(JSON.parse(mine.body)).toMatchObject({ user: "alice", method: "GET" });
    // The cookie the site rotates stays in the browser.
    expect(mine.headers["set-cookie"]).toBeUndefined();
    // The site saw the browser, not the caller.
    expect(seen.findLast((s) => s.path === "/api/me")!.agent).toContain("Chrome");

    const theirs = await call(b.port, `/${base}/api/me`);
    expect(theirs.status).toBe(401);

    const posted = await call(a.port, `/${base}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"name":"x"}',
    });
    expect(JSON.parse(posted.body)).toMatchObject({ method: "POST", body: '{"name":"x"}' });

    // A redirect within the site comes back through the port.
    const moved = await call(a.port, `/${base}/old`);
    expect(moved.status).toBe(302);
    expect(moved.headers.location).toBe(`http://localhost:${a.port}/${base}/api/me`);

    // Closed and opened again, the sign-in is still there: the profile was kept.
    await manager.close(a.id);
    expect(await refused(a.port)).toBe(true);
    const logins = seen.filter((s) => s.path === "/login" && !s.cookie).length;
    await manager.open(a.id);
    expect((await call(a.port, `/${base}/api/me`)).status).toBe(200);
    // The site's cookie has no expiry: a session cookie, which Chrome would
    // drop on exit. It was sent again, not set again by a fresh sign-in.
    expect(seen.filter((s) => s.path === "/login" && !s.cookie).length).toBe(logins);
  },
  60_000,
);
