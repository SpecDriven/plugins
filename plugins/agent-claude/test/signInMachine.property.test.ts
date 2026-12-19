// A stateful property test (Hegel) of Claude's sign-in as the app runs it
// (specs/agents/claude.feature.md "Claude Code's API is set in Settings →
// AI", "Choose the model Claude starts on"; specs/agents/ai-service.feature.md
// "An Anthropic server is handed to Claude Code where it is picked for it",
// in the specs repo): the plugin mounted in the app, driven by random
// sequences of steps — servers added in Settings → AI and picked for Claude
// Code or as the default, a server that speaks no Anthropic API picked, the
// pick taken away or its server removed, a sign-in or sign-out with `claude`
// in a terminal, Claude Code's own settings changing underneath, the
// plugin's defaults changed, and the plugin reloaded, switched off and on —
// with what Settings → Claude shows, the models every menu offers, the launch
// every Claude gets and the app's "sign-in changed" notices checked against
// a model of what the steps did.
//
// SPECDRIVEN_PROPERTY_CASES runs more sequences (default 20).

import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as hegel from "@hegeldev/hegel";
import * as gs from "@hegeldev/hegel/generators";
import { handleApi } from "@specdriven/app/src/server/api";
import { ai } from "@specdriven/app/src/plugins/host/ai";
import { agents } from "@specdriven/app/src/plugins/host/agents";
import { setSecretBackend } from "@specdriven/app/src/server/secrets";
import { writeState } from "@specdriven/app/src/server/state";
import { linkExecutable } from "@specdriven/app/tests/helpers/fakeBin";
import { CLAUDE_API_USE } from "../src/aiServer";
import { forgetAccountModels } from "../src/accountModels";
import { setClaudeAvailability } from "../src/cli";
import { setQueryFactory, type QueryLike } from "../src/provider";
import { DEFAULT_AGENT_FIRST_RESPONSE_SECONDS } from "../src/settings";
import { mountPlugin, quietProfile } from "./app";

const CASES = Number(process.env.SPECDRIVEN_PROPERTY_CASES) || 20;
const STEPS = 25;

// A stand-in `claude`: `auth status` names whoever the mark file holds.
const FAKE_CLAUDE = `#!/bin/sh
case "$1 $2" in
  "auth status")
    if [ -f "$SPECDRIVEN_TEST_LOGIN_MARK" ]; then
      printf '{"loggedIn":true,"authMethod":"claude.ai","email":"%s"}\\n' "$(/bin/cat "$SPECDRIVEN_TEST_LOGIN_MARK")"
    else
      echo '{"loggedIn":false,"authMethod":"none"}'
    fi
    exit 0 ;;
esac
exit 1
`;

const EMAILS = ["ada@example.com", "bo@example.com"] as const;
/** The model a stand-in account offers: one named for whoever is signed in. */
const accountModel = (email: string) => {
  const name = email.split("@")[0]!;
  return { value: `model-${name}`, displayName: name, description: "" };
};

// Stand-in proxies: one that wants the token "sk-proxy-a", one open to
// all, one that is not there.
const TOKENS = ["sk-proxy-a", "sk-proxy-b"] as const;
const FILE_TOKENS = ["sk-proxy-a", "sk-file-c"] as const;
let proxyA: ReturnType<typeof Bun.serve>;
let proxyB: ReturnType<typeof Bun.serve>;
let urlA: string;
let urlB: string;
let urlDead: string;

beforeAll(async () => {
  proxyA = Bun.serve({
    port: 0,
    fetch: (req) =>
      req.headers.get("authorization") === "Bearer sk-proxy-a"
        ? Response.json({ data: [{ id: "a-model", display_name: "A model" }], has_more: false })
        : new Response("{}", { status: 401 }),
  });
  proxyB = Bun.serve({ port: 0, fetch: () => Response.json({ data: [{ id: "b-model", display_name: "B model" }], has_more: false }) });
  // A port that was open and is closed again: nothing answers there.
  const gone = Bun.serve({ port: 0, fetch: () => new Response("") });
  urlDead = `http://127.0.0.1:${gone.port}/`;
  gone.stop(true);
  urlA = `http://127.0.0.1:${proxyA.port}/`;
  urlB = `http://127.0.0.1:${proxyB.port}/anthropic`;
});

afterAll(() => {
  proxyA.stop(true);
  proxyB.stop(true);
});

const call = async (method: string, path: string, body?: unknown) => {
  const res = await handleApi(
    new Request(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  if (!res) return null;
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
};

/** The route's answer; the plugin must be there to give one. */
const answered = async (method: string, path: string, body?: unknown) => {
  const res = await call(method, path, body);
  if (!res) throw new Error(`${method} ${path}: no route — the plugin is not mounted`);
  return res;
};

const NOTICES = typeof (agents as { changed?: unknown }).changed === "function";

/** The model every server is kept with in these steps. */
const MODEL = "claude-sonnet-4-5";

/** An address as Settings → AI keeps it: without a trailing slash. */
const kept = (url: string) => url.replace(/\/+$/, "");

/** What the steps did, as the model keeps it. */
interface Model {
  mounted: boolean;
  /** The Anthropic servers kept in Settings → AI, by address, with their key. */
  servers: Map<string, string | null>;
  /** What is picked for Claude Code: an Anthropic server's address, one that speaks no Anthropic API, or nothing. */
  pick: { kind: "anthropic"; url: string } | { kind: "openai" } | null;
  firstResponseSeconds: number;
  defaultModel: string | null;
  /** What Claude Code's own ~/.claude/settings.json says of a proxy. */
  fileUrl: string | null;
  fileToken: string | null;
  /** Who the CLI is signed in as. */
  signedIn: string | null;
  /** The server the plugin last saw picked (`url\nkey`, or null for none);
      undefined until it first looks, after every mount. */
  seen: string | null | undefined;
  /** "Sign-in changed" notices the app should have had. */
  notices: number;
  /** Someone signed in or out with `claude` in a terminal, and no notice
      has had the models asked for again since: the menus may still offer
      the models asked for before, for the ten minutes they are kept
      (src/accountModels.ts). */
  menusMayLag: boolean;
}

interface Run {
  model: Model;
  root: string;
  home: string;
  config: string;
  data: string;
  mark: string;
  unmount: (() => Promise<void>) | null;
  notices: number;
  /** The launches the stand-in Claude Code was started with for a one-shot turn. */
  launches: { extraArgs: Record<string, string | null> | undefined }[];
  /** Anything the stand-in Claude Code saw that it should not have. */
  wrongLaunches: string[];
}

/** The server picked for Claude Code as the plugin sees it: `url\nkey`, null for none, "refused" for one it cannot use. */
function pickedKey(m: Model): string | null | "refused" {
  if (!m.pick) return null;
  if (m.pick.kind === "openai") return "refused";
  return `${kept(m.pick.url)}\n${m.servers.get(m.pick.url) ?? ""}`;
}

/** The plugin looked at the pick: a change since it last did is one notice, and the menus are asked afresh. */
function looked(m: Model): void {
  const now = pickedKey(m);
  if (now === "refused") return;
  if (m.seen !== undefined && now !== m.seen) {
    m.notices++;
    m.menusMayLag = false;
  }
  m.seen = now;
}

/** The models every menu offers, as GET /api/claude/models answers. */
function expectedModels(m: Model): { status: number; models: unknown[] } {
  if (m.pick?.kind === "openai") return { status: 502, models: [] };
  const url = m.pick ? m.pick.url : m.fileUrl;
  if (!url) return { status: 200, models: m.signedIn ? [accountModel(m.signedIn)] : [] };
  const token = m.pick ? (m.servers.get(m.pick.url) ?? null) : m.fileToken;
  if (url === urlB) return { status: 200, models: [{ value: "b-model", displayName: "B model", description: "B model" }] };
  if (url === urlA && token === "sk-proxy-a") return { status: 200, models: [{ value: "a-model", displayName: "A model", description: "A model" }] };
  return { status: 502, models: [] };
}

async function writeClaudeCodeSettings(run: Run): Promise<void> {
  const env: Record<string, string> = {};
  if (run.model.fileUrl) env.ANTHROPIC_BASE_URL = run.model.fileUrl;
  if (run.model.fileToken) env.ANTHROPIC_AUTH_TOKEN = run.model.fileToken;
  await writeFile(join(run.config, "settings.json"), JSON.stringify({ env }));
}

const proxyUrl = () => gs.sampledFrom([urlA, urlB, urlDead]);

/** Keep an Anthropic server at `url` in Settings → AI, its key typed or left as it was; its connection. */
async function keepServer(m: Model, url: string, key: string | null): Promise<string> {
  const connection = await ai.endpoints.save({ kind: "anthropic", baseUrl: url, model: MODEL, ...(key ? { key } : {}) });
  // A key left empty keeps the one there.
  m.servers.set(url, key ?? m.servers.get(url) ?? null);
  return connection;
}

/** A one-shot turn through the registered provider, as the estimate asks: the launch it got, or why it was refused. */
async function oneShot(run: Run): Promise<{ extraArgs: Record<string, string | null> | undefined } | { refused: string }> {
  const provider = agents.get("claude") as { oneShot?: (req: Record<string, unknown>) => Promise<unknown> } | undefined;
  const before = run.launches.length;
  try {
    await provider!.oneShot!({ cwd: run.data, systemPrompt: "s", prompt: "p", timeoutMs: 5000 });
  } catch (e) {
    return { refused: (e as Error).message };
  }
  return run.launches[before]!;
}

const machine: hegel.stateful.StateMachine<Run> = {
  rules: {
    async pickAnAnthropicServer(tc, run) {
      const url = tc.draw(proxyUrl());
      const key = tc.draw(gs.optional(gs.sampledFrom(TOKENS)));
      const connection = await keepServer(run.model, url, key);
      await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection } } });
      run.model.pick = { kind: "anthropic", url };
    },

    // A key typed again for a server kept already: the same server, a new key.
    async retypeTheKey(tc, run) {
      tc.assume(run.model.servers.size > 0);
      const url = tc.draw(gs.sampledFrom([...run.model.servers.keys()]));
      await keepServer(run.model, url, tc.draw(gs.optional(gs.sampledFrom(TOKENS))));
    },

    async pickAServerThatSpeaksNoAnthropicApi(_tc, run) {
      const connection = await ai.endpoints.save({ kind: "openai", baseUrl: urlB, model: "qwen3" });
      await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection } } });
      run.model.pick = { kind: "openai" };
    },

    // The default answers every other use, never Claude Code's.
    async pickTheDefault(tc, run) {
      const url = tc.draw(proxyUrl());
      const connection = await keepServer(run.model, url, tc.draw(gs.optional(gs.sampledFrom(TOKENS))));
      await ai.configure({ default: tc.draw(gs.booleans()) ? { connection } : null });
    },

    async takeThePickAway(_tc, run) {
      await ai.configure({ uses: { [CLAUDE_API_USE.id]: null } });
      run.model.pick = null;
    },

    // Removing the server picked takes the pick with it.
    async removeThePickedServer(tc, run) {
      const pick = run.model.pick;
      tc.assume(pick?.kind === "anthropic");
      const connection = (await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id)?.override?.connection;
      tc.assume(connection !== undefined);
      await ai.endpoints.remove(connection!);
      run.model.servers.delete((pick as { url: string }).url);
      run.model.pick = null;
    },

    // Signed in or out with `claude` in a terminal: the app is not told.
    async signInOutsideTheApp(tc, run) {
      const email = tc.draw(gs.optional(gs.sampledFrom(EMAILS)));
      if (email) await writeFile(run.mark, email);
      else await rm(run.mark, { force: true });
      run.model.signedIn = email;
      run.model.menusMayLag = true;
    },

    // Claude Code's own settings change underneath: the app is not told.
    async editClaudeCodeSettings(tc, run) {
      run.model.fileUrl = tc.draw(gs.optional(proxyUrl()));
      run.model.fileToken = tc.draw(gs.optional(gs.sampledFrom(FILE_TOKENS)));
      await writeClaudeCodeSettings(run);
    },

    async changeTheDefaultModel(tc, run) {
      tc.assume(run.model.mounted);
      const model = tc.draw(gs.optional(gs.sampledFrom(["opus", "claude-sonnet-4-6"])));
      expect((await answered("PUT", "/api/claude/settings", { defaultModel: model })).status).toBe(200);
      run.model.defaultModel = model;
    },

    async refusedSettings(tc, run) {
      tc.assume(run.model.mounted);
      const body = tc.draw(
        gs.sampledFrom([
          { claudeAuth: "proxy" },
          { claudeProxyUrl: "http://proxy.test/" },
          { firstResponseSeconds: 30 },
          { defaultModel: "two words" },
          { defaultEffort: "huge" },
          {},
        ]),
      );
      expect((await answered("PUT", "/api/claude/settings", body)).status).toBe(400);
    },

    async reloadPlugin(tc, run) {
      tc.assume(run.model.mounted);
      await run.unmount!();
      run.unmount = await mountPlugin();
      run.model.seen = undefined;
    },

    async switchPluginOff(tc, run) {
      tc.assume(run.model.mounted);
      await run.unmount!();
      run.unmount = null;
      run.model.mounted = false;
    },

    async switchPluginOn(tc, run) {
      tc.assume(!run.model.mounted);
      run.unmount = await mountPlugin();
      run.model.mounted = true;
      run.model.seen = undefined;
    },
  },

  invariants: {
    settingsShowWhatTheStepsChose: {
      alwaysCheck: true,
      async check(_tc, run) {
        const m = run.model;
        const auth = await call("GET", "/api/claude/auth");
        const use = (await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id);
        if (!m.mounted) {
          // Switched off: its routes, its provider and its use are gone.
          expect(auth).toBeNull();
          expect(agents.get("claude")).toBeUndefined();
          expect(use).toBeUndefined();
          return;
        }
        looked(m);
        expect(use).toMatchObject({ label: "Claude Code", unpicked: "Claude Code's own sign-in" });
        expect(agents.list().filter((p) => p.id === "claude")).toHaveLength(1);
        expect(auth!.status).toBe(200);
        const login = m.signedIn ? { loggedIn: true, method: "claude.ai", email: m.signedIn } : { loggedIn: false, method: "none", email: null };
        if (m.pick?.kind === "anthropic") {
          expect(auth!.body).toMatchObject({ server: { label: expect.stringContaining(MODEL), url: kept(m.pick.url) }, problem: null, own: null });
        } else {
          expect(auth!.body).toMatchObject({
            server: null,
            problem: m.pick ? expect.stringContaining("is no Anthropic API server") : null,
            own: { url: m.fileUrl, login },
          });
        }
        expect(auth!.body).toMatchObject({ cliAvailable: true, defaultModel: m.defaultModel });
        // The page learns where the calls go, never a key.
        const page = JSON.stringify(auth!.body);
        for (const token of [...TOKENS, ...FILE_TOKENS]) expect(page).not.toContain(token);
        expect((await answered("GET", "/api/claude/settings")).body).toEqual({
          firstResponseSeconds: m.firstResponseSeconds,
          defaultModel: m.defaultModel,
          defaultEffort: null,
        });
      },
    },

    // What Settings → AI picks for Claude Code is what every Claude the app
    // starts is launched with — the pane, the estimate, self-fix; nothing
    // picked is Claude Code's own sign-in, with nothing set aside.
    everyClaudeIsLaunchedAsPicked: {
      alwaysCheck: true,
      async check(_tc, run) {
        const m = run.model;
        if (!m.mounted) return;
        const launch = await oneShot(run);
        if (m.pick?.kind === "openai") {
          expect(launch).toEqual({ refused: expect.stringContaining("is no Anthropic API server") });
          return;
        }
        if (!m.pick) {
          expect(launch).toEqual({ extraArgs: undefined });
          return;
        }
        const url = kept(m.pick.url);
        const token = m.servers.get(m.pick.url) ?? null;
        expect("extraArgs" in launch && launch.extraArgs?.settings ? JSON.parse(launch.extraArgs.settings) : null).toEqual({
          env: { ANTHROPIC_BASE_URL: url, ...(token ? { ANTHROPIC_AUTH_TOKEN: token, ANTHROPIC_API_KEY: "" } : {}) },
        });
      },
    },

    // Every model menu — Settings → Claude's Default model, the pane's —
    // offers what the sign-in in effect offers, never an earlier one's.
    theMenusOfferTheSignInsModels: {
      alwaysCheck: true,
      async check(tc, run) {
        if (!run.model.mounted || run.model.menusMayLag) return;
        const res = await answered("GET", "/api/claude/models");
        const expected = expectedModels(run.model);
        tc.note(`models: expected ${JSON.stringify(expected)}, got ${res.status} ${JSON.stringify(res.body)}`);
        expect(res.status).toBe(expected.status);
        expect(res.body.models).toEqual(expected.models);
      },
    },

    // Every change of the server picked tells the app once, when the plugin
    // next looks, so the pane and its live sessions pick it up; nothing
    // else does.
    theAppIsToldOfEverySignInChange: {
      alwaysCheck: true,
      check(_tc, run) {
        if (NOTICES) expect(run.notices).toBe(run.model.notices);
        expect(run.wrongLaunches).toEqual([]);
      },
    },
  },
};

/** A fresh app with the plugin mounted, the stand-in `claude` first on
    PATH, and nobody signed in. */
async function setUp(): Promise<Run & { restore: () => Promise<void> }> {
  const root = await mkdtemp(join(tmpdir(), "specdriven-claude-machine-"));
  const home = await mkdtemp(join(tmpdir(), "specdriven-claude-machine-home-"));
  const run: Run = {
    model: {
      mounted: true,
      servers: new Map(),
      pick: null,
      firstResponseSeconds: DEFAULT_AGENT_FIRST_RESPONSE_SECONDS,
      defaultModel: null,
      fileUrl: null,
      fileToken: null,
      signedIn: null,
      seen: undefined,
      notices: 0,
      menusMayLag: false,
    },
    root,
    home,
    config: join(home, "claude"),
    data: join(root, "data"),
    mark: join(home, "logged-in"),
    unmount: null,
    notices: 0,
    launches: [],
    wrongLaunches: [],
  };
  const saved = { ...process.env };
  for (const name of ["DEMO_MODE", "SPECDRIVEN_HOSTED", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN"]) {
    delete process.env[name];
  }
  const bin = join(home, "bin");
  await mkdir(bin, { recursive: true });
  await mkdir(run.config, { recursive: true });
  await mkdir(run.data, { recursive: true });
  linkExecutable(bin, "claude", FAKE_CLAUDE);
  Object.assign(process.env, {
    SPECDRIVEN_ROOT: root,
    SPECDRIVEN_HOME: home,
    CLAUDE_CONFIG_DIR: run.config,
    SPECDRIVEN_TEST_LOGIN_MARK: run.mark,
    PATH: `${bin}:${saved.PATH ?? ""}`,
  });
  setSecretBackend("agent-claude.token", null);
  setSecretBackend("ai.keys", null);
  setClaudeAvailability(null);
  forgetAccountModels();
  setQueryFactory(({ options }) => {
    // A one-shot turn: kept, and answered at once.
    if (options.maxTurns === 1) {
      run.launches.push({ extraArgs: options.extraArgs });
      return (async function* () {
        yield { type: "result", subtype: "success", result: "ok", is_error: false };
      })() as unknown as QueryLike;
    }
    // The Claude Code asked for the account's models: Claude Code's own
    // sign-in, nothing set aside or added; it names whoever the CLI says.
    if (options.extraArgs !== undefined) run.wrongLaunches.push(`account models asked with ${JSON.stringify(options.extraArgs)}`);
    return {
      accountInfo: async () => {
        const email = await readFile(run.mark, "utf8").catch(() => null);
        return email ? { email, subscriptionType: "max" } : { apiKeySource: "none", tokenSource: "none" };
      },
      supportedModels: async () => {
        const email = await readFile(run.mark, "utf8").catch(() => null);
        return email ? [accountModel(email)] : [];
      },
    } as unknown as QueryLike;
  });
  const unsubscribe = agents.subscribe((c) => {
    if (String(c.type) === "changed" && c.id === "claude") run.notices++;
  });
  await writeState({ dataRepo: run.data, ...quietProfile(run.data) }, root);
  run.unmount = await mountPlugin();
  const restore = async () => {
    unsubscribe();
    if (run.unmount) await run.unmount();
    setQueryFactory(null);
    setClaudeAvailability(null);
    forgetAccountModels();
    for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
    Object.assign(process.env, saved);
    await rm(root, { recursive: true, force: true });
    await rm(home, { recursive: true, force: true });
  };
  return Object.assign(run, { restore });
}

test(
  "Settings → Claude, the model menus and every launch follow any sequence of picks in Settings → AI, sign-ins and plugin reloads",
  () =>
    hegel.testAsync(
      async (tc) => {
        const run = await setUp();
        try {
          await hegel.stateful.runAsync(tc, machine, run, { stepCount: STEPS });
        } finally {
          await run.restore();
        }
      },
      { testCases: CASES },
    ),
  600_000,
);
