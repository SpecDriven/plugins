// The model the Jira pane's chat asks
// (specs/jira-integration/jira-pane.feature.md "The chat asks the app's AI
// service"): the plugin keeps no model of its own. It declares one use of
// the app's AI service — the chat, which needs a model that takes tools —
// and asks that; which connection answers is picked in Settings → AI, or in
// the chat field, and kept by the service.
//
// Before 3.0.0 the plugin kept its own models: which servers and which of
// their models in its settings, a key in a secret store of its own. Those
// are handed to the service once ("Models saved before are handed to the
// AI service once"): each becomes a server in Settings → AI with its key,
// and the one picked last answers the chat. What was saved stays where it
// was for a release, for a plugin put back to an older version.

import { AiError, type AiService, type AiUseSpec, type PluginSettings, type SecretStore } from "@specdriven/host";
import { CHAT_USE } from "../pane/protocol";

/** The chat as Settings → AI lists it: a model that answers it must take tools. */
export const CHAT_USE_SPEC: AiUseSpec = { id: CHAT_USE, label: "Jira chat", needs: ["tools"] };

/** Where the plugin kept its models, and the one picked last, before the AI service. */
export const OLD_MODELS_KEY = "assistantModels";
export const OLD_PICKED_KEY = "assistantModel";
/** Set once they were handed over. */
export const HANDED_OVER_KEY = "assistantModelsHandedOver";

interface Old {
  id: string;
  kind: "openai" | "anthropic";
  baseUrl: string;
  model: string;
}

function oldModels(section: Record<string, unknown>): Old[] {
  const stored = section[OLD_MODELS_KEY];
  if (!Array.isArray(stored)) return [];
  const out: Old[] = [];
  for (const entry of stored as unknown[]) {
    if (!entry || typeof entry !== "object") continue;
    const { id, kind, baseUrl, model } = entry as Record<string, unknown>;
    if (typeof id !== "string" || !id || (kind !== "openai" && kind !== "anthropic")) continue;
    if (typeof baseUrl !== "string" || typeof model !== "string" || !model) continue;
    if (!out.some((m) => m.id === id)) out.push({ id, kind, baseUrl, model });
  }
  return out;
}

/**
 * Hand the models saved before 3.0.0 to the AI service, once: each a server
 * of the service's with the key it had, and the one picked last — the first
 * where none was — the chat's own pick, unless the chat has one already.
 * Answers how many servers the service now holds for them. One the service
 * refuses (a name it does not take, more servers than it keeps) is passed
 * over; where the service keeps nothing (the demo, the hosted app) nothing
 * is handed over and nothing noted, so a later start tries again.
 */
export async function handOverModels(
  settings: PluginSettings,
  keys: Pick<SecretStore, "load">,
  ai: Pick<AiService, "endpoints" | "configure" | "describe">,
): Promise<number> {
  const section = await settings.read();
  if (section[HANDED_OVER_KEY] === true) return 0;
  const old = oldModels(section);
  if (old.length === 0) return 0;
  const held = (await keys.load().catch(() => null)) ?? {};
  const connections = new Map<string, string>();
  for (const m of old) {
    const key = held[m.id];
    try {
      connections.set(m.id, await ai.endpoints.save({ kind: m.kind, baseUrl: m.baseUrl, model: m.model, ...(key ? { key } : {}) }));
    } catch (e) {
      if (e instanceof AiError && e.status === 403) return 0;
      if (!(e instanceof AiError)) throw e;
    }
  }
  const picked = typeof section[OLD_PICKED_KEY] === "string" ? connections.get(section[OLD_PICKED_KEY]) : undefined;
  const connection = picked ?? connections.values().next().value;
  if (connection) {
    const now = (await ai.describe()).uses.find((u) => u.id === CHAT_USE);
    if (!now?.override) await ai.configure({ uses: { [CHAT_USE]: { connection } } });
  }
  await settings.write({ [HANDED_OVER_KEY]: true });
  return connections.size;
}
