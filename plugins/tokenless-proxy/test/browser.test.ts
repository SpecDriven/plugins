// The real launcher (src/server/browser.ts) against a stand-in for
// playwright-core: a folder named by TOKENLESS_PROXY_PLAYWRIGHT whose
// `chromium.launchPersistentContext` is scripted from the test. So the
// choice of browser, the start page and the forwarded call are the
// plugin's own code, and still no Chrome is started.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser } from "../src/server/browser";
import { freshHome } from "./fakes";

interface FakePage {
  address: string;
  went: string[];
  closed: boolean;
}

interface Script {
  /** Channels that are on the computer. */
  installed: string[];
  /** A launch error that is not about a missing browser. */
  failure?: string;
  /** Pages the browser brings back from last time, beside its empty tab. */
  restored: string[];
  launches: Array<{ dir: string; options: Record<string, unknown> }>;
  pages: FakePage[];
  fetches: Array<{ url: string; options: Record<string, unknown> }>;
  disposed: number;
  contextClosed: number;
  closeLastPage?: () => void;
}

const script = (): Script => (globalThis as unknown as { __fakePlaywright: Script }).__fakePlaywright;

/** A playwright-core folder whose one function follows `globalThis.__fakePlaywright`. */
function fakePlaywright(home: string): string {
  const dir = join(home, "fake-playwright-core");
  mkdirSync(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "playwright-core", main: "index.js" }));
  writeFileSync(
    join(dir, "index.js"),
    `module.exports = { chromium: { async launchPersistentContext(dir, options) {
      const s = globalThis.__fakePlaywright;
      s.launches.push({ dir, options });
      if (s.failure) throw new Error(s.failure);
      if (!s.installed.includes(options.channel)) {
        throw new Error("browserType.launchPersistentContext: Chromium distribution '" + options.channel + "' is not found at /Applications/X.app\\nRun \\"npx playwright install " + options.channel + "\\"");
      }
      const listeners = { close: [], page: [] };
      let open = true;
      const context = {
        on(event, fn) { (listeners[event] ||= []).push(fn); },
        pages() { return s.pages.filter((p) => !p.closed).map((p) => p.api); },
        async newPage() { return page("about:blank"); },
        async close() { if (!open) return; open = false; s.contextClosed += 1; for (const fn of listeners.close) fn(); },
        request: { async fetch(url, options) {
          s.fetches.push({ url, options });
          return {
            status: () => 200, statusText: () => "OK",
            headersArray: () => [{ name: "Content-Type", value: "text/plain" }],
            body: async () => Buffer.from("from " + url),
            dispose: async () => { s.disposed += 1; },
          };
        } },
      };
      function page(address) {
        const closers = [];
        const record = { address, went: [], closed: false };
        record.api = {
          url: () => record.address,
          async goto(url) { record.went.push(url); record.address = url; },
          on(event, fn) { if (event === "close") closers.push(fn); },
          async close() { record.closed = true; for (const fn of closers) fn(); },
        };
        s.pages.push(record);
        return record.api;
      }
      page("about:blank");
      for (const address of s.restored) page(address);
      s.closeLastPage = () => { for (const p of s.pages.filter((p) => !p.closed)) void p.api.close(); };
      return context;
    } } };`,
  );
  return dir;
}

beforeEach(() => {
  const home = freshHome();
  (globalThis as unknown as { __fakePlaywright: Script }).__fakePlaywright = {
    installed: ["chrome", "msedge"],
    restored: [],
    launches: [],
    pages: [],
    fetches: [],
    disposed: 0,
    contextClosed: 0,
  };
  process.env.TOKENLESS_PROXY_PLAYWRIGHT = fakePlaywright(home);
});

afterEach(() => {
  delete process.env.TOKENLESS_PROXY_PLAYWRIGHT;
  delete process.env.TOKENLESS_PROXY_HEADLESS;
});

test("the installed Chrome is started on the session's profile, with a window and its sign-ins kept", async () => {
  const browser = await launchBrowser({ profileDir: "/profiles/s-1" });
  expect(browser.label).toBe("Chrome");
  expect(script().launches).toHaveLength(1);
  expect(script().launches[0]!.dir).toBe("/profiles/s-1");
  expect(script().launches[0]!.options).toMatchObject({
    channel: "chrome",
    headless: false,
    viewport: null,
    // Session cookies outlast the browser, as with "continue where you left off".
    args: ["--restore-last-session"],
    // The app's own shutdown is not cut short by Playwright's.
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
});

test("with no Chrome, Edge is started; with neither, the session is told what to install", async () => {
  script().installed = ["msedge"];
  const browser = await launchBrowser({ profileDir: "/profiles/s-1" });
  expect(browser.label).toBe("Edge");
  expect(script().launches.map((l) => l.options.channel)).toEqual(["chrome", "msedge"]);

  script().installed = [];
  await expect(launchBrowser({ profileDir: "/profiles/s-1" })).rejects.toThrow(
    "Neither Google Chrome nor Microsoft Edge is installed on this computer. Install one, then open the session again.",
  );
});

test("a browser that fails for another reason says so in one line, and Edge is not tried", async () => {
  script().failure = "browserType.launchPersistentContext: The profile appears to be in use by another process\nCall log:\n  - <launching> chrome";
  await expect(launchBrowser({ profileDir: "/profiles/s-1" })).rejects.toThrow(
    /^browserType\.launchPersistentContext: The profile appears to be in use by another process$/,
  );
  expect(script().launches).toHaveLength(1);
});

test("the browser opens on the start page, unless it brought pages back from last time", async () => {
  await launchBrowser({ profileDir: "/profiles/s-1", startUrl: "https://portal.example.com/login" });
  await Bun.sleep(0);
  expect(script().pages.map((p) => [p.address, p.closed])).toEqual([["https://portal.example.com/login", false]]);

  // The pages of last time are back: the empty tab goes, and nothing is opened over them.
  script().pages = [];
  script().restored = ["https://portal.example.com/inbox"];
  await launchBrowser({ profileDir: "/profiles/s-1", startUrl: "https://portal.example.com/login" });
  await Bun.sleep(0);
  expect(script().pages.map((p) => [p.address, p.closed, p.went])).toEqual([
    ["about:blank", true, []],
    ["https://portal.example.com/inbox", false, []],
  ]);
});

test("a call is made with the browser's cookies, without following redirects", async () => {
  const browser = await launchBrowser({ profileDir: "/profiles/s-1" });
  const answer = await browser.fetch({
    url: "https://portal.example.com/api",
    method: "POST",
    headers: { "content-type": "application/json" },
    body: Buffer.from("{}"),
  });
  expect(answer).toEqual({
    status: 200,
    statusText: "OK",
    headers: [{ name: "Content-Type", value: "text/plain" }],
    body: Buffer.from("from https://portal.example.com/api"),
  });
  expect(script().fetches[0]!.url).toBe("https://portal.example.com/api");
  // `context.request`, which shares the context's cookie jar; a redirect is the port's to handle.
  expect(script().fetches[0]!.options).toMatchObject({
    method: "POST",
    headers: { "content-type": "application/json" },
    maxRedirects: 0,
    failOnStatusCode: false,
  });
  expect(script().disposed).toBe(1);
});

test("the last window closing is the browser closing, though Chrome may keep running", async () => {
  const browser = await launchBrowser({ profileDir: "/profiles/s-1" });
  let closed = 0;
  browser.onClose(() => (closed += 1));
  script().closeLastPage!();
  await Bun.sleep(0);
  expect(script().contextClosed).toBe(1);
  expect(closed).toBe(1);
  // Closing again, or listening late, is harmless.
  await browser.close();
  browser.onClose(() => (closed += 1));
  expect(closed).toBe(2);
  expect(script().contextClosed).toBe(1);
});
