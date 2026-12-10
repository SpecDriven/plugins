// A session's browser: the Chrome (or Edge) installed on the computer,
// started by Playwright on the session's own profile folder, so its
// cookies are its own and outlast the window. The proxy asks one thing of
// it: make this HTTP call with the context's cookies — Playwright's
// `context.request`, which shares the cookie jar with the pages the person
// signed in on.
//
// Everything else in the plugin sees the browser through `ProxyBrowser`,
// and tests put a fake behind `setBrowserLauncher`, so none of them starts
// a real Chrome.

import type { BrowserContext, Page } from "playwright-core";
import { loadPlaywright, type RuntimeOptions } from "./runtime";

export interface ProxyRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: Buffer;
}

export interface ProxyResponse {
  status: number;
  statusText: string;
  headers: Array<{ name: string; value: string }>;
  /** The body as the site meant it: already decompressed. */
  body: Buffer;
}

export interface ProxyBrowser {
  /** "Chrome" or "Edge": which one was started. */
  label: string;
  fetch(request: ProxyRequest): Promise<ProxyResponse>;
  close(): Promise<void>;
  /** Called once when the browser is gone, whoever closed it. */
  onClose(listener: () => void): void;
}

export interface LaunchOptions {
  profileDir: string;
  startUrl?: string;
  /** Where playwright-core is, when the person named a folder. */
  playwrightPath?: string | null;
  /** The library is being downloaded first: the one slow step, once per computer. */
  onSettingUp?: () => void;
}

export type BrowserLauncher = (options: LaunchOptions) => Promise<ProxyBrowser>;

const CHANNELS = [
  { channel: "chrome", label: "Chrome" },
  { channel: "msedge", label: "Edge" },
] as const;

/** How long one forwarded call may take. */
const REQUEST_TIMEOUT_MS = 120_000;

/** Playwright's first line: the rest is a call log and a stack. */
function firstLine(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e);
  return (text.split("\n").find((line) => line.trim()) ?? text).trim();
}

/** Whether a launch failed because that browser is not on the computer (Playwright: "Chromium distribution 'chrome' is not found at …"). */
function notInstalled(e: unknown): boolean {
  return /is not found|is not supported on|executable doesn't exist|ENOENT/i.test(e instanceof Error ? e.message : String(e));
}

function wrap(context: BrowserContext, label: string): ProxyBrowser {
  let closed = false;
  const listeners: Array<() => void> = [];
  context.on("close", () => {
    closed = true;
    for (const listener of listeners.splice(0)) listener();
  });
  // On macOS Chrome keeps running after its last window is closed. To the
  // person the browser is closed, so it is: the last page going ends it.
  const watch = (page: Page) =>
    page.on("close", () => {
      if (!closed && context.pages().length === 0) void context.close().catch(() => {});
    });
  for (const page of context.pages()) watch(page);
  context.on("page", watch);
  return {
    label,
    async fetch(request) {
      const response = await context.request.fetch(request.url, {
        method: request.method,
        headers: request.headers,
        data: request.body,
        // A redirect goes back to the caller (proxy.ts), which decides
        // whether its target is a site this session may call.
        maxRedirects: 0,
        failOnStatusCode: false,
        timeout: REQUEST_TIMEOUT_MS,
      });
      try {
        return {
          status: response.status(),
          statusText: response.statusText(),
          headers: response.headersArray(),
          body: await response.body(),
        };
      } finally {
        await response.dispose().catch(() => {});
      }
    },
    async close() {
      if (!closed) await context.close();
    },
    onClose(listener) {
      if (closed) listener();
      else listeners.push(listener);
    },
  };
}

/** Start the installed Chrome, or Edge when there is no Chrome, on `profileDir`. */
const launchInstalled: BrowserLauncher = async ({ profileDir, startUrl, playwrightPath, onSettingUp }) => {
  const runtime: RuntimeOptions = { path: playwrightPath, onDownload: onSettingUp };
  const playwright = await loadPlaywright(runtime);
  const headless = process.env.TOKENLESS_PROXY_HEADLESS === "1";
  let context: BrowserContext | null = null;
  let label = "";
  for (const candidate of CHANNELS) {
    try {
      context = (await playwright.chromium.launchPersistentContext(profileDir, {
        channel: candidate.channel,
        headless,
        // Chrome's "continue where you left off". Without it Chrome drops
        // session cookies when it exits, and most sign-ins are session
        // cookies: the person would sign in again at every open. With it
        // they stay in Chrome's own cookie store, and the pages that were
        // open come back.
        args: ["--restore-last-session"],
        // The window's own size, as a person's browser has.
        viewport: null,
        // Playwright's signal handlers close the browser and then exit the
        // process, which would cut the app's own shutdown short. Its exit
        // listener still ends the browser when the app goes.
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false,
      })) as BrowserContext;
      label = candidate.label;
      break;
    } catch (e) {
      if (!notInstalled(e)) throw new Error(firstLine(e));
    }
  }
  if (!context) {
    throw new Error("Neither Google Chrome nor Microsoft Edge is installed on this computer. Install one, then open the session again.");
  }
  // Chrome starts on an empty tab beside whatever it brought back from last
  // time. With pages brought back the empty one is only in the way; with
  // none it becomes the start page — the sign-in, usually. A page that
  // fails to load is the person's to see in the window, not an error here.
  const pages = context.pages();
  const blank = pages.find((page) => page.url() === "about:blank");
  if (pages.length > 1) await blank?.close().catch(() => {});
  else if (startUrl) void (blank ?? pages[0] ?? (await context.newPage())).goto(startUrl).catch(() => {});
  return wrap(context, label);
};

let launcher: BrowserLauncher = launchInstalled;

export function launchBrowser(options: LaunchOptions): Promise<ProxyBrowser> {
  return launcher(options);
}

/** Tests put a fake browser here; the returned function puts the real one back. */
export function setBrowserLauncher(fake: BrowserLauncher): () => void {
  launcher = fake;
  return () => {
    launcher = launchInstalled;
  };
}
