// The models saved for the Jira pane's chat
// (specs/jira-integration/jira-pane.feature.md "Models for the chat are
// kept in Settings", "A model outside this device is said to be one"):
// which servers and which of their models, in the plugin's own settings; a
// key, where a server wants one, in a secret store of the plugin's — on
// this device only, never in settings.yaml and never sent to the browser.

import { randomUUID } from "node:crypto";
import type { PluginSettings, SecretStore } from "@specdriven/host";
import type { AssistantModel } from "../../pane/protocol";
import { ANTHROPIC_BASE_URL, anthropicClient } from "./anthropic";
import { openaiClient } from "./openai";
import type { LlmClient, ModelAccess } from "./types";

/** The plugin's settings the models, and the one picked last, are kept under. */
export const MODELS_KEY = "assistantModels";
export const PICKED_KEY = "assistantModel";

/** LM Studio's own address, the form's until another is typed. */
export const LM_STUDIO_BASE_URL = "http://localhost:1234/v1";

/** The most models kept. */
const MOST_MODELS = 20;

interface Saved {
  id: string;
  kind: "openai" | "anthropic";
  baseUrl: string;
  model: string;
}

let keys: SecretStore | null = null;

/** Where keys are kept: the plugin's secret store while it is mounted. */
export function setModelSecrets(next: SecretStore | null): void {
  keys = next;
}

/** A server's address as typed — http(s), without what follows the path — or null when it is none. */
export function normalizeModelUrl(raw: string, kind: Saved["kind"]): string | null {
  const typed = raw.trim() || (kind === "anthropic" ? ANTHROPIC_BASE_URL : "");
  try {
    const url = new URL(typed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    url.search = "";
    url.username = "";
    url.password = "";
    return url.href.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

/** Whether an address is somewhere other than this machine. */
export function isRemote(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return !(host === "localhost" || host.endsWith(".localhost") || host === "::1" || /^127\.\d+\.\d+\.\d+$/.test(host));
  } catch {
    return true;
  }
}

function savedIn(section: Record<string, unknown>): Saved[] {
  const stored = section[MODELS_KEY];
  if (!Array.isArray(stored)) return [];
  const out: Saved[] = [];
  for (const entry of stored as unknown[]) {
    if (!entry || typeof entry !== "object") continue;
    const { id, kind, baseUrl, model } = entry as Record<string, unknown>;
    if (typeof id !== "string" || !id || (kind !== "openai" && kind !== "anthropic") || typeof model !== "string" || !model) continue;
    const url = typeof baseUrl === "string" ? normalizeModelUrl(baseUrl, kind) : null;
    if (url && !out.some((m) => m.id === id)) out.push({ id, kind, baseUrl: url, model });
  }
  return out;
}

const keyOf = async (id: string): Promise<string | undefined> => (await keys?.load())?.[id] || undefined;

async function keepKey(id: string, key: string | null): Promise<void> {
  if (!keys) return;
  const all = { ...((await keys.load()) ?? {}) };
  if (key) all[id] = key;
  else delete all[id];
  if (Object.keys(all).length > 0) await keys.save(all);
  else await keys.clear();
}

/** The saved models as the browser sees them, and the one picked last. */
export async function listModels(settings: PluginSettings): Promise<{ models: AssistantModel[]; model: string | null }> {
  const section = await settings.read();
  const held = (await keys?.load()) ?? {};
  const models = savedIn(section).map((m) => ({ ...m, hasKey: Boolean(held[m.id]), remote: isRemote(m.baseUrl) }));
  const picked = section[PICKED_KEY];
  return { models, model: typeof picked === "string" && models.some((m) => m.id === picked) ? picked : (models[0]?.id ?? null) };
}

/** Keep a model; one already kept for the same server and name takes the new key. */
export async function saveModel(settings: PluginSettings, model: Omit<Saved, "id">, key: string): Promise<string> {
  const saved = savedIn(await settings.read());
  const same = saved.find((m) => m.kind === model.kind && m.baseUrl === model.baseUrl && m.model === model.model);
  const id = same?.id ?? randomUUID();
  if (!same) {
    if (saved.length >= MOST_MODELS) throw new Error(`At most ${MOST_MODELS} models are kept — remove one first`);
    await settings.write({ [MODELS_KEY]: [...saved, { id, ...model }] });
  }
  if (key || !same) await keepKey(id, key || null);
  return id;
}

export async function removeModel(settings: PluginSettings, id: string): Promise<void> {
  const rest = savedIn(await settings.read()).filter((m) => m.id !== id);
  await settings.write({ [MODELS_KEY]: rest.length > 0 ? rest : null });
  await keepKey(id, null);
}

/** Note the model the chat field picked. */
export const pickModel = (settings: PluginSettings, id: string): Promise<void> => settings.write({ [PICKED_KEY]: id });

/** A saved model with its key, as a client takes it; null when there is none of that id. */
export async function accessTo(settings: PluginSettings, id: string): Promise<ModelAccess | null> {
  const model = savedIn(await settings.read()).find((m) => m.id === id);
  if (!model) return null;
  const key = await keyOf(id);
  return { kind: model.kind, baseUrl: model.baseUrl, model: model.model, ...(key ? { key } : {}) };
}

let made: (access: ModelAccess) => LlmClient = (access) => (access.kind === "anthropic" ? anthropicClient(access) : openaiClient(access));

/** The client for a model. */
export const clientFor = (access: ModelAccess): LlmClient => made(access);

/** Swap how clients are made (tests). Null is the real ones. */
export function setClientFactory(next: ((access: ModelAccess) => LlmClient) | null): void {
  made = next ?? ((access) => (access.kind === "anthropic" ? anthropicClient(access) : openaiClient(access)));
}
