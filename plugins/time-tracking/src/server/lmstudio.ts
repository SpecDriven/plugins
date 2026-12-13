// LM Studio (https://lmstudio.ai) as this plugin asks it: the local server's
// OpenAI-compatible API.
//
//   GET  /v1/models              the models it can serve
//   POST /v1/chat/completions    one answer, held to a JSON schema
//
// The schema goes as `response_format: { type: "json_schema" }`, which LM
// Studio enforces while the model writes (grammar-based sampling for GGUF
// models, Outlines for MLX), so even a small model answers in the shape
// asked. `GET /api/v0/models` is LM Studio's own list and says which models
// are loaded and which are embedding models; a server without it is asked
// the OpenAI way.

import { UpstreamError, fetchJson } from "./http";

const NAME = "LM Studio";
const LIST_TIMEOUT_MS = 4000;
/** A local model may have to be loaded first, and then writes at its own pace. */
const ANSWER_TIMEOUT_MS = 180_000;

export interface LmModel {
  id: string;
  /** Whether it is in memory now; unknown from a server that does not say. */
  loaded?: boolean;
}

const isEmbedding = (id: string, type?: unknown) => type === "embeddings" || /embed/i.test(id);

function modelsOf(answer: unknown): LmModel[] {
  const data = (answer as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((raw) => {
    const row = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    if (typeof row.id !== "string" || !row.id || isEmbedding(row.id, row.type)) return [];
    return [{ id: row.id, ...(typeof row.state === "string" ? { loaded: row.state === "loaded" } : {}) }];
  });
}

/** The models that can answer a chat, loaded ones first. */
export async function lmModels(base: string): Promise<LmModel[]> {
  let answer: unknown;
  try {
    answer = await fetchJson(NAME, `${base}/api/v0/models`, { timeoutMs: LIST_TIMEOUT_MS });
  } catch {
    answer = await fetchJson(NAME, `${base}/v1/models`, { timeoutMs: LIST_TIMEOUT_MS });
  }
  const models = modelsOf(answer);
  return [...models.filter((m) => m.loaded), ...models.filter((m) => !m.loaded)];
}

/**
 * The model to ask: the one Settings names, else the first that is loaded,
 * else the first listed (LM Studio loads it on the first call). Null when
 * the server lists none.
 */
export function chooseModel(models: LmModel[], wanted: string): string | null {
  if (wanted) return wanted;
  return models[0]?.id ?? null;
}

export interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export interface JsonRequest {
  model: string;
  messages: ChatMessage[];
  /** What to call the schema; letters, digits and underscores. */
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens: number;
}

/** The JSON a model wrote, with whatever it put around it (a thinking block, a code fence) left out. */
export function jsonIn(content: string): unknown {
  const text = content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  try {
    return JSON.parse(text);
  } catch {
    const from = text.indexOf("{");
    const to = text.lastIndexOf("}");
    if (from < 0 || to <= from) throw new UpstreamError("The model's answer was not JSON.");
    try {
      return JSON.parse(text.slice(from, to + 1));
    } catch {
      throw new UpstreamError("The model's answer was not JSON.");
    }
  }
}

/** One answer from the model, as the JSON the schema describes. */
export async function lmJson(base: string, request: JsonRequest): Promise<unknown> {
  const answer = (await fetchJson(NAME, `${base}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: request.model,
      messages: request.messages,
      response_format: {
        type: "json_schema",
        json_schema: { name: request.schemaName, strict: true, schema: request.schema },
      },
      temperature: 0,
      max_tokens: request.maxTokens,
      stream: false,
    }),
    timeoutMs: ANSWER_TIMEOUT_MS,
  })) as { choices?: { message?: { content?: unknown }; finish_reason?: unknown }[] } | null;
  const choice = answer?.choices?.[0];
  const content = choice?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new UpstreamError(`${NAME} answered without any text. Is ${request.model} a chat model?`);
  }
  try {
    return jsonIn(content);
  } catch (e) {
    // An answer cut off at the token limit is JSON that never closes.
    if (choice?.finish_reason === "length") {
      throw new UpstreamError("The model ran out of room before it finished its answer. Load it with a longer context in LM Studio.");
    }
    throw e;
  }
}
