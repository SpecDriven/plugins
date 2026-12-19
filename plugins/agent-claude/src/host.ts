// The Claude agent plugin's host half (specs/agents/claude.feature.md,
// specs/agents/agent-plugins.feature.md in the specs repo): the provider on
// the app's agent registry (src/provider.ts), the use "Claude Code" on the
// app's AI service — the Anthropic API server Settings → AI picks for it is
// where every Claude sends its calls, with its key (src/aiServer.ts) — and
// the routes behind Settings → Claude: what Claude Code signs in with now,
// and the model and effort a new Claude starts on, from the models the
// sign-in offers (src/accountModels.ts, src/proxyModels.ts). The plugin
// keeps no address and no key; a key never reaches the page. A local Claude
// only, so every route refuses in the hosted app and the demo.

import { homedir } from "node:os";
import { AgentError, HOSTED_REFUSAL, getLogger, isDemoMode, isHostedMode, json } from "@specdriven/host";
import type { Context, Handler, HostConfig, Plugin } from "@specdriven/host";
import { CLAUDE_API_USE, claudeServer, handOverProxy } from "./aiServer";
import { detectClaudeProxy, loginStatus, type ClaudeServer } from "./auth";
import { NO_ACCOUNT, accountModels, fetchAccountModels, forgetAccountModels } from "./accountModels";
import type { AccountModel, AccountProbe } from "./accountModels";
import { fetchProxyModels } from "./proxyModels";
import { canFetchBinary } from "./binary";
import { claudeExecutable, onClaudeFetched } from "./cli";
import { claudeCodeVersion, forgetClaudeVersion } from "./claudeVersion";
import { listedClaudeModels, withReportedModels } from "./models";
import { createMcpAdmin, withMcpAdmin } from "./mcpAdmin";
import { createClaudeProvider, describeSignIn } from "./provider";
import { withReconnect } from "./reconnect";
import { ADOPTED_KEY, CLAUDE_LEGACY_KEYS, claudeSettingsOf, claudeSettingsPatch } from "./settings";

export const DEMO_REFUSAL = "Claude is not set up in demo mode";

/** How long `claude auth status` stands for the pane header's chip. */
const SIGN_IN_TTL_MS = 30_000;

/** The secret store the proxy token lived in before 2.0.0 (HostConfig.secrets); read once, to hand it to Settings → AI. */
export const TOKEN_STORE = "token";

/** Refused where there is no local Claude; otherwise the handler. */
const guarded =
  (handler: Handler): Handler =>
  (req, params) => {
    if (isHostedMode()) return json({ error: HOSTED_REFUSAL }, 403);
    if (isDemoMode()) return json({ error: DEMO_REFUSAL }, 403);
    return handler(req, params);
  };

/** A settings file's path with the home folder as ~, for the page. */
function tilde(path: string | null): string | null {
  const home = homedir();
  return path && path.startsWith(home) ? `~${path.slice(home.length)}` : path;
}

const log = getLogger("agent-claude");

const plugin: Plugin<Context, HostConfig> = {
  name: "agent-claude",
  // `ai` is what the manifest's `requires` names: where Claude Code's API calls go.
  inject: ["routes", "agents", "data", "ai"],
  async apply(ctx, config) {
    const agents = ctx.need("agents");
    const routes = ctx.need("routes");
    const data = ctx.need("data");
    const ai = ctx.need("ai");
    const settings = async () => claudeSettingsOf(await config.settings.read());

    // "Claude Code" in Settings → AI, while the plugin is on.
    const api = ai.use(CLAUDE_API_USE);
    ctx.effect(() => () => api.dispose());
    /** The server Settings → AI picked for Claude Code, or null for its own
        sign-in; none where the service is off (the demo, the hosted app). */
    const server = async (): Promise<ClaudeServer | null> =>
      isHostedMode() || isDemoMode() ? null : claudeServer(api);

    // The pane's "MCP servers…" dialog, before a session (src/mcpAdmin.ts):
    // the Claude Code kept for it goes with the plugin.
    const mcpAdmin = createMcpAdmin({ server });
    ctx.effect(() => () => mcpAdmin.forget());

    ctx.effect(() =>
      agents.register(
        withMcpAdmin(withReconnect(withReportedModels(createClaudeProvider({
          settings,
          server,
          listedModels: async () => listedClaudeModels(await data.dir().catch(() => null)),
          accountModels: () => offeredModels(),
          // The pane header's API / ACNT chip before a session says.
          signIn: () => currentSignIn(),
          // The pane's model and effort picks become Settings → Claude's defaults.
          saveSettings: async (patch) => {
            const parsed = claudeSettingsPatch(patch);
            if ("error" in parsed) throw new AgentError(400, parsed.error);
            await config.settings.write(parsed.patch);
          },
        }),
        // The app checks the data repo's list for Claude against these.
        () => offeredModels()),
        // A folder switch, or the pane's Retry: check the server again. Its
        // models may have changed meanwhile; the next menu asks it again.
        { server, answered: () => forgetAccountModels() }),
        mcpAdmin),
      ),
    );

    // A new sign-in — Claude Code fetched, another server picked in
    // Settings → AI — makes what the app holds of the old one stale: the
    // pane's "not set up", a live session's account. The app re-reads the
    // one and refreshes the other (AgentSession.refresh); an app from before
    // `changed` restarts instead. The models offered go with the old one.
    let signInLogin: Awaited<ReturnType<typeof loginStatus>> | null = null;
    let signInAt = -Infinity;
    let lastServer: string | null | undefined;
    const signInChanged = () => {
      forgetAccountModels();
      forgetClaudeVersion();
      // A Claude Code kept for the MCP dialog runs under the old sign-in.
      mcpAdmin.forget();
      signInAt = -Infinity;
      (agents as { changed?(id: string): void }).changed?.("claude");
    };
    ctx.effect(() => onClaudeFetched(signInChanged));
    /** The server now, noticing a change made in Settings → AI since the last look. */
    const serverNow = async (): Promise<ClaudeServer | null> => {
      const now = await server();
      const key = now ? `${now.url}\n${now.token ?? ""}` : null;
      if (lastServer !== undefined && key !== lastServer) signInChanged();
      lastServer = key;
      return now;
    };

    // Activated: is the local Claude Code as new as the one the bundled SDK
    // drives (src/claudeVersion.ts)? Settings → Claude says so too; this is
    // for the log. Not awaited — activation never waits on a subprocess.
    if (!isHostedMode() && !isDemoMode()) {
      void claudeCodeVersion().then((v) => {
        const attrs = { version: v.version ?? "none", sdkVersion: v.sdkVersion, status: v.status, source: v.source ?? "none" };
        if (v.status === "older") log.warn("Claude Code is older than the Agent SDK expects", attrs);
        else log.info("Claude Code version", attrs);
      });
    }

    // The values that lived at the top of settings.json while Claude was
    // built in come into the plugin's section once.
    try {
      await config.settings.adopt(CLAUDE_LEGACY_KEYS);
      if ((await config.settings.read())[ADOPTED_KEY] !== true) await config.settings.write({ [ADOPTED_KEY]: true });
    } catch (e) {
      console.error(`[agent-claude] adopting settings: ${(e as Error).message}`);
    }

    // "A proxy kept before is handed to Settings → AI once": before the
    // plugin counts as started, so the first Claude goes through it. A
    // handover that fails is tried again at the next start.
    if (!isHostedMode() && !isDemoMode()) {
      await handOverProxy(config.settings, config.secrets(TOKEN_STORE), ai).then(
        (connection) => connection && log.info("the proxy kept before was handed to Settings → AI", { connection }),
        (e) => log.warn("the proxy kept before was not handed to Settings → AI", { error: (e as Error).message }),
      );
    }

    /** Where Claude Code's project settings would be read from: the open
        data folder, else the process's folder. */
    const claudeCwd = async (): Promise<string> => {
      try {
        return (await data.dir()) ?? process.cwd();
      } catch {
        return process.cwd();
      }
    };

    /** The Claude account Claude Code is signed in to on its own, as a
        Claude Code started under it reports it, with the models it offers;
        none with a server picked, or no one signed in. */
    const signedInAccount = async (): Promise<AccountProbe> => {
      if (await serverNow()) return NO_ACCOUNT;
      const cwd = await claudeCwd();
      return accountModels(async () => ((await loginStatus()).loggedIn ? fetchAccountModels(null, cwd) : NO_ACCOUNT), Date.now(), "login");
    };

    /** The models the sign-in offers, for every model menu: the server's
        GET /v1/models answer — the one Settings → AI picked, or the one
        Claude Code's own settings name — else the account's; kept a while,
        forgotten with the sign-in. */
    const offeredModels = async (): Promise<AccountModel[]> => {
      const picked = await serverNow();
      const own = picked ? null : await detectClaudeProxy(await claudeCwd());
      const url = picked?.url ?? own?.url ?? null;
      if (!url) return (await signedInAccount()).models;
      const token = picked ? picked.token : (own?.token ?? null);
      // Kept for this server and token only: an answer asked for under
      // another — one switched away from while it was being asked for — is
      // never offered.
      const key = `proxy\n${url}\n${token ?? ""}`;
      return (await accountModels(async () => ({ account: null, models: await fetchProxyModels(url, token) }), Date.now(), key)).models;
    };

    /** describeSignIn for how a new Claude would sign in: the server
        Settings → AI picked, Claude Code's own settings' address, or the
        account `claude auth status` reports — kept a while, since every
        model menu that mounts asks, and dropped with the sign-in. */
    const currentSignIn = async () => {
      const picked = await serverNow();
      if (picked) return describeSignIn({ server: picked, ownBaseUrl: null, login: null });
      const own = await detectClaudeProxy(await claudeCwd());
      if (own.url) return describeSignIn({ server: null, ownBaseUrl: own.url, login: null });
      if (!signInLogin || Date.now() - signInAt > SIGN_IN_TTL_MS) {
        signInLogin = await loginStatus();
        signInAt = Date.now();
      }
      return describeSignIn({ server: null, ownBaseUrl: null, login: signInLogin });
    };

    // What Settings → Claude shows: who Claude Code signs in as — the
    // server Settings → AI picked (its name and address, never its key), or
    // its own sign-in — whether there is a Claude Code, and the defaults.
    const getAuth: Handler = async () => {
      const own = await settings();
      let picked: ClaudeServer | null = null;
      let problem: string | null = null;
      try {
        picked = await serverNow();
      } catch (e) {
        problem = (e as Error).message;
      }
      const ownProxy = picked ? null : await detectClaudeProxy(await claudeCwd());
      const [login, claudeCode] = await Promise.all([picked ? Promise.resolve(null) : loginStatus(), claudeCodeVersion()]);
      return json({
        server: picked ? { label: picked.label, url: picked.url } : null,
        problem,
        own: ownProxy ? { url: ownProxy.url, urlSource: tilde(ownProxy.urlSource), login } : null,
        cliAvailable: claudeExecutable() !== null,
        /** No Claude Code yet, but the first Claude started fetches this platform's. */
        canFetchClaude: canFetchBinary(),
        /** The local Claude Code's version against the one the SDK is built for. */
        claudeCode,
        /** The model a new Claude starts on; null is Claude Code's own default. */
        defaultModel: own.defaultModel,
        /** The effort a new Claude starts at; null is Claude Code's own. */
        defaultEffort: own.defaultEffort,
      });
    };

    // The models the sign-in offers, for Settings → Claude's "Default
    // model": the server's, or the Claude account's; none with no one
    // signed in, or a server that lists none.
    const getModels: Handler = async () => {
      try {
        return json({ models: await offeredModels() });
      } catch (e) {
        return json({ models: [], error: (e as Error).message }, 502);
      }
    };

    const getSettings: Handler = async () => json(await settings());

    const putSettings: Handler = async (req) => {
      const parsed = claudeSettingsPatch(await req.json().catch(() => null));
      if ("error" in parsed) return json({ error: parsed.error }, 400);
      await config.settings.write(parsed.patch);
      return json(await settings());
    };

    const add = (method: string, pattern: string, handler: Handler) =>
      ctx.effect(() => routes.add(method, pattern, guarded(handler)));
    add("GET", "/api/claude/auth", getAuth);
    add("GET", "/api/claude/models", getModels);
    add("GET", "/api/claude/settings", getSettings);
    add("PUT", "/api/claude/settings", putSettings);
  },
};

export default plugin;
