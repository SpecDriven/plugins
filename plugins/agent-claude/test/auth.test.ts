// How the app's Claude signs in (specs/agents/claude.feature.md "Claude
// Code's API is set in Settings → AI", "A proxy kept before is handed to
// Settings → AI once", "Claude runs without Claude Code installed"): what
// Claude Code's own settings say of a proxy, the launch a server picked in
// Settings → AI makes and the one Claude Code's own sign-in makes, the
// server check, what `claude auth status` says, the proxy kept before
// handed to Settings → AI, Claude Code fetched for the first start, and
// the routes — which never hand a key to the page.

import { test, expect, beforeEach, afterEach } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AiError } from "@specdriven/host";
import { handleApi } from "@specdriven/app/src/server/api";
import { ai } from "@specdriven/app/src/plugins/host/ai";
import { agents } from "@specdriven/app/src/plugins/host/agents";
import { pluginSection } from "@specdriven/app/src/plugins/host/pluginSettings";
import { secretStore, setSecretBackend } from "@specdriven/app/src/server/secrets";
import { readState, writeState } from "@specdriven/app/src/server/state";
import { CLAUDE_API_USE, FALLBACK_MODEL, HANDED_OVER_KEY, claudeServer, handOverProxy } from "../src/aiServer";
import { checkProxy, claudeLaunch, claudeProcessEnv, detectClaudeProxy, isAnthropicApi, launchFor, loginStatus, parseLoginStatus } from "../src/auth";
import { claudeAvailable, ensureClaude, onClaudeFetched, setClaudeAvailability } from "../src/cli";
import { claudeSettingsOf, normalizeClaudeAuth, normalizeClaudeProxyUrl, normalizeDefaultModel, oldProxyOf } from "../src/settings";
import { forgetAccountModels } from "../src/accountModels";
import { setQueryFactory, type QueryFactory, type QueryLike } from "../src/provider";
import { mountPlugin, quietProfile } from "./app";

/** The store the proxy token lived in before 2.0.0, as HostConfig.secrets("token") names it for this plugin. */
const tokenStore = () => secretStore("agent-claude.token");
let unmount: () => Promise<void> = async () => {};

const realRoot = process.env.SPECDRIVEN_ROOT;
const realHome = process.env.SPECDRIVEN_HOME;
const realConfig = process.env.CLAUDE_CONFIG_DIR;
const SAVED_ENV = ["DEMO_MODE", "SPECDRIVEN_HOSTED", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_API_KEY"] as const;
const savedEnv: Record<string, string | undefined> = {};

let root: string;
let home: string;
let config: string;
let data: string;

/** Every server Settings → AI keeps, forgotten, so one test's never answers another's. */
async function forgetServers(): Promise<void> {
  for (const e of (await ai.describe()).endpoints) await ai.endpoints.remove(e.id).catch(() => {});
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-claude-auth-"));
  home = await mkdtemp(join(tmpdir(), "specdriven-claude-auth-home-"));
  config = join(home, "claude");
  data = join(root, "data");
  await mkdir(config, { recursive: true });
  await mkdir(data, { recursive: true });
  process.env.SPECDRIVEN_ROOT = root;
  process.env.SPECDRIVEN_HOME = home;
  process.env.CLAUDE_CONFIG_DIR = config;
  for (const name of SAVED_ENV) {
    savedEnv[name] = process.env[name];
    delete process.env[name];
  }
  setSecretBackend("agent-claude.token", null);
  setSecretBackend("ai.keys", null);
  setClaudeAvailability(() => true);
  await writeState({ dataRepo: data, ...quietProfile(data) }, root);
  unmount = await mountPlugin();
});

afterEach(async () => {
  await forgetServers();
  await unmount();
  forgetAccountModels();
  setQueryFactory(null);
  setClaudeAvailability(null);
  setSecretBackend("agent-claude.token", null);
  setSecretBackend("ai.keys", null);
  await rm(root, { recursive: true, force: true });
  await rm(home, { recursive: true, force: true });
  for (const [name, value] of [
    ["SPECDRIVEN_ROOT", realRoot],
    ["SPECDRIVEN_HOME", realHome],
    ["CLAUDE_CONFIG_DIR", realConfig],
    ...SAVED_ENV.map((name) => [name, savedEnv[name]] as const),
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

const userSettings = (env: Record<string, string>) =>
  writeFile(join(config, "settings.json"), JSON.stringify({ env }));

/** An environment that reads this test's Claude config, never the machine's. */
const envOf = (extra: Record<string, string> = {}) => ({ CLAUDE_CONFIG_DIR: config, ...extra });

const call = async (method: string, path: string, body?: unknown) => {
  const res = (await handleApi(
    new Request(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  ))!;
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
};

/** Keep an Anthropic server in Settings → AI and pick it for Claude Code; its connection. */
async function pickServer(baseUrl: string, key?: string): Promise<string> {
  const connection = await ai.endpoints.save({ kind: "anthropic", baseUrl, model: "claude-sonnet-4-5", ...(key ? { key } : {}) });
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection } } });
  return connection;
}


test("detectClaudeProxy reads the environment, then each settings file, the later winning", async () => {
  const cwd = join(root, "work");
  await mkdir(join(cwd, ".claude"), { recursive: true });
  expect(await detectClaudeProxy(cwd, {}, config)).toEqual({ url: null, urlSource: null, token: null, tokenSource: null });
  expect(await detectClaudeProxy(cwd, { ANTHROPIC_BASE_URL: "http://env:1", ANTHROPIC_AUTH_TOKEN: "env-token" }, config)).toEqual({
    url: "http://env:1",
    urlSource: "environment",
    token: "env-token",
    tokenSource: "environment",
  });
  await userSettings({ ANTHROPIC_BASE_URL: "http://user:2" });
  const user = await detectClaudeProxy(cwd, { ANTHROPIC_BASE_URL: "http://env:1", ANTHROPIC_AUTH_TOKEN: "env-token" }, config);
  expect(user.url).toBe("http://user:2");
  expect(user.urlSource).toBe(join(config, "settings.json"));
  expect(user.token).toBe("env-token"); // the file named no token: the environment's stands
  await writeFile(join(cwd, ".claude", "settings.json"), "{ not json");
  await writeFile(
    join(cwd, ".claude", "settings.local.json"),
    JSON.stringify({ env: { ANTHROPIC_BASE_URL: "http://local:3", ANTHROPIC_AUTH_TOKEN: "local-token" } }),
  );
  const local = await detectClaudeProxy(cwd, {}, config);
  expect(local).toEqual({
    url: "http://local:3",
    urlSource: join(cwd, ".claude", "settings.local.json"),
    token: "local-token",
    tokenSource: join(cwd, ".claude", "settings.local.json"),
  });
});


test("the settings kept before 2.0.0 are normalized, and only a stored proxy sign-in names a proxy to hand over", () => {
  expect(normalizeClaudeAuth("login")).toBe("login");
  expect(normalizeClaudeAuth("proxy")).toBe("proxy");
  expect(normalizeClaudeAuth("ldap")).toBeNull();
  expect(normalizeClaudeProxyUrl(" http://localhost:6655/anthropic/ ")).toBe("http://localhost:6655/anthropic/");
  expect(normalizeClaudeProxyUrl("localhost:6655")).toBeNull();
  expect(normalizeClaudeProxyUrl("ftp://x")).toBeNull();
  expect(oldProxyOf({ claudeAuth: "proxy", claudeProxyUrl: "http://proxy.test:9/" })).toBe("http://proxy.test:9/");
  expect(oldProxyOf({ claudeAuth: "login", claudeProxyUrl: "http://proxy.test:9/" })).toBeNull();
  expect(oldProxyOf({ claudeProxyUrl: "http://proxy.test:9/" })).toBeNull();
  expect(oldProxyOf({ claudeAuth: "proxy" })).toBeNull();
});

test("the default model is an alias or a model id, trimmed; anything else is Claude Code's own", () => {
  expect(normalizeDefaultModel(" opus ")).toBe("opus");
  expect(normalizeDefaultModel("claude-sonnet-4-5[1m]")).toBe("claude-sonnet-4-5[1m]");
  expect(normalizeDefaultModel("us.anthropic.claude-opus-4-5-20251101-v1:0")).toBe("us.anthropic.claude-opus-4-5-20251101-v1:0");
  expect(normalizeDefaultModel("")).toBeNull();
  expect(normalizeDefaultModel("claude opus")).toBeNull();
  expect(normalizeDefaultModel("--dangerously-skip-permissions")).toBeNull();
  expect(normalizeDefaultModel("x".repeat(201))).toBeNull();
  expect(normalizeDefaultModel(7)).toBeNull();
});

// --- the launch -------------------------------------------------------------

test("a server picked in Settings → AI steers Claude Code through --settings, which beats its own files", async () => {
  const env = {
    CLAUDE_CONFIG_DIR: config,
    PATH: "/bin",
    CLAUDECODE: "1",
    CLAUDE_CODE_ENTRYPOINT: "cli",
    ANTHROPIC_BASE_URL: "http://env:1",
    ANTHROPIC_AUTH_TOKEN: "env-token",
    ANTHROPIC_API_KEY: "sk-env",
  };
  // A proxy: its address, its key as the bearer token, and no API key to pre-empt it.
  const proxy = launchFor({ label: "Proxy", url: "http://proxy.test:9", token: "app-token" }, null, env);
  expect(proxy.apiBaseUrl).toBe("http://proxy.test:9");
  expect(JSON.parse(proxy.extraArgs.settings!)).toEqual({
    env: { ANTHROPIC_BASE_URL: "http://proxy.test:9", ANTHROPIC_AUTH_TOKEN: "app-token", ANTHROPIC_API_KEY: "" },
  });
  expect(proxy.env.CLAUDECODE).toBeUndefined();
  expect(proxy.env.CLAUDE_CODE_ENTRYPOINT).toBeUndefined();
  expect(proxy.env.ANTHROPIC_BASE_URL).toBe("http://env:1"); // Claude Code's to override

  // Anthropic's own API: the key goes as an API key, the bearer token cleared.
  const anthropic = launchFor({ label: "Anthropic", url: "https://api.anthropic.com", token: "sk-ant" }, null, env);
  expect(JSON.parse(anthropic.extraArgs.settings!)).toEqual({
    env: { ANTHROPIC_BASE_URL: "https://api.anthropic.com", ANTHROPIC_API_KEY: "sk-ant", ANTHROPIC_AUTH_TOKEN: "" },
  });
  expect(isAnthropicApi("https://api.anthropic.com.evil.test")).toBe(false);

  // A server that wants no key: the address alone.
  const bare = launchFor({ label: "Local", url: "http://127.0.0.1:4000", token: null }, null, env);
  expect(JSON.parse(bare.extraArgs.settings!)).toEqual({ env: { ANTHROPIC_BASE_URL: "http://127.0.0.1:4000" } });

  // Nothing picked: Claude Code's own sign-in, nothing set aside, nothing added.
  const own = launchFor(null, null, env);
  expect(own.server).toBeNull();
  expect(own.extraArgs).toEqual({});
  expect(own.apiBaseUrl).toBeUndefined();
  expect(own.env).toEqual(claudeProcessEnv(env));
  expect(own.env.ANTHROPIC_API_KEY).toBe("sk-env");
  expect(claudeProcessEnv({ CLAUDECODE: "1", A: "b" })).toEqual({ A: "b" });

  // Where Claude Code's own settings send its calls is where the pane says they go.
  await userSettings({ ANTHROPIC_BASE_URL: "http://localhost:6655/anthropic/" });
  expect((await claudeLaunch(null, data, envOf())).apiBaseUrl).toBe("http://localhost:6655/anthropic/");
  expect((await claudeLaunch({ label: "P", url: "http://proxy.test:9", token: null }, data, envOf())).apiBaseUrl).toBe("http://proxy.test:9");
});

test("the server is the one Settings → AI picked for Claude Code; nothing picked is Claude Code's own sign-in, and a pick it cannot use is refused", async () => {
  const use = ai.use(CLAUDE_API_USE);
  expect(await claudeServer(use)).toBeNull();
  // The default answers every other use, never Claude Code's.
  const anthropic = await ai.endpoints.save({ kind: "anthropic", baseUrl: "http://proxy.test:9/", model: "claude-sonnet-4-5", key: "app-token" });
  await ai.configure({ default: { connection: anthropic } });
  expect(await claudeServer(use)).toBeNull();
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection: anthropic } } });
  expect(await claudeServer(use)).toEqual({ label: "claude-sonnet-4-5 (proxy.test:9)", url: "http://proxy.test:9", token: "app-token" });
  const lm = await ai.endpoints.save({ kind: "openai", baseUrl: "http://localhost:1234/v1", model: "qwen3" });
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection: lm } } });
  const refused = await claudeServer(use).catch((e: Error & { status?: number }) => e);
  expect((refused as { status?: number }).status).toBe(409);
  expect((refused as Error).message).toBe("qwen3 (localhost:1234) is no Anthropic API server — pick another model for Claude Code in Settings → AI");
  await ai.configure({ default: null, uses: { [CLAUDE_API_USE.id]: null } });
});


// --- the proxy check ------------------------------------------------------

test("checkProxy asks for the model list and reads the answer", async () => {
  const seen: { path: string; auth: string | null; key: string | null }[] = [];
  let status = 200;
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      const url = new URL(req.url);
      seen.push({ path: url.pathname, auth: req.headers.get("authorization"), key: req.headers.get("x-api-key") });
      return new Response("{}", { status });
    },
  });
  try {
    const base = `http://127.0.0.1:${server.port}/anthropic/`;
    expect((await checkProxy(base, "tok")).result).toBe("ok");
    expect(seen[0]).toEqual({ path: "/anthropic/v1/models", auth: "Bearer tok", key: "tok" });
    expect((await checkProxy(`http://127.0.0.1:${server.port}/anthropic`, null)).result).toBe("ok");
    expect(seen[1]).toEqual({ path: "/anthropic/v1/models", auth: null, key: null });
    status = 401;
    expect((await checkProxy(base, "tok")).result).toBe("unauthorized");
    status = 500;
    const odd = await checkProxy(base, "tok");
    expect(odd.result).toBe("unexpected");
    expect(odd.detail).toContain("500");
  } finally {
    server.stop(true);
  }
  const gone = await checkProxy(`http://127.0.0.1:${server.port}/`, "tok");
  expect(gone.result).toBe("unreachable");
  expect((await checkProxy("not a url", null)).result).toBe("unreachable");
});

// --- the account: status, the email sign-in, sign out ---------------------

test("parseLoginStatus reads what claude auth status --json says", () => {
  expect(parseLoginStatus('{"loggedIn":true,"authMethod":"claude.ai","email":"ada@example.com"}')).toEqual({
    loggedIn: true,
    method: "claude.ai",
    email: "ada@example.com",
  });
  expect(parseLoginStatus('{"loggedIn":false,"authMethod":"none"}')).toEqual({ loggedIn: false, method: "none", email: null });
  expect(parseLoginStatus("garbage")).toEqual({ loggedIn: false, method: "unknown", email: null });
});

test("loginStatus asks Claude Code as it is set up on its own, and says missing without one", async () => {
  const calls: { cmd: string; args: string[] }[] = [];
  const status = await loginStatus(async (cmd, args) => {
    calls.push({ cmd, args });
    return { exitCode: 0, stdout: '{"loggedIn":true,"authMethod":"claude.ai","email":"ada@example.com"}', stderr: "" };
  });
  expect(status).toEqual({ loggedIn: true, method: "claude.ai", email: "ada@example.com" });
  expect(calls).toEqual([{ cmd: "claude", args: ["auth", "status", "--json"] }]);
  setClaudeAvailability(() => false);
  expect(await loginStatus()).toEqual({ loggedIn: false, method: "missing", email: null });
});

test("a token login names no account, even with a profile in Claude Code's config", async () => {
  // The profile in .claude.json may be another Claude's — the desktop
  // app's, on a machine with both — so only what the CLI says names one.
  const answer = (stdout: string) => loginStatus(async () => ({ exitCode: 0, stdout, stderr: "" }));
  await writeFile(join(config, ".claude.json"), JSON.stringify({ oauthAccount: { emailAddress: "ada@example.com" } }));
  expect(await answer('{"loggedIn":true,"authMethod":"oauth_token"}')).toEqual({ loggedIn: true, method: "oauth_token", email: null });
  expect((await answer('{"loggedIn":true,"authMethod":"claude.ai","email":"bo@example.com"}')).email).toBe("bo@example.com");
  expect((await answer('{"loggedIn":true,"authMethod":"api_key"}')).email).toBeNull();
  expect((await answer('{"loggedIn":false,"authMethod":"none"}')).email).toBeNull();
});

// --- Claude Code fetched for the first start ------------------------------------

test("with no Claude Code a Claude can still be started: this platform's is fetched the first time, and the app told", async () => {
  setClaudeAvailability(() => true);
  expect(await ensureClaude(async () => "/never")).toBe("claude");
  // The seam says there is none: nothing to fetch it with in a test, so it says so.
  setClaudeAvailability(() => false);
  expect(claudeAvailable()).toBe(false);
  expect(await ensureClaude(async () => "/fetched/claude").catch((e: Error) => e.message)).toBe("Claude Code is not installed");
  // Without the seam, on a PATH with no claude: fetched, and the listeners told once.
  setClaudeAvailability(null);
  const realPath = process.env.PATH;
  process.env.PATH = home;
  let told = 0;
  const off = onClaudeFetched(() => told++);
  try {
    let fetched = 0;
    expect(await ensureClaude(async () => (fetched++, "/fetched/claude"))).toBe("/fetched/claude");
    expect(fetched).toBe(1);
    expect(told).toBe(1);
  } finally {
    off();
    process.env.PATH = realPath;
  }
});

// --- the proxy kept before 2.0.0 -----------------------------------------------

test("the proxy kept before is handed to Settings → AI once, with its token as the key, and picked for Claude Code", async () => {
  const kept: Record<string, unknown> = { claudeAuth: "proxy", claudeProxyUrl: "http://localhost:6655/anthropic/", defaultModel: "opus" };
  const settings = { read: async () => ({ ...kept }), write: async (patch: Record<string, unknown>) => void Object.assign(kept, patch) };
  const secrets = { load: async () => ({ token: "app-token" }) };
  const asked: { url: string; token: string | null }[] = [];
  const models = async (url: string, token: string | null) => (asked.push({ url, token }), [{ value: "claude-opus-5-5" }]);
  ai.use(CLAUDE_API_USE);
  const connection = await handOverProxy(settings, secrets, ai, models);
  expect(connection).toMatch(/^endpoint:/);
  // An alias is no model a server names: the proxy's own list gives one.
  expect(asked).toEqual([{ url: "http://localhost:6655/anthropic/", token: "app-token" }]);
  const now = await ai.describe();
  expect(now.endpoints).toEqual([
    expect.objectContaining({ id: connection, kind: "anthropic", baseUrl: "http://localhost:6655/anthropic", model: "claude-opus-5-5", hasKey: true }),
  ]);
  expect(now.uses.find((u) => u.id === CLAUDE_API_USE.id)?.override).toEqual({ connection: connection! });
  expect(await claudeServer(ai.use(CLAUDE_API_USE))).toMatchObject({ url: "http://localhost:6655/anthropic", token: "app-token" });
  // Noted, and what was kept stays for a release; a second start hands nothing over.
  expect(kept).toMatchObject({ [HANDED_OVER_KEY]: true, claudeAuth: "proxy", claudeProxyUrl: "http://localhost:6655/anthropic/" });
  expect(await handOverProxy(settings, secrets, ai, models)).toBeNull();
  expect((await ai.describe()).endpoints).toHaveLength(1);
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
});

test("a handover keeps a pick made already, takes a full default model, and falls back where the proxy lists none", async () => {
  ai.use(CLAUDE_API_USE);
  const other = await pickServer("https://api.anthropic.com", "sk-ant");
  const kept: Record<string, unknown> = { claudeAuth: "proxy", claudeProxyUrl: "http://proxy.test:9/", defaultModel: "claude-sonnet-4-5" };
  const settings = { read: async () => ({ ...kept }), write: async (patch: Record<string, unknown>) => void Object.assign(kept, patch) };
  let listed = 0;
  const connection = await handOverProxy(settings, { load: async () => null }, ai, async () => (listed++, []));
  expect(listed).toBe(0);
  expect((await ai.describe()).endpoints.find((e) => e.id === connection)).toMatchObject({ model: "claude-sonnet-4-5", hasKey: false });
  // The pick made in Settings → AI before is not taken away.
  expect((await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id)?.override).toEqual({ connection: other });

  const unlisted: Record<string, unknown> = { claudeAuth: "proxy", claudeProxyUrl: "http://unlisted.test:9/" };
  const quiet = { read: async () => ({ ...unlisted }), write: async (patch: Record<string, unknown>) => void Object.assign(unlisted, patch) };
  const fallback = await handOverProxy(quiet, { load: async () => null }, ai, async () => Promise.reject(new Error("down")));
  expect((await ai.describe()).endpoints.find((e) => e.id === fallback)?.model).toBe(FALLBACK_MODEL);

  // An account sign-in, or none, has nothing to hand over: only noted.
  const login: Record<string, unknown> = { claudeAuth: "login", claudeProxyUrl: "http://ignored.test/" };
  const asLogin = { read: async () => ({ ...login }), write: async (patch: Record<string, unknown>) => void Object.assign(login, patch) };
  expect(await handOverProxy(asLogin, { load: async () => null }, ai)).toBeNull();
  expect(login[HANDED_OVER_KEY]).toBe(true);
  expect((await ai.describe()).endpoints).toHaveLength(3);
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
});

test("where the AI service keeps nothing, nothing is handed over or noted, so a later start tries again", async () => {
  const kept: Record<string, unknown> = { claudeAuth: "proxy", claudeProxyUrl: "http://proxy.test:9/" };
  const settings = { read: async () => ({ ...kept }), write: async (patch: Record<string, unknown>) => void Object.assign(kept, patch) };
  const off = {
    ...ai,
    endpoints: { ...ai.endpoints, save: async () => Promise.reject(new AiError(403, "The demo asks no model")) },
  };
  expect(await handOverProxy(settings, { load: async () => null }, off, async () => [])).toBeNull();
  expect(kept[HANDED_OVER_KEY]).toBeUndefined();
});

test("the plugin hands its proxy over as it starts, and the first Claude goes through it", async () => {
  await unmount();
  await writeState(
    { dataRepo: data, pluginSettings: { "agent-claude": { adopted: true, claudeAuth: "proxy", claudeProxyUrl: "http://proxy.test:9/", defaultModel: "claude-opus-5-5" } }, ...quietProfile(data) },
    root,
  );
  await tokenStore().save({ token: "app-token" });
  unmount = await mountPlugin();
  const auth = await call("GET", "/api/claude/auth");
  expect(auth.body.server).toEqual({ label: "claude-opus-5-5 (proxy.test:9)", url: "http://proxy.test:9" });
  expect(JSON.stringify(auth.body)).not.toContain("app-token");
  expect(pluginSection((await readState(root)) as Record<string, unknown>, "agent-claude")).toMatchObject({ [HANDED_OVER_KEY]: true });
});

// --- the routes -------------------------------------------------------------

test("GET /api/claude/auth says where the calls go — the server picked, or Claude Code's own sign-in — never a key", async () => {
  setClaudeAvailability(() => false);
  await userSettings({ ANTHROPIC_BASE_URL: "http://localhost:6655/anthropic/", ANTHROPIC_AUTH_TOKEN: "file-secret" });
  const own = await call("GET", "/api/claude/auth");
  expect(own.status).toBe(200);
  expect(own.body).toMatchObject({
    server: null,
    problem: null,
    own: { url: "http://localhost:6655/anthropic/", login: { loggedIn: false, method: "missing", email: null } },
    cliAvailable: false,
    defaultModel: null,
  });
  expect((own.body.own as { urlSource: string }).urlSource).toContain("settings.json");
  expect(JSON.stringify(own.body)).not.toContain("file-secret");

  await pickServer("http://proxy.test:9/", "ai-secret");
  const picked = await call("GET", "/api/claude/auth");
  expect(picked.body).toMatchObject({ server: { label: "claude-sonnet-4-5 (proxy.test:9)", url: "http://proxy.test:9" }, problem: null, own: null });
  expect(JSON.stringify(picked.body)).not.toContain("ai-secret");

  const lm = await ai.endpoints.save({ kind: "openai", baseUrl: "http://localhost:1234/v1", model: "qwen3" });
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection: lm } } });
  expect((await call("GET", "/api/claude/auth")).body).toMatchObject({ server: null, problem: expect.stringContaining("is no Anthropic API server") });
  await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
  // Claude Code's use is listed in Settings → AI while the plugin is on.
  expect((await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id)).toMatchObject({ label: "Claude Code", needs: ["anthropic"], unpicked: "Claude Code's own sign-in" });
  await unmount();
  expect((await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id)).toBeUndefined();
  unmount = await mountPlugin();
});

test("GET /api/claude/models lists the server's models, else the signed-in account's, asked once per sign-in", async () => {
  const asked: Parameters<QueryFactory>[0][] = [];
  setQueryFactory((args) => {
    asked.push(args);
    return {
      accountInfo: async () => ({ email: "ada@example.com", subscriptionType: "Claude Max", apiProvider: "firstParty" }),
      supportedModels: async () => [
        { value: "default", resolvedModel: "claude-sonnet-4-6", displayName: "Default (recommended)", description: "Use the default model" },
        { value: "opus", resolvedModel: "claude-opus-4-8", displayName: "Opus", description: "Opus 4.8 · Best for everyday, complex tasks" },
        { value: "two words", displayName: "Broken", description: "" },
      ],
    } as unknown as QueryLike;
  });
  // Claude Code's own sign-in, with someone signed in: a Claude Code
  // started for nothing else lists the account's models — no prompt, no
  // tools, no session left behind, nothing set aside — once.
  const signedIn = join(home, "bin");
  await mkdir(signedIn, { recursive: true });
  const { linkExecutable } = await import("@specdriven/app/tests/helpers/fakeBin");
  linkExecutable(signedIn, "claude", `#!/bin/sh\necho '{"loggedIn":true,"authMethod":"claude.ai","email":"ada@example.com"}'\n`);
  const realPath = process.env.PATH;
  process.env.PATH = `${signedIn}:${realPath ?? ""}`;
  setClaudeAvailability(null);
  try {
    const listed = await call("GET", "/api/claude/models");
    expect(listed.status).toBe(200);
    expect(listed.body.models).toEqual([
      { value: "default", resolvedModel: "claude-sonnet-4-6", displayName: "Default (recommended)", description: "Use the default model" },
      { value: "opus", resolvedModel: "claude-opus-4-8", displayName: "Opus", description: "Opus 4.8 · Best for everyday, complex tasks" },
    ]);
    expect(asked).toHaveLength(1);
    const { prompt, options } = asked[0]!;
    expect(options).toMatchObject({ tools: [], settingSources: [], persistSession: false });
    expect(options.extraArgs).toBeUndefined();
    expect(options.abortController!.signal.aborted).toBe(true);
    const sent: unknown[] = [];
    for await (const m of prompt) sent.push(m);
    expect(sent).toEqual([]);
    await call("GET", "/api/claude/models");
    expect(asked).toHaveLength(1);
  } finally {
    process.env.PATH = realPath;
    setClaudeAvailability(() => true);
  }

  // A server picked: it is asked instead — once, with its key — and the account is not.
  let listedFromServer = 0;
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      listedFromServer++;
      if (req.headers.get("authorization") !== "Bearer ai-key") return new Response("{}", { status: 401 });
      return Response.json({ data: [{ id: "claude-sonnet-4-6", display_name: "Claude Sonnet 4.6" }], has_more: false });
    },
  });
  try {
    await pickServer(`http://127.0.0.1:${server.port}/`);
    const refusedList = await call("GET", "/api/claude/models");
    expect(refusedList.status).toBe(502);
    expect(refusedList.body.error).toContain("HTTP 401");
    await pickServer(`http://127.0.0.1:${server.port}/`, "ai-key");
    expect((await call("GET", "/api/claude/models")).body).toEqual({
      models: [{ value: "claude-sonnet-4-6", displayName: "Claude Sonnet 4.6", description: "Claude Sonnet 4.6" }],
    });
    await call("GET", "/api/claude/models");
    expect(listedFromServer).toBe(2);
  } finally {
    server.stop(true);
    await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
  }
  expect(asked).toHaveLength(1);
});

test("a Claude Code that does not list its models in time is an error, and the next ask tries again", async () => {
  const fake = join(home, "bin");
  await mkdir(fake, { recursive: true });
  const { linkExecutable } = await import("@specdriven/app/tests/helpers/fakeBin");
  linkExecutable(fake, "claude", `#!/bin/sh\necho '{"loggedIn":true,"authMethod":"claude.ai","email":"ada@example.com"}'\n`);
  const realPath = process.env.PATH;
  process.env.PATH = `${fake}:${realPath ?? ""}`;
  setClaudeAvailability(null);
  try {
    setQueryFactory(() => ({ supportedModels: async () => { throw new Error("Claude Code exited"); } }) as unknown as QueryLike);
    const failed = await call("GET", "/api/claude/models");
    expect(failed.status).toBe(502);
    expect(failed.body).toEqual({ models: [], error: "Claude Code exited" });
    setQueryFactory(() => ({ supportedModels: async () => [{ value: "opus", displayName: "Opus", description: "" }] }) as unknown as QueryLike);
    expect((await call("GET", "/api/claude/models")).body.models).toEqual([{ value: "opus", displayName: "Opus", description: "" }]);
  } finally {
    process.env.PATH = realPath;
  }
});

// An app from before the registry's `changed` hears nothing; the plugin runs as before there.
test.if(typeof (agents as { changed?: unknown }).changed === "function")(
  "another server picked in Settings → AI tells the app Claude's sign-in changed, once it is looked at",
  async () => {
    const changes: string[] = [];
    const unsubscribe = agents.subscribe((c) => {
      if (String(c.type) === "changed") changes.push(c.id);
    });
    try {
      await call("GET", "/api/claude/auth");
      expect(changes).toEqual([]);
      await pickServer("http://proxy.test:9/", "one");
      await call("GET", "/api/claude/auth");
      expect(changes).toEqual(["claude"]);
      await call("GET", "/api/claude/auth");
      expect(changes).toHaveLength(1);
      // A new key for the same server is a new sign-in too.
      await pickServer("http://proxy.test:9/", "two");
      await call("GET", "/api/claude/auth");
      expect(changes).toHaveLength(2);
      // The defaults are not a sign-in.
      expect((await call("PUT", "/api/claude/settings", { defaultModel: "opus" })).status).toBe(200);
      await call("GET", "/api/claude/auth");
      expect(changes).toHaveLength(2);
    } finally {
      unsubscribe();
      await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
    }
  },
);

test("the demo and the hosted app have no Claude section", async () => {
  process.env.DEMO_MODE = "1";
  expect((await call("GET", "/api/claude/auth")).status).toBe(403);
  expect((await call("GET", "/api/claude/models")).status).toBe(403);
  expect((await call("PUT", "/api/claude/settings", { defaultModel: "opus" })).status).toBe(403);
  delete process.env.DEMO_MODE;
  process.env.SPECDRIVEN_HOSTED = "1";
  expect((await call("GET", "/api/claude/auth")).status).toBe(403);
  expect((await call("GET", "/api/claude/settings")).status).toBe(403);
});

// The Claude agent plugin's own settings (src/settings.ts,
// specs/agents/agent-plugins.feature.md "The Settings page shows a plugin's
// section"): the default model and effort live in the plugin's section of
// settings.json, taken over from the top-level keys once, and change through
// its own route. Where the API calls go is not the route's any more.
test("the plugin adopts the old top-level keys once, and PUT /api/claude/settings changes only the model and effort", async () => {
  await unmount();
  await writeState(
    { dataRepo: data, claudeAuth: "login", claudeProxyUrl: "http://old.test:9/", agentFirstResponseSeconds: 30, ...quietProfile(data) } as unknown as Parameters<typeof writeState>[0],
    root,
  );
  unmount = await mountPlugin();
  const adopted = await readState(root);
  expect(adopted.pluginSettings).toEqual({
    "agent-claude": { adopted: true, claudeAuth: "login", claudeProxyUrl: "http://old.test:9/", agentFirstResponseSeconds: 30, [HANDED_OVER_KEY]: true },
  });
  // A wait kept before still counts; nothing sets one now.
  expect(claudeSettingsOf(pluginSection(adopted as Record<string, unknown>, "agent-claude"))).toEqual({
    firstResponseSeconds: 30,
    defaultModel: null,
    defaultEffort: null,
  });

  const own = await call("GET", "/api/claude/settings");
  expect(own.body).toEqual({ firstResponseSeconds: 30, defaultModel: null, defaultEffort: null });
  const changed = await call("PUT", "/api/claude/settings", { defaultModel: " sonnet ", defaultEffort: "high" });
  expect(changed.status).toBe(200);
  expect(changed.body).toEqual({ firstResponseSeconds: 30, defaultModel: "sonnet", defaultEffort: "high" });
  expect((await call("GET", "/api/claude/auth")).body).toMatchObject({ defaultModel: "sonnet", defaultEffort: "high" });

  // Null or "" forgets a default; a bad value, or only what is no longer the route's, is refused.
  const forgotten = await call("PUT", "/api/claude/settings", { defaultModel: "", defaultEffort: null });
  expect(forgotten.body).toMatchObject({ defaultModel: null, defaultEffort: null });
  expect((await call("PUT", "/api/claude/settings", { claudeAuth: "proxy", claudeProxyUrl: "http://x/" })).status).toBe(400);
  expect((await call("PUT", "/api/claude/settings", { firstResponseSeconds: 5 })).status).toBe(400);
  expect((await call("PUT", "/api/claude/settings", { defaultModel: "claude opus" })).status).toBe(400);
  expect((await call("PUT", "/api/claude/settings", { defaultEffort: "huge" })).status).toBe(400);
  expect((await call("PUT", "/api/claude/settings", {})).status).toBe(400);
  expect((await call("PUT", "/api/state", { claudeAuth: "proxy", agentFirstResponseSeconds: 5 })).status).toBe(400);
  // There is nothing left to sign in or out with here.
  for (const [method, path] of [["POST", "/api/claude/login"], ["POST", "/api/claude/token"], ["POST", "/api/claude/proxy/check"], ["POST", "/api/claude/logout"]] as const) {
    expect(await handleApi(new Request(`http://localhost${path}`, { method, body: "{}" }))).toBeNull();
  }
});

test("a Claude plugin switched off takes its routes, its provider and its use away", async () => {
  expect((await call("GET", "/api/claude/settings")).status).toBe(200);
  await unmount();
  expect(await handleApi(new Request("http://localhost/api/claude/settings"))).toBeNull();
  const noAgent = await call("POST", "/api/agent/chat", { name: "chat", agent: "claude" });
  expect(noAgent.status).toBe(400);
  expect((noAgent.body as { error: string }).error).toContain("agent must be");
  unmount = await mountPlugin();
  expect((await call("GET", "/api/claude/settings")).status).toBe(200);
});
