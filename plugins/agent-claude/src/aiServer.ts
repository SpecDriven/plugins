// Where Claude Code's API calls go (specs/agents/claude.feature.md "Claude
// Code's API is set in Settings → AI", specs/agents/ai-service.feature.md
// "An Anthropic server is handed to Claude Code where it is picked for it"):
// the plugin keeps no address and no key of its own. It declares one use of
// the app's AI service, "Claude Code", which only a server that speaks
// Anthropic's API answers and only when it is picked for it — never the
// default — and asks the service for that server's address and key each
// time a Claude starts. With nothing picked, Claude Code signs in on its own.
//
// Before 2.0.0 the plugin kept an API proxy of its own: a url in its
// settings and a token in its secret store. That proxy is handed to
// Settings → AI once ("A proxy kept before is handed to Settings → AI
// once"): a server there with the token as its key, picked for Claude Code.
// What was kept stays where it was for a release.

import { AgentError, AiError, type AiHandle, type AiService, type AiUseSpec, type PluginSettings, type SecretStore } from "@specdriven/host";
import type { ClaudeServer } from "./auth";
import { fetchProxyModels } from "./proxyModels";
import { normalizeDefaultModel, oldProxyOf } from "./settings";

/** Claude Code's use as Settings → AI lists it. */
export const CLAUDE_API_USE: AiUseSpec = {
  id: "agent-claude.api",
  label: "Claude Code",
  needs: ["anthropic"],
  unpicked: "Claude Code's own sign-in",
};

/** Set in the plugin's section once its proxy was handed over. */
export const HANDED_OVER_KEY = "proxyHandedOver";

/** The model a server handed over is kept with where the proxy lists none and no default names one. */
export const FALLBACK_MODEL = "claude-sonnet-4-5";

/**
 * The server Settings → AI picked for Claude Code, or null for Claude
 * Code's own sign-in. A pick that cannot answer — a server that speaks no
 * Anthropic API, an agent — is refused with the service's reason, so no
 * Claude starts on a sign-in the user did not choose.
 */
export async function claudeServer(use: Pick<AiHandle, "access" | "status">): Promise<ClaudeServer | null> {
  const access = await use.access();
  if (access) return { label: access.label, url: access.baseUrl, token: access.key ?? null };
  const status = await use.status();
  if (status.ready || status.unset) return null;
  throw new AgentError(409, status.reason ?? "The server picked for Claude Code in Settings → AI cannot be used");
}

/**
 * Hand the proxy kept before 2.0.0 to Settings → AI, once: a server with
 * the token as its key, on the default model where it names a model id,
 * else the first model the proxy lists, else FALLBACK_MODEL — picked for
 * Claude Code unless something already is. Answers the connection it became,
 * or null. Where the service keeps nothing (403: the demo, the hosted app)
 * nothing is noted, so a later start tries again.
 */
export async function handOverProxy(
  settings: Pick<PluginSettings, "read" | "write">,
  secrets: Pick<SecretStore, "load">,
  ai: Pick<AiService, "endpoints" | "configure" | "describe">,
  models: (url: string, token: string | null) => Promise<{ value: string }[]> = fetchProxyModels,
): Promise<string | null> {
  const section = await settings.read();
  if (section[HANDED_OVER_KEY] === true) return null;
  const url = oldProxyOf(section);
  let connection: string | null = null;
  if (url) {
    const token = (await secrets.load().catch(() => null))?.token ?? null;
    const set = normalizeDefaultModel(section.defaultModel);
    const listed = set?.startsWith("claude-") ? [] : await models(url, token).catch(() => []);
    const model = (set?.startsWith("claude-") ? set : listed[0]?.value) ?? FALLBACK_MODEL;
    try {
      connection = await ai.endpoints.save({ kind: "anthropic", baseUrl: url, model, ...(token ? { key: token } : {}) });
    } catch (e) {
      if (e instanceof AiError && e.status === 403) return null;
      if (!(e instanceof AiError)) throw e;
    }
    if (connection) {
      const now = (await ai.describe()).uses.find((u) => u.id === CLAUDE_API_USE.id);
      if (!now?.override) await ai.configure({ uses: { [CLAUDE_API_USE.id]: { connection } } });
    }
  }
  await settings.write({ [HANDED_OVER_KEY]: true });
  return connection;
}
