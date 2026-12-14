// Signing in to an MCP server at the browser
// (specs/jira-integration/jira-plugin.feature.md "An MCP server is signed in
// to at the browser"): the server's own OAuth, as the MCP specification
// has it. The plugin asks the server for its tools; a server that wants a
// sign-in answers with where to get one, the SDK works out the page —
// finding the authorization server, registering the plugin as a client,
// PKCE — and that page is what Settings opens in the user's browser. The
// browser comes back with a code, which is traded for the tokens that are
// kept (./mcpAuth.ts).
//
// Where it comes back to depends on how the app runs. As a web server the
// app has an address the browser already reaches, and the plugin's own
// route takes the callback. The desktop app's pages are not served over
// http, so there the plugin listens on a port of 127.0.0.1 of its own until
// the browser has come back or ten minutes have passed.

import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { JiraError } from "./errors";
import { MCP_TIMEOUT_MS, logged, mcpClient, mcpFailure, mcpTools, needsSignIn } from "./mcp";
import { forgetMcpTokens, mcpAuthProvider } from "./mcpAuth";
import type { McpTool } from "./mcpIssue";
import type { McpServer } from "./mcpServers";

/** How long a sign-in waits for the browser to come back. */
export const SIGN_IN_WAIT_MS = 10 * 60 * 1000;

/** The path of the plugin's route the browser comes back to, when the app is a web server. */
export const CALLBACK_ROUTE = "/api/jira/mcp/callback";

/** A sign-in waiting for the browser. */
interface Waiting {
  server: McpServer;
  /** The page the browser was sent to. */
  page: string;
  /** Trade the code the browser came back with for tokens. */
  finish(code: string): Promise<void>;
  /** Stop waiting: the listener closes, the clock stops. */
  stop(): void;
}

/** The sign-ins waiting, by the state each sent with the browser. */
const waiting = new Map<string, Waiting>();

/** What is known of a server since the app started, by its url: its tools, or why the last sign-in failed. */
const known = new Map<string, { tools?: McpTool[]; error?: string }>();

/**
 * What Settings shows of a server beyond what is kept: its tools' names —
 * and, for finding the one for a job, the tools as the server listed them,
 * each with the arguments it takes.
 */
export function mcpSignInState(url: string): { page?: string; tools?: string[]; listed?: McpTool[]; error?: string } {
  const flow = [...waiting.values()].find((w) => w.server.url === url);
  const { tools, error } = known.get(url) ?? {};
  return { ...(flow ? { page: flow.page } : {}), ...(tools ? { tools: tools.map((t) => t.name), listed: tools } : {}), ...(error ? { error } : {}) };
}

/** Stop waiting for a server's sign-in, and forget what was learnt of it. */
export function forgetMcpSignInState(url?: string): void {
  for (const [state, flow] of waiting) {
    if (url !== undefined && flow.server.url !== url) continue;
    waiting.delete(state);
    flow.stop();
  }
  if (url === undefined) known.clear();
  else known.delete(url);
}

/** What connecting ended in: the server's tools, or the page a sign-in goes on at. */
export type McpConnection = { tools: string[] } | { page: string };

/**
 * Connect to a site's MCP server. With a sign-in that is kept and still
 * good — or a server that asks for none — the answer is its tools. A server
 * that asks for one gets a sign-in started: the answer is the page to open
 * in the browser, which comes back to `appOrigin`'s callback route, or to a
 * listener of the plugin's own when the app has no http address (null).
 * A JiraError when the server cannot be reached or offers no sign-in.
 */
export async function connectMcp(server: McpServer, appOrigin: string | null): Promise<McpConnection> {
  forgetMcpSignInState(server.url);
  try {
    const tools = await mcpTools(server);
    known.set(server.url, { tools });
    return { tools: tools.map((t) => t.name) };
  } catch (e) {
    if (!needsSignIn(e)) throw e;
  }
  const state = randomBytes(24).toString("base64url");
  const listener = appOrigin ? null : await listen();
  const redirectUrl = appOrigin ? `${appOrigin}${CALLBACK_ROUTE}` : listener!.redirectUrl;
  let page: URL | undefined;
  await forgetMcpTokens(server.url);
  const provider = await mcpAuthProvider(server.url, { redirectUrl, state, open: (next) => (page = next) });
  const { transport, client } = mcpClient(server.url, provider);
  try {
    // The handshake is what the server refuses: the SDK answers the refusal
    // by working out the sign-in page and handing it over, then gives up.
    await client.connect(transport, { timeout: MCP_TIMEOUT_MS });
  } catch (e) {
    if (!page) {
      listener?.close();
      throw logged(mcpFailure(e, server.url), server.url);
    }
  } finally {
    await client.close().catch(() => {});
  }
  if (!page) {
    // It let the plugin in this time after all.
    listener?.close();
    const tools = await mcpTools(server);
    known.set(server.url, { tools });
    return { tools: tools.map((t) => t.name) };
  }
  // The page is the server's word, and the browser is told to open it: a web page, nothing else.
  if (page.protocol !== "https:" && page.protocol !== "http:") {
    listener?.close();
    throw logged(new JiraError(`The MCP server at ${server.url} names a sign-in page that is no web address.`, 502), server.url);
  }
  const clock = setTimeout(() => {
    if (waiting.get(state) !== flow) return;
    waiting.delete(state);
    flow.stop();
    known.set(server.url, { error: "The sign-in was not finished in the browser in ten minutes — start it again." });
  }, SIGN_IN_WAIT_MS);
  clock.unref?.();
  const flow: Waiting = {
    server,
    page: page.href,
    finish: (code) => transport.finishAuth(code),
    stop() {
      clearTimeout(clock);
      listener?.close();
    },
  };
  waiting.set(state, flow);
  return { page: flow.page };
}

/**
 * The browser came back: what it carries is checked against the sign-in
 * that is waiting, its code is traded for tokens, and the server is asked
 * for its tools with them. The answer is what the browser's page says.
 */
export async function finishMcpSignIn(params: URLSearchParams): Promise<{ ok: boolean; message: string }> {
  const state = params.get("state") ?? "";
  const flow = waiting.get(state);
  if (!flow) {
    return { ok: false, message: "SpecDriven is not waiting for this sign-in — start it again from Settings → Jira." };
  }
  waiting.delete(state);
  flow.stop();
  const { url } = flow.server;
  try {
    const refused = params.get("error");
    const code = params.get("code");
    if (refused || !code) {
      throw new JiraError(
        `The sign-in to the MCP server was not finished: ${params.get("error_description") || refused || "the browser came back without a code"}`,
        401,
      );
    }
    await flow.finish(code);
    known.set(url, { tools: await mcpTools(flow.server) });
    return { ok: true, message: `Signed in to the MCP server for ${flow.server.site}. You can close this tab and go back to SpecDriven.` };
  } catch (e) {
    const error = e instanceof JiraError ? e : logged(mcpFailure(e, url), url);
    known.set(url, { error: error.message });
    return { ok: false, message: error.message };
  }
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The page the browser ends on. */
export function signInPage(ok: boolean, message: string): string {
  const title = ok ? "Signed in" : "Not signed in";
  return [
    "<!doctype html>",
    `<html lang="en"><head><meta charset="utf-8"><title>${title} — SpecDriven</title>`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<style>body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:20vh auto;padding:0 1.5rem;color:#222}h1{font-size:1.25rem}@media(prefers-color-scheme:dark){body{background:#1b1b1b;color:#ddd}}</style>",
    `</head><body><h1>${title}</h1><p>${escapeHtml(message)}</p></body></html>`,
  ].join("");
}

/** What the browser is answered with: the page, never kept by it. */
export const signInResponse = (outcome: { ok: boolean; message: string }): Response =>
  new Response(signInPage(outcome.ok, outcome.message), {
    status: outcome.ok ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });

/** Listen on a free port of this device alone for the browser coming back. */
async function listen(): Promise<{ redirectUrl: string; close(): void }> {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method !== "GET" || url.pathname !== "/callback") {
      res.writeHead(404, { Connection: "close" }).end();
      return;
    }
    void finishMcpSignIn(url.searchParams).then(({ ok, message }) => {
      res.writeHead(ok ? 200 : 400, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        Connection: "close",
      });
      res.end(signInPage(ok, message));
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address() as AddressInfo;
  return { redirectUrl: `http://127.0.0.1:${port}/callback`, close: () => void server.close() };
}

/** Note a server's tools, learnt while it was asked for something else. */
export function noteMcpTools(url: string, tools: McpTool[]): void {
  known.set(url, { tools });
}
