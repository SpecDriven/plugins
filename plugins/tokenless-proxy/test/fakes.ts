// What the tests put in place of the real world: a browser that answers
// from a function instead of a site (through the plugin's own seam,
// `setBrowserLauncher`, so no Chrome is started), a settings home of each
// test's own, and plain HTTP calls to a session's port.

import { mkdtempSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  setBrowserLauncher,
  type LaunchOptions,
  type ProxyBrowser,
  type ProxyRequest,
  type ProxyResponse,
} from "../src/server/browser";

/** A fresh ~/.specdriven for one test: its sessions file and profile folders. */
export function freshHome(): string {
  const home = mkdtempSync(join(tmpdir(), "specdriven-tokenless-home-"));
  process.env.SPECDRIVEN_HOME = home;
  return home;
}

export interface FakeBrowser extends ProxyBrowser {
  options: LaunchOptions;
  requests: ProxyRequest[];
  closed: boolean;
  /** The person closes the browser window. */
  closeWindow(): void;
}

export type Respond = (request: ProxyRequest, browser: FakeBrowser) => ProxyResponse | Promise<ProxyResponse>;

export function response(status: number, body = "", headers: Record<string, string> = {}): ProxyResponse {
  return {
    status,
    statusText: "",
    headers: Object.entries(headers).map(([name, value]) => ({ name, value })),
    body: Buffer.from(body),
  };
}

export interface FakeBrowsers {
  launched: FakeBrowser[];
  /** The next launch fails with this message. */
  failNext(message: string): void;
  /** Runs inside each launch before it resolves: a slow start, a download first. */
  beforeLaunch: ((options: LaunchOptions) => Promise<void>) | null;
  restore(): void;
}

/** Fake browsers behind the plugin's launcher; each answers with `respond`. */
export function fakeBrowsers(respond: Respond = () => response(200, "ok")): FakeBrowsers {
  let failure: string | null = null;
  const fakes: FakeBrowsers = {
    launched: [],
    failNext: (message) => {
      failure = message;
    },
    beforeLaunch: null,
    restore: () => {},
  };
  fakes.restore = setBrowserLauncher(async (options) => {
    await fakes.beforeLaunch?.(options);
    if (failure !== null) {
      const message = failure;
      failure = null;
      throw new Error(message);
    }
    const listeners: Array<() => void> = [];
    const browser: FakeBrowser = {
      label: "Chrome",
      options,
      requests: [],
      closed: false,
      async fetch(request) {
        if (browser.closed) throw new Error("Target page, context or browser has been closed");
        browser.requests.push(request);
        return respond(request, browser);
      },
      async close() {
        browser.closeWindow();
      },
      onClose(listener) {
        if (browser.closed) listener();
        else listeners.push(listener);
      },
      closeWindow() {
        if (browser.closed) return;
        browser.closed = true;
        for (const listener of listeners.splice(0)) listener();
      },
    };
    fakes.launched.push(browser);
    return browser;
  });
  return fakes;
}

export interface HttpAnswer {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
}

/**
 * One HTTP call to a port on this computer, as curl makes it: the path is
 * sent as written and no browser headers are added.
 */
export function call(
  port: number,
  path: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<HttpAnswer> {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port,
        path,
        method: init.method ?? "GET",
        headers: { Host: `localhost:${port}`, ...init.headers },
        // A connection of its own each time, as a new curl has: a kept one
        // would hang up instead of being refused once the port is closed.
        agent: false,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () =>
          resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") }),
        );
      },
    );
    req.on("error", reject);
    req.end(init.body);
  });
}

/** Whether nothing answers on the port. */
export async function refused(port: number): Promise<boolean> {
  return call(port, "/").then(
    () => false,
    (e: NodeJS.ErrnoException) => e.code === "ECONNREFUSED",
  );
}
