// Anthropic's Messages API as a model for the chat
// (specs/jira-integration/jira-pane.feature.md "Models for the chat are
// kept in Settings"), through Anthropic's own SDK. One turn is one streamed
// message asked with the plugin's tools; the model's words arrive as they
// are written, and the whole message — its thinking included, which the API
// wants back unchanged — is kept as it came for the next turn.

import Anthropic from "@anthropic-ai/sdk";
import { LlmError, type LlmClient, type LlmEvent, type LlmMessage, type LlmRequest, type ModelAccess, type ToolCall } from "./types";

/** Where Anthropic's API is, until another address is given. */
export const ANTHROPIC_BASE_URL = "https://api.anthropic.com";

/** The most a turn may write. */
const MAX_TOKENS = 16_000;

const RAW = "anthropic";

/** A conversation as the Messages API takes it: a turn's tool results together, in one user message. */
function wire(messages: LlmMessage[]): Anthropic.MessageParam[] {
  const out: Anthropic.MessageParam[] = [];
  let results: Anthropic.ToolResultBlockParam[] | null = null;
  for (const m of messages) {
    if (m.role === "tool") {
      if (!results) {
        results = [];
        out.push({ role: "user", content: results });
      }
      results.push({ type: "tool_result", tool_use_id: m.callId, content: m.text });
      continue;
    }
    results = null;
    if (m.role === "user") out.push({ role: "user", content: m.text });
    else if (m.raw?.kind === RAW) out.push({ role: "assistant", content: m.raw.content as Anthropic.ContentBlockParam[] });
    else {
      // A turn another kind of model wrote: its words and the tools it asked for.
      const content: Anthropic.ContentBlockParam[] = [];
      if (m.text) content.push({ type: "text", text: m.text });
      for (const c of m.calls) content.push({ type: "tool_use", id: c.id, name: c.name, input: c.args });
      if (content.length > 0) out.push({ role: "assistant", content });
    }
  }
  return out;
}

/** What the SDK threw, as one sentence. */
function failed(access: ModelAccess, e: unknown): LlmError {
  const at = access.baseUrl;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return new LlmError(`Anthropic's API at ${at} refused the key: ${e.message}`, e.status ?? 401);
  }
  if (e instanceof Anthropic.NotFoundError) return new LlmError(`Anthropic's API at ${at} does not know the model ${access.model}: ${e.message}`, 404);
  if (e instanceof Anthropic.RateLimitError) return new LlmError(`Anthropic's API is asked too often just now — try again in a moment.`, 429);
  if (e instanceof Anthropic.APIConnectionError) return new LlmError(`Could not reach Anthropic's API at ${at}: ${e.message}`, 502);
  if (e instanceof Anthropic.APIError) return new LlmError(`Anthropic's API at ${at} answered HTTP ${e.status ?? "?"}: ${e.message}`, 502);
  return new LlmError(e instanceof Error ? e.message : String(e), 502);
}

export function anthropicClient(access: ModelAccess): LlmClient {
  // With no key given, the SDK looks where Anthropic's own tools keep one.
  const client = new Anthropic({ baseURL: access.baseUrl, ...(access.key ? { apiKey: access.key } : {}) });
  return {
    async *turn({ system, messages, tools, signal }: LlmRequest): AsyncGenerator<LlmEvent> {
      let message: Anthropic.Message;
      try {
        const stream = client.messages.stream(
          {
            model: access.model,
            max_tokens: MAX_TOKENS,
            system,
            messages: wire(messages),
            tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters as Anthropic.Tool.InputSchema })),
          },
          { signal },
        );
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield { type: "text", delta: event.delta.text };
        }
        message = await stream.finalMessage();
      } catch (e) {
        if (signal?.aborted) throw e;
        throw failed(access, e);
      }
      if (message.stop_reason === "refusal") throw new LlmError("The model declined to answer this.", 422);
      if (message.stop_reason === "max_tokens") throw new LlmError("The model's answer was cut off before it ended — ask for less at once.", 502);
      let text = "";
      const calls: ToolCall[] = [];
      for (const block of message.content) {
        if (block.type === "text") text += block.text;
        else if (block.type === "tool_use") {
          const args = block.input && typeof block.input === "object" && !Array.isArray(block.input) ? (block.input as Record<string, unknown>) : {};
          calls.push({ id: block.id, name: block.name, args });
        }
      }
      yield { type: "done", message: { role: "assistant", text, calls, raw: { kind: RAW, content: message.content } } };
    },

    async models(signal) {
      try {
        const ids: string[] = [];
        for await (const model of client.models.list({}, { signal })) ids.push(model.id);
        return ids;
      } catch (e) {
        throw failed(access, e);
      }
    },
  };
}
