// Property-based tests (Hegel) for how the app's Claude signs in
// (specs/agents/claude.feature.md "Claude Code's API is set in Settings →
// AI", in the specs repo): the proxy Claude Code's own settings name, the
// launch a server picked in Settings → AI gets and the one Claude Code's own
// sign-in gets, the plugin's settings patches, what `claude auth status`
// says, the server check and the model lists either sign-in offers. The
// routes and picks in Settings → AI as a sequence of steps are in
// signInMachine.property.test.ts.

import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as hegel from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { applyPluginPatch } from "@specdriven/app/src/plugins/host/pluginSettings";
import {
  checkProxy,
  claudeProcessEnv,
  detectClaudeProxy,
  isAnthropicApi,
  launchFor,
  parseLoginStatus,
  type ClaudeServer,
} from "../src/auth";
import { accountModels, accountModelsOf, forgetAccountModels, modelFamily, type AccountProbe } from "../src/accountModels";
import { fetchProxyModels, proxyModelsOf } from "../src/proxyModels";
import {
  CLAUDE_EFFORTS,
  claudeSettingsOf,
  claudeSettingsPatch,
  normalizeAgentFirstResponseSeconds,
  normalizeClaudeProxyUrl,
  normalizeDefaultModel,
  oldProxyOf,
} from "../src/settings";

type Env = Record<string, string | undefined>;

const PURE = { testCases: 1000 };
const FILES = { testCases: 300 };
const SLOW = 60_000;

// --- generators -------------------------------------------------------------

/** Anything a JSON settings value could be. */
const jsonValue = gs.oneOf<unknown>(
  gs.just(null),
  gs.booleans(),
  gs.integers({ minValue: -100, maxValue: 100 }),
  gs.text({ maxSize: 20 }),
  gs.arrays(gs.text({ maxSize: 5 }), { maxSize: 2 }),
);

/** A proxy url as people type them: real urls, near misses, junk. */
const urlish = gs.oneOf(
  gs.urls(),
  gs.sampledFrom([
    "http://localhost:6655/anthropic/",
    "https://proxy.test",
    " http://padded.test:9/ ",
    "localhost:6655",
    "ftp://proxy.test/",
    "file:///etc/passwd",
    "javascript:alert(1)",
    "http://",
    "",
    "   ",
  ]),
  gs.text({ maxSize: 30 }),
);

/** An env value: absent, empty or something. */
const envValue = gs.oneOf<string | undefined>(gs.just(undefined), gs.just(""), urlish, gs.text({ minSize: 1, maxSize: 20 }));

/** A settings file: missing, not JSON, JSON with or without an `env` block. */
type SettingsFile =
  | { kind: "missing" }
  | { kind: "garbage"; text: string }
  | { kind: "json"; env: unknown };
const settingsFile = gs.oneOf<SettingsFile>(
  gs.just({ kind: "missing" }),
  gs.text({ maxSize: 20 }).map((text) => ({ kind: "garbage", text })),
  gs.oneOf<unknown>(
    jsonValue,
    gs.record({ ANTHROPIC_BASE_URL: gs.oneOf<unknown>(urlish, jsonValue), ANTHROPIC_AUTH_TOKEN: gs.oneOf<unknown>(gs.text({ maxSize: 20 }), jsonValue) }),
    gs.record({ ANTHROPIC_BASE_URL: gs.oneOf<unknown>(urlish, jsonValue) }),
    gs.record({ ANTHROPIC_AUTH_TOKEN: gs.oneOf<unknown>(gs.text({ maxSize: 20 }), jsonValue) }),
  ).map((env) => ({ kind: "json", env })),
);

const authMode = gs.sampledFrom([null, "login", "proxy"] as const);

/** A plugin section as settings.json may hold it, valid or not. */
const section = gs.record({
  claudeAuth: gs.oneOf<unknown>(authMode, jsonValue),
  claudeProxyUrl: gs.oneOf<unknown>(urlish, jsonValue),
  agentFirstResponseSeconds: gs.oneOf<unknown>(
    gs.integers({ minValue: -5, maxValue: 600 }),
    gs.floats({ allowNan: true, allowInfinity: true }),
    jsonValue,
  ),
  defaultModel: gs.oneOf<unknown>(gs.sampledFrom(["opus", "sonnet", " sonnet ", "claude-opus-4-5[1m]", "two words", ""]), gs.text({ maxSize: 20 }), jsonValue),
  defaultEffort: gs.oneOf<unknown>(gs.sampledFrom([...CLAUDE_EFFORTS]), jsonValue),
});

/** The variables that steer where Claude Code's calls go and on what model. */
const API_VARS = [
  "ANTHROPIC_BASE_URL",
  "ANTHROPIC_AUTH_TOKEN",
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_MODEL",
  "ANTHROPIC_DEFAULT_OPUS_MODEL",
  "CLAUDE_CODE_ENABLE_GATEWAY_MODEL_DISCOVERY",
];

/** An environment with the variables the sign-in cares about, and others. */
const environment = gs.composite<Env>((tc) => {
  const env: Env = {};
  for (const name of [...API_VARS, "CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_OAUTH_TOKEN"]) {
    const value = tc.draw(envValue);
    if (value !== undefined) env[name] = value;
  }
  for (const [name, value] of tc.draw(gs.maps(gs.fromRegex("^[A-Z][A-Z0-9_]{0,10}$", { fullmatch: true }), gs.text({ maxSize: 10 }), { maxSize: 3 }))) {
    env[name] ??= value;
  }
  return env;
});

// --- Claude Code's own settings files ----------------------------------------

let dir: string;
let configDir: string;
let cwd: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "specdriven-claude-props-"));
  configDir = join(dir, "config");
  cwd = join(dir, "project");
  await mkdir(configDir, { recursive: true });
  await mkdir(join(cwd, ".claude"), { recursive: true });
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const FILE_PATHS = () => [join(configDir, "settings.json"), join(cwd, ".claude", "settings.json"), join(cwd, ".claude", "settings.local.json")];

async function writeSettingsFiles(files: SettingsFile[]): Promise<void> {
  await Promise.all(
    FILE_PATHS().map((path, i) => {
      const file = files[i]!;
      if (file.kind === "missing") return rm(path, { force: true });
      return writeFile(path, file.kind === "garbage" ? file.text : JSON.stringify({ env: file.env }));
    }),
  );
}

/** What Claude Code itself would make of the environment and the files:
    each later source overrides a value with a non-empty string. */
function expectedDetection(env: Env, files: SettingsFile[]) {
  let url = env.ANTHROPIC_BASE_URL || null;
  let urlSource: string | null = url ? "environment" : null;
  let token = env.ANTHROPIC_AUTH_TOKEN || null;
  let tokenSource: string | null = token ? "environment" : null;
  FILE_PATHS().forEach((path, i) => {
    const file = files[i]!;
    if (file.kind !== "json" || !file.env || typeof file.env !== "object") return;
    const block = file.env as Record<string, unknown>;
    if (typeof block.ANTHROPIC_BASE_URL === "string" && block.ANTHROPIC_BASE_URL) {
      url = block.ANTHROPIC_BASE_URL;
      urlSource = path;
    }
    if (typeof block.ANTHROPIC_AUTH_TOKEN === "string" && block.ANTHROPIC_AUTH_TOKEN) {
      token = block.ANTHROPIC_AUTH_TOKEN;
      tokenSource = path;
    }
  });
  return { url, urlSource, token, tokenSource };
}

test(
  "the detected proxy is the environment overridden by user, then project, then local settings",
  () =>
    hegel.testAsync(async (tc) => {
      const env = tc.draw(environment);
      const files = [tc.draw(settingsFile), tc.draw(settingsFile), tc.draw(settingsFile)];
      await writeSettingsFiles(files);
      expect(await detectClaudeProxy(cwd, env, configDir)).toEqual(expectedDetection(env, files));
    }, FILES),
  SLOW,
);

// --- the launch each sign-in gets ----------------------------------------------

const NESTING_VARS = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT"];

/** A server as Settings → AI hands it over: a proxy, Anthropic's own API, or something odd. */
const server = gs.record({
  label: gs.text({ minSize: 1, maxSize: 20 }),
  url: gs.oneOf(urlish, gs.sampledFrom(["https://api.anthropic.com", "https://API.anthropic.com/", "https://api.anthropic.com.evil.test"])),
  token: gs.optional(gs.text({ minSize: 1, maxSize: 20 })),
}) as unknown as gs.Generator<ClaudeServer>;

test("every launch drops the markers that make a nested claude refuse to start, keeps every other variable, and leaves the app's environment alone", () =>
  hegel.test((tc) => {
    const env = tc.draw(environment);
    const before = { ...env };
    const launch = launchFor(tc.draw(gs.optional(server)), tc.draw(gs.optional(urlish)), env);
    expect(env).toEqual(before);
    for (const name of NESTING_VARS) expect(launch.env).not.toHaveProperty(name);
    for (const [name, value] of Object.entries(env)) {
      if (NESTING_VARS.includes(name)) continue;
      expect(launch.env[name]).toBe(value);
    }
  }, PURE));

test("with no server picked Claude Code is left to its own sign-in: nothing set aside, nothing added", () =>
  hegel.test((tc) => {
    const env = tc.draw(environment);
    const own = tc.draw(gs.optional(urlish));
    const launch = launchFor(null, own, env);
    expect(launch.server).toBeNull();
    expect(launch.env).toEqual(claudeProcessEnv(env));
    expect(launch.extraArgs).toEqual({});
    expect(launch.apiBaseUrl).toBe(own ?? undefined);
  }, PURE));

test("a server picked in Settings → AI is named through --settings, its key as an API key to Anthropic's API and a bearer token elsewhere, the other cleared", () =>
  hegel.test((tc) => {
    const env = tc.draw(environment);
    const picked = tc.draw(server);
    const launch = launchFor(picked, tc.draw(gs.optional(urlish)), env);
    expect(launch.server).toEqual(picked);
    expect(launch.env).toEqual(claudeProcessEnv(env));
    expect(launch.apiBaseUrl).toBe(picked.url);
    expect(Object.keys(launch.extraArgs)).toEqual(["settings"]);
    const anthropic = isAnthropicApi(picked.url);
    expect(JSON.parse(launch.extraArgs.settings!)).toEqual({
      env: !picked.token
        ? { ANTHROPIC_BASE_URL: picked.url }
        : anthropic
          ? { ANTHROPIC_BASE_URL: picked.url, ANTHROPIC_API_KEY: picked.token, ANTHROPIC_AUTH_TOKEN: "" }
          : { ANTHROPIC_BASE_URL: picked.url, ANTHROPIC_AUTH_TOKEN: picked.token, ANTHROPIC_API_KEY: "" },
    });
    // Only Anthropic's own host takes the key as one; a look-alike does not.
    if (anthropic) expect(new URL(picked.url).hostname.toLowerCase()).toBe("api.anthropic.com");
  }, PURE));

// --- the plugin's own settings --------------------------------------------------

/** The section after a patch, as the app's HostConfig.settings.write applies it. */
function applied(before: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> {
  const state = { pluginSettings: { "agent-claude": { ...before } } } as unknown as Parameters<typeof applyPluginPatch>[0];
  return applyPluginPatch(state, "agent-claude", patch);
}

/** The section's entries with undefined values gone, as JSON would keep them. */
const stored = (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined));

test("putting back what GET /api/claude/settings answered changes nothing the plugin reads", () =>
  hegel.test((tc) => {
    const before = stored(tc.draw(section));
    const read = claudeSettingsOf(before);
    const parsed = claudeSettingsPatch(read);
    if ("error" in parsed) throw new Error(`the plugin's own answer was refused: ${parsed.error}`);
    expect(claudeSettingsOf(applied(before, parsed.patch))).toEqual(read);
  }, PURE));

/** One field of a PUT body: a valid value, a near miss, or something else entirely. */
const field = {
  defaultModel: gs.oneOf<unknown>(gs.just(null), gs.sampledFrom(["opus", " sonnet ", "claude-opus-4-5[1m]", "us.anthropic.claude-sonnet-4-5:0", "two words", ""]), gs.text({ maxSize: 20 }), jsonValue),
  defaultEffort: gs.oneOf<unknown>(gs.just(null), gs.sampledFrom([...CLAUDE_EFFORTS, "huge", "High"]), jsonValue),
};
type Field = keyof typeof field;
const FIELDS = Object.keys(field) as Field[];

/** The value a field reads back as once accepted, or "refused". */
function expectedField(name: Field, value: unknown): unknown {
  switch (name) {
    case "defaultModel": {
      if (value === null) return null;
      if (typeof value !== "string") return "refused";
      const model = value.trim();
      if (!model) return null;
      return /^[A-Za-z0-9][A-Za-z0-9._:/@\[\]-]{0,199}$/.test(model) ? model : "refused";
    }
    case "defaultEffort":
      return value === null || (CLAUDE_EFFORTS as readonly unknown[]).includes(value) ? value : "refused";
  }
}

test("a PUT body is taken whole or refused whole, and what it sets reads back as sent, trimmed", () =>
  hegel.test((tc) => {
    const before = stored(tc.draw(section));
    const names = tc.draw(gs.arrays(gs.sampledFrom(FIELDS), { minSize: 0, maxSize: FIELDS.length, unique: true }));
    const body: Record<string, unknown> = {};
    for (const name of names) body[name] = tc.draw(field[name]);
    const expected = Object.fromEntries(names.map((name) => [name, expectedField(name, body[name])]));
    const parsed = claudeSettingsPatch(body);
    if (names.length === 0 || Object.values(expected).includes("refused")) {
      expect(parsed).toHaveProperty("error");
      return;
    }
    if ("error" in parsed) throw new Error(`refused ${JSON.stringify(body)}: ${parsed.error}`);
    const after = applied(before, parsed.patch);
    const read = claudeSettingsOf(after);
    const untouched = claudeSettingsOf(before);
    for (const name of FIELDS) {
      expect(read[name] as unknown).toEqual(name in expected ? expected[name] : untouched[name]);
    }
    // Nothing a PUT says moves the API calls or the wait: those are not this route's.
    expect(read.firstResponseSeconds).toBe(untouched.firstResponseSeconds);
    for (const name of ["claudeAuth", "claudeProxyUrl", "agentFirstResponseSeconds"]) expect(after[name]).toEqual(before[name]);
  }, PURE));

test("a PUT that names only what is no longer the plugin's — the sign-in, the proxy, the wait — is refused", () =>
  hegel.test((tc) => {
    const body = { claudeAuth: tc.draw(authMode), claudeProxyUrl: tc.draw(urlish), firstResponseSeconds: tc.draw(gs.integers({ minValue: 0, maxValue: 60 })) };
    expect(claudeSettingsPatch(body)).toEqual({ error: "defaultModel or defaultEffort is required" });
  }, PURE));

test("the proxy kept before 2.0.0 is the one only a stored proxy sign-in with an http(s) url names", () =>
  hegel.test((tc) => {
    const before = stored(tc.draw(section));
    const url = oldProxyOf(before);
    if (before.claudeAuth !== "proxy") expect(url).toBeNull();
    else expect(url).toBe(normalizeClaudeProxyUrl(before.claudeProxyUrl));
  }, PURE));

test("a normalized proxy url is always http or https, and normalizes to itself", () =>
  hegel.test((tc) => {
    const normal = normalizeClaudeProxyUrl(tc.draw(gs.oneOf<unknown>(urlish, jsonValue)));
    if (normal === null) return;
    expect(["http:", "https:"]).toContain(new URL(normal).protocol);
    expect(normalizeClaudeProxyUrl(normal)).toBe(normal);
  }, PURE));

test("a normalized default model normalizes to itself", () =>
  hegel.test((tc) => {
    const model = normalizeDefaultModel(tc.draw(field.defaultModel));
    if (model !== null) expect(normalizeDefaultModel(model)).toBe(model);
  }, PURE));

test("the first-response wait reads as whole seconds, never negative, and normalizes to itself", () =>
  hegel.test((tc) => {
    const seconds = normalizeAgentFirstResponseSeconds(
      tc.draw(gs.oneOf<unknown>(gs.integers({ minValue: -3, maxValue: 600 }), gs.floats({ allowNan: true, allowInfinity: true }), jsonValue)),
    );
    expect(Number.isInteger(seconds) && seconds >= 0).toBe(true);
    expect(normalizeAgentFirstResponseSeconds(seconds)).toBe(seconds);
  }, PURE));

// --- what `claude auth status --json` says --------------------------------------

test("any answer from claude auth status reads as a status; only loggedIn: true is a sign-in", () =>
  hegel.test((tc) => {
    const object = tc.draw(
      gs.record({
        loggedIn: gs.oneOf<unknown>(gs.booleans(), gs.sampledFrom(["true", 1, null]), jsonValue),
        authMethod: gs.oneOf<unknown>(gs.sampledFrom(["claude.ai", "api_key", "oauth_token", "none", ""]), jsonValue),
        email: gs.oneOf<unknown>(gs.emails(), gs.just(""), jsonValue),
      }),
    );
    const stdout = tc.draw(gs.oneOf(gs.just(JSON.stringify(object)), gs.text({ maxSize: 40 }), gs.sampledFrom(["null", "[]", "42", '"x"', ""])));
    const status = parseLoginStatus(stdout);
    let parsed: unknown;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      parsed = undefined;
    }
    if (typeof parsed !== "object" || parsed === null) {
      expect(status).toEqual({ loggedIn: false, method: "unknown", email: null });
      return;
    }
    const p = parsed as Record<string, unknown>;
    expect(status).toEqual({
      loggedIn: p.loggedIn === true,
      method: typeof p.authMethod === "string" && p.authMethod ? p.authMethod : "none",
      email: typeof p.email === "string" && p.email ? p.email : null,
    });
  }, PURE));

// --- the proxy ------------------------------------------------------------------

/** A proxy token: distinctive enough that finding it in a message means it leaked. */
const secret = gs.fromRegex("^sk-[A-Za-z0-9]{8,24}$", { fullmatch: true });

/** A fetch that answers with `status` and keeps what it was asked. */
function answering(status: number | "throw", seen: { url: string; headers: Record<string, string> }[]): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(input), headers: { ...(init?.headers as Record<string, string>) } });
    if (status === "throw") throw new Error("connection refused");
    return new Response("{}", { status });
  }) as typeof fetch;
}

const httpStatus = gs.oneOf(gs.integers({ minValue: 200, maxValue: 599 }), gs.sampledFrom([200, 204, 401, 403, 404, 500, 502]));

test(
  "Check proxy asks GET /v1/models under the url, with or without its trailing slash, and reads the status as ok, unauthorized or unexpected",
  () =>
    hegel.testAsync(async (tc) => {
      const base = tc.draw(gs.oneOf(gs.urls(), gs.sampledFrom(["http://localhost:6655/anthropic", "https://proxy.test/a/b/", "http://p.test/a?key=1", "http://p.test/a#x"])));
      const token = tc.draw(gs.optional(secret));
      const status = tc.draw(gs.oneOf<number | "throw">(httpStatus, gs.just("throw")));
      const seen: { url: string; headers: Record<string, string> }[] = [];
      const plain = await checkProxy(base.replace(/\/+$/, ""), token, answering(status, seen));
      const slashed = await checkProxy(`${base.replace(/\/+$/, "")}/`, token, answering(status, seen));
      expect(slashed).toEqual(plain);
      expect(seen).toHaveLength(2);
      expect(seen[0]!.url).toBe(seen[1]!.url);
      const target = new URL(seen[0]!.url);
      expect(target.pathname.endsWith("/v1/models")).toBe(true);
      expect(target.origin).toBe(new URL(base).origin);
      // Under the url's path — unless it has a query or fragment, which the
      // appended "/" lands in; Claude Code's SDK appends the API path to the
      // string, so no request url follows from such a base either.
      if (!/[?#]/.test(base)) expect(target.pathname.startsWith(new URL(`${base.replace(/\/+$/, "")}/`).pathname)).toBe(true);
      expect(seen[0]!.headers.authorization).toBe(token ? `Bearer ${token}` : undefined);
      expect(seen[0]!.headers["x-api-key"]).toBe(token ?? undefined);
      const expected =
        status === "throw" ? "unreachable" : status >= 200 && status < 300 ? "ok" : status === 401 || status === 403 ? "unauthorized" : "unexpected";
      expect(plain.result).toBe(expected);
      if (token) expect(plain.detail).not.toContain(token);
    }, PURE),
  SLOW,
);

test(
  "Check proxy never throws, whatever is typed as the url",
  () =>
    hegel.testAsync(async (tc) => {
      const url = tc.draw(urlish);
      const result = await checkProxy(url, null, answering(200, []));
      expect(["ok", "unauthorized", "unreachable", "unexpected"]).toContain(result.result);
    }, PURE),
  SLOW,
);

/** A model row as the API or Claude Code might hand it over. */
const modelId = gs.oneOf(
  gs.sampledFrom(["opus", "sonnet", "default", "claude-sonnet-4-6", "claude-opus-4-5[1m]", "two words", "", " opus "]),
  gs.fromRegex("^[a-z][a-z0-9-]{0,12}$", { fullmatch: true }),
  gs.text({ maxSize: 12 }),
);

const firstAppearances = (ids: unknown[]): string[] => {
  const out: string[] = [];
  for (const id of ids) {
    const value = normalizeDefaultModel(id);
    if (value && !out.includes(value)) out.push(value);
  }
  return out;
};

test("a proxy's model list keeps each valid id once, in the order it first came, and at most 200", () =>
  hegel.test((tc) => {
    const rows = tc.draw(
      gs.arrays(
        gs.oneOf<unknown>(gs.record({ id: gs.oneOf<unknown>(modelId, jsonValue), display_name: gs.oneOf<unknown>(gs.text({ maxSize: 12 }), jsonValue) }), jsonValue),
        { maxSize: 30 },
      ),
    );
    const models = proxyModelsOf(rows);
    const ids = rows.map((r) => (r && typeof r === "object" ? (r as { id?: unknown }).id : undefined));
    expect(models.map((m) => m.value)).toEqual(firstAppearances(ids).slice(0, 200));
    for (const m of models) expect(m.displayName.length).toBeGreaterThan(0);
  }, PURE));

test(
  "a proxy's pages are read until it says there are no more, as one list",
  () =>
    hegel.testAsync(async (tc) => {
      const pages = tc.draw(
        gs.arrays(gs.arrays(modelId, { maxSize: 6 }), { minSize: 1, maxSize: 12 }),
      );
      const asked: URL[] = [];
      const fetchFn = (async (input: string | URL) => {
        const url = new URL(String(input));
        asked.push(url);
        const after = url.searchParams.get("after_id");
        const index = after === null ? 0 : Number(after.slice("page-".length)) + 1;
        const page = pages[index] ?? [];
        return Response.json({ data: page.map((id) => ({ id })), has_more: index < pages.length - 1, last_id: `page-${index}` });
      }) as typeof fetch;
      const models = await fetchProxyModels("http://proxy.test/x", null, fetchFn);
      // Ten pages at most, and no further page once 200 models are in.
      const read: unknown[] = [];
      let i = 0;
      for (; i < Math.min(pages.length, 10); i++) {
        read.push(...pages[i]!);
        if (firstAppearances(read).length >= 200) break;
      }
      expect(models.map((m) => m.value)).toEqual(firstAppearances(read).slice(0, 200));
      expect(asked.length).toBe(Math.min(pages.length, 10));
      for (const url of asked) expect(url.pathname).toBe("/x/v1/models");
    }, PURE),
  SLOW,
);

test("a proxy that refuses the token or answers an error status lists nothing and says why", () =>
  hegel.testAsync(async (tc) => {
    const status = tc.draw(gs.integers({ minValue: 300, maxValue: 599 }));
    const token = tc.draw(gs.optional(secret));
    let error: Error | null = null;
    try {
      await fetchProxyModels("http://proxy.test/", token, answering(status, []));
    } catch (e) {
      error = e as Error;
    }
    expect(error).not.toBeNull();
    expect(error!.message).toContain(`HTTP ${status}`);
    if (token) expect(error!.message).not.toContain(token);
  }, PURE));

/** The first value of each model family, in order; a value with no family stands alone. */
const firstPerFamily = (values: string[]): string[] => {
  const seen = new Set<string>();
  return values.filter((value) => {
    const family = modelFamily(value);
    if (family === null) return true;
    if (seen.has(family)) return false;
    seen.add(family);
    return true;
  });
};

test("the account's model menu keeps one valid model per family, the first listed, and its efforts are Claude's levels in order", () =>
  hegel.test((tc) => {
    const rows = tc.draw(
      gs.arrays(
        gs.oneOf<unknown>(
          gs.record({
            value: gs.oneOf<unknown>(modelId, jsonValue),
            resolvedModel: gs.oneOf<unknown>(modelId, jsonValue),
            displayName: gs.oneOf<unknown>(gs.text({ maxSize: 12 }), jsonValue),
            supportsEffort: gs.oneOf<unknown>(gs.booleans(), jsonValue),
            supportedEffortLevels: gs.oneOf<unknown>(gs.arrays(gs.sampledFrom([...CLAUDE_EFFORTS, "huge", 3]), { maxSize: 7 }), jsonValue),
          }),
          jsonValue,
        ),
        { maxSize: 20 },
      ),
    );
    const models = accountModelsOf(rows);
    const values_ = rows.map((r) => (r && typeof r === "object" ? (r as { value?: unknown }).value : undefined));
    expect(models.map((m) => m.value)).toEqual(firstPerFamily(firstAppearances(values_)));
    for (const m of models) {
      const row = rows.find((r) => r && typeof r === "object" && normalizeDefaultModel((r as { value?: unknown }).value) === m.value) as Record<string, unknown>;
      if (row.supportsEffort === false) expect(m.efforts).toEqual([]);
      else if (Array.isArray(row.supportedEffortLevels)) expect(m.efforts).toEqual(CLAUDE_EFFORTS.filter((e) => (row.supportedEffortLevels as unknown[]).includes(e)));
      else expect(m.efforts).toBeUndefined();
      if (m.resolvedModel !== undefined) expect(normalizeDefaultModel(m.resolvedModel)).toBe(m.resolvedModel);
    }
  }, PURE));

// --- the models kept per sign-in ---------------------------------------------------

test(
  "the models are asked for once per sign-in however many ask at once, kept until it changes, and a failed ask is not kept",
  () =>
    hegel.testAsync(async (tc) => {
      forgetAccountModels();
      let asks = 0;
      let answers = 0;
      /** The answer kept, and the sign-in it is for, as the model sees it. */
      let kept: { key: string; n: number } | null = null;
      const answerOf = (n: number): AccountProbe => ({ account: null, models: [{ value: `m${n}`, displayName: "", description: "" }] });
      const served = (n: number) => ({ status: "fulfilled" as const, value: answerOf(n) });
      const steps = tc.draw(
        gs.arrays(gs.sampledFrom(["ask", "askTogether", "forget", "fail", "switchWhileAsking"] as const), { minSize: 1, maxSize: 15 }),
      );
      for (const step of steps) {
        if (step === "forget") {
          forgetAccountModels();
          kept = null;
          continue;
        }
        const key = tc.draw(gs.sampledFrom(["login", "proxy\nhttp://a/\nsk-a", "proxy\nhttp://b/\n"]));
        if (step === "switchWhileAsking") {
          // An answer still on its way when the sign-in changed: it is
          // not kept, and the new sign-in gets an answer of its own.
          tc.assume(kept?.key !== key);
          const other = tc.draw(gs.sampledFrom(["login", "proxy\nhttp://a/\nsk-a", "proxy\nhttp://b/\n"]));
          tc.assume(other !== key && kept?.key !== other);
          let land!: () => void;
          const slow = accountModels(async () => {
            asks++;
            const n = ++answers;
            await new Promise<void>((r) => (land = r));
            return answerOf(n);
          }, Date.now(), key);
          const fresh = accountModels(async () => {
            asks++;
            return answerOf(++answers);
          }, Date.now(), other);
          const freshN = answers;
          const first = await Promise.race([fresh, new Promise((r) => setTimeout(() => r("still waiting for the other sign-in's answer"), 200))]);
          land();
          await slow;
          expect(first).toEqual(answerOf(freshN));
          kept = { key: other, n: freshN };
          const asksBefore = asks;
          expect(await accountModels(async () => answerOf(-1), Date.now(), other)).toEqual(answerOf(freshN));
          expect(asks).toBe(asksBefore);
          continue;
        }
        const fail = step === "fail";
        const ask = async (): Promise<AccountProbe> => {
          asks++;
          await Promise.resolve();
          if (fail) throw new Error("Claude Code exited");
          return answerOf(++answers);
        };
        const callers = step === "askTogether" ? tc.draw(gs.integers({ minValue: 2, maxValue: 5 })) : 1;
        const asksBefore = asks;
        const results = await Promise.allSettled(Array.from({ length: callers }, () => accountModels(ask, Date.now(), key)));
        if (kept?.key === key) {
          expect(asks).toBe(asksBefore);
          for (const r of results) expect(r).toEqual(served(kept.n));
          continue;
        }
        expect(asks).toBe(asksBefore + 1);
        if (fail) {
          for (const r of results) expect(r.status).toBe("rejected");
        } else {
          kept = { key, n: answers };
          for (const r of results) expect(r).toEqual(served(kept.n));
        }
      }
      forgetAccountModels();
    }, PURE),
  SLOW,
);

// --- found by this suite, and fixed ----------------------------------------------

// specs/agents/claude.feature.md S1: the token is "never shown on the page,
// and never sent back to it". A token with a space, a line break or a
// letter outside ASCII in it — a pasted "Bearer sk-…", say — made fetch
// refuse the header and quote it, in Check proxy's `detail` and GET
// /api/claude/models' `error`, both shown on the page.
test(
  "a pasted token never comes back in Check proxy's words or the model list's error, whatever it holds",
  async () => {
    const server = Bun.serve({ port: 0, fetch: () => Response.json({ data: [], has_more: false }) });
    try {
      await hegel.testAsync(async (tc) => {
        // As POST /api/claude/token stores it: trimmed, at most 1024 long.
        const token = `sk-${tc.draw(gs.text({ minSize: 8, maxSize: 40 }))}`.trim();
        const url = `http://127.0.0.1:${server.port}/`;
        const check = await checkProxy(url, token);
        expect(check.detail).not.toContain(token);
        const listed = await fetchProxyModels(url, token).then(
          () => "",
          (e: Error) => e.message,
        );
        expect(listed).not.toContain(token);
      }, FILES);
    } finally {
      server.stop(true);
    }
  },
  SLOW,
);

test(
  "whatever a failed request says, Check proxy and the model list say it without the token",
  () =>
    hegel.testAsync(async (tc) => {
      const token = tc.draw(secret);
      const words = tc.draw(gs.arrays(gs.oneOf(gs.text({ maxSize: 10 }), gs.just(token)), { minSize: 1, maxSize: 4 })).join(" ");
      const failing = (async () => {
        throw new Error(words);
      }) as unknown as typeof fetch;
      expect((await checkProxy("http://proxy.test/", token, failing)).detail).not.toContain(token);
      const listed = await fetchProxyModels("http://proxy.test/", token, failing).then(
        () => "",
        (e: Error) => e.message,
      );
      expect(listed).not.toContain(token);
    }, PURE),
  SLOW,
);

// src/settings.ts: 0 is "no limit". A wait of half a second floored to 0,
// so asking for a very short wait switched the watchdog off.
test("a positive first-response wait never reads back as no limit", () =>
  hegel.test((tc) => {
    const seconds = tc.draw(gs.floats({ minValue: 0, excludeMin: true, allowInfinity: false, allowNan: false }));
    expect(normalizeAgentFirstResponseSeconds(seconds)).toBeGreaterThan(0);
  }, PURE));
