// How the app's Claude signs in (specs/agents/claude.feature.md "Claude
// Code's API is set in Settings → AI"). Two ways, and the plugin keeps
// neither: the Anthropic API server picked for "Claude Code" in Settings →
// AI — its address and key, handed over by the app's AI service
// (src/aiServer.ts) — or, with none picked, Claude Code's own sign-in, as it
// was set up on this machine (`claude` in a terminal, its own settings
// files). The plugin never writes into Claude Code's files.
//
// Claude Code applies the `env` block of ~/.claude/settings.json on top of
// the environment it is started with, so a value handed to the spawned
// process is not enough to steer it: the `--settings <json>` flag (the SDK's
// extraArgs) is what wins over every settings file, and an empty string there
// clears a value. Every Claude the app starts — the coding agent pane, the
// task estimate, self-fix — goes through claudeLaunch for that reason.
//
// Node APIs only — this module also runs under Electron.

import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { getLogger, run } from "@specdriven/host";
import type { RunResult } from "@specdriven/host";
import { claudeExecutable } from "./cli";

type Env = Record<string, string | undefined>;

const log = getLogger("agent-claude");

/** The CLI's own config dir, where its user settings file lives. */
export function claudeConfigDir(env: Env = process.env): string {
  return env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
}

/** What Claude Code's settings and the environment say of a proxy. */
export interface DetectedProxy {
  url: string | null;
  /** "environment" or the settings file the url came from. */
  urlSource: string | null;
  token: string | null;
  tokenSource: string | null;
}

/**
 * The proxy Claude Code would use on its own: ANTHROPIC_BASE_URL and
 * ANTHROPIC_AUTH_TOKEN from the environment it inherits, overridden by the
 * `env` block of each settings file it loads (settingSources: user, then
 * project, then local — the later one wins).
 */
export async function detectClaudeProxy(
  cwd: string,
  env: Env = process.env,
  configDir: string = claudeConfigDir(env),
): Promise<DetectedProxy> {
  const found: DetectedProxy = {
    url: env.ANTHROPIC_BASE_URL || null,
    urlSource: env.ANTHROPIC_BASE_URL ? "environment" : null,
    token: env.ANTHROPIC_AUTH_TOKEN || null,
    tokenSource: env.ANTHROPIC_AUTH_TOKEN ? "environment" : null,
  };
  for (const file of [
    join(configDir, "settings.json"),
    join(cwd, ".claude", "settings.json"),
    join(cwd, ".claude", "settings.local.json"),
  ]) {
    try {
      const block = (JSON.parse(await readFile(file, "utf8")) as { env?: Record<string, unknown> })?.env;
      if (!block || typeof block !== "object") continue;
      const url = block.ANTHROPIC_BASE_URL;
      if (typeof url === "string" && url) {
        found.url = url;
        found.urlSource = file;
      }
      const token = block.ANTHROPIC_AUTH_TOKEN;
      if (typeof token === "string" && token) {
        found.token = token;
        found.tokenSource = file;
      }
    } catch {
      // Missing or unreadable settings add nothing.
    }
  }
  return found;
}

/** The environment a Claude the app starts inherits. */
export function claudeProcessEnv(env: Env = process.env): Env {
  // A dev server started from inside a Claude Code terminal inherits the
  // marker that makes a nested `claude` refuse to start; the chat is not
  // nested in any sense that matters.
  const copy: Env = { ...env };
  delete copy.CLAUDECODE;
  delete copy.CLAUDE_CODE_ENTRYPOINT;
  return copy;
}

/** The Anthropic API server picked for Claude Code in Settings → AI, as a launch takes it. */
export interface ClaudeServer {
  /** What Settings → AI calls it. */
  label: string;
  url: string;
  /** Its key, or null for a server that wants none. */
  token: string | null;
}

/** What a Claude the app starts is given: its environment and CLI flags. */
export interface ClaudeLaunch {
  /** The server Settings → AI picked; null for Claude Code's own sign-in. */
  server: ClaudeServer | null;
  env: Env;
  /** The SDK's extraArgs: `--settings <json>` when a server is picked. */
  extraArgs: Record<string, string>;
  /** Where the API calls go when they were moved — by Settings → AI, or by
      Claude Code's own settings; undefined otherwise. */
  apiBaseUrl: string | undefined;
}

/** Whether an address is Anthropic's own API, which takes a key as `x-api-key` rather than as a bearer token. */
export function isAnthropicApi(url: string): boolean {
  try {
    return new URL(url).hostname.toLowerCase() === "api.anthropic.com";
  } catch {
    return false;
  }
}

/**
 * The launch for a server — pure, so a test can check it. With a server,
 * `--settings` sends every call to it with its key: as an API key to
 * Anthropic's own API, as a bearer token to any other address (a proxy or
 * gateway), the other credential cleared so it cannot win. With none,
 * Claude Code is left to its own sign-in; `ownBaseUrl` is where its own
 * settings send the calls, if anywhere.
 */
export function launchFor(server: ClaudeServer | null, ownBaseUrl: string | null = null, env: Env = process.env): ClaudeLaunch {
  const processEnv = claudeProcessEnv(env);
  if (!server) return { server: null, env: processEnv, extraArgs: {}, apiBaseUrl: ownBaseUrl ?? undefined };
  const credential = !server.token
    ? {}
    : isAnthropicApi(server.url)
      ? { ANTHROPIC_API_KEY: server.token, ANTHROPIC_AUTH_TOKEN: "" }
      : { ANTHROPIC_AUTH_TOKEN: server.token, ANTHROPIC_API_KEY: "" };
  const settings = { env: { ANTHROPIC_BASE_URL: server.url, ...credential } };
  return { server, env: processEnv, extraArgs: { settings: JSON.stringify(settings) }, apiBaseUrl: server.url };
}

/** The launch every Claude the app starts gets: the server Settings → AI picked, or Claude Code's own sign-in in `cwd`. */
export async function claudeLaunch(server: ClaudeServer | null, cwd: string, env: Env = process.env): Promise<ClaudeLaunch> {
  return launchFor(server, server ? null : (await detectClaudeProxy(cwd, env)).url, env);
}

// ---------------------------------------------------------------------------
// Claude Code's own sign-in: what `claude auth status` says, for the pane
// header's chip before a session says who it runs as.

export interface LoginStatus {
  loggedIn: boolean;
  /** Claude Code's authMethod: "claude.ai", "api_key", "oauth_token" (a
      token in the environment, CLAUDE_CODE_OAUTH_TOKEN), "none"; "missing"
      without a CLI, "unknown" when its answer made no sense. */
  method: string;
  email: string | null;
}

export type Runner = (cmd: string, args: string[], options?: { env?: Env }) => Promise<RunResult>;

/** Claude Code's `auth status --json`, as a LoginStatus. */
export function parseLoginStatus(stdout: string): LoginStatus {
  try {
    const parsed = JSON.parse(stdout) as { loggedIn?: unknown; authMethod?: unknown; email?: unknown };
    if (typeof parsed !== "object" || parsed === null) throw new Error("not an object");
    return {
      loggedIn: parsed.loggedIn === true,
      method: typeof parsed.authMethod === "string" && parsed.authMethod ? parsed.authMethod : "none",
      email: typeof parsed.email === "string" && parsed.email ? parsed.email : null,
    };
  } catch {
    return { loggedIn: false, method: "unknown", email: null };
  }
}

/** Who Claude Code is signed in as on its own, as every Claude the app starts with no server picked sees it. */
export async function loginStatus(runner: Runner = run): Promise<LoginStatus> {
  const claude = claudeExecutable();
  if (!claude) return { loggedIn: false, method: "missing", email: null };
  const result = await runner(claude, ["auth", "status", "--json"], { env: claudeProcessEnv() });
  if (result.exitCode !== 0 && !result.stdout.trim()) {
    log.warn("claude auth status gave no answer", { claude, exit: result.exitCode, stderr: result.stderr.trim().slice(-300) });
    return { loggedIn: false, method: "unknown", email: null };
  }
  const status = parseLoginStatus(result.stdout);
  log.debug("claude auth status", { claude, exit: result.exitCode, loggedIn: status.loggedIn, method: status.method });
  return status;
}

// ---------------------------------------------------------------------------
// The proxy: is it there, and does it take the token?

/** A token a request header can carry: printable ASCII, no spaces. One
    with a space, a line break or a letter outside ASCII in it (a pasted
    "Bearer sk-…", say) is refused by fetch, whose error quotes the header
    — the token with it. */
export const SENDABLE_TOKEN = /^[\x21-\x7e]+$/;

export const UNSENDABLE_TOKEN =
  "The proxy token has characters a request cannot carry — a space, a line break or a letter outside ASCII";

/** A message with every copy of the token taken out, for words that go
    back to the page (specs/agents/claude.feature.md S1: the token is
    never sent back to it). */
export function withoutToken(message: string, token: string | null): string {
  return token ? message.split(token).join("[token]") : message;
}

export type ProxyCheck = "ok" | "unauthorized" | "unreachable" | "unexpected";

/**
 * One request the API answers cheaply — GET /v1/models — with the token the
 * way Claude Code would send it (bearer, and as the key header too).
 */
export async function checkProxy(
  url: string,
  token: string | null,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<{ result: ProxyCheck; detail: string }> {
  let target: URL;
  try {
    target = new URL("v1/models", url.endsWith("/") ? url : `${url}/`);
  } catch {
    return { result: "unreachable", detail: "Not a url" };
  }
  if (token && !SENDABLE_TOKEN.test(token)) return { result: "unauthorized", detail: UNSENDABLE_TOKEN };
  const headers: Record<string, string> = { "anthropic-version": "2023-06-01" };
  if (token) {
    headers.authorization = `Bearer ${token}`;
    headers["x-api-key"] = token;
  }
  try {
    const res = await fetchFn(target, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (res.ok) return { result: "ok", detail: token ? "Reachable, and the token was accepted" : "Reachable" };
    if (res.status === 401 || res.status === 403) {
      return { result: "unauthorized", detail: token ? `The proxy refused the token (HTTP ${res.status})` : `The proxy wants a token (HTTP ${res.status})` };
    }
    return { result: "unexpected", detail: `Reachable, but it answered HTTP ${res.status}` };
  } catch (e) {
    const message = (e as Error).name === "TimeoutError" ? "no answer in time" : withoutToken((e as Error).message, token);
    return { result: "unreachable", detail: `Could not reach ${target.origin}: ${message}` };
  }
}
