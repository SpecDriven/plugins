// An OpenAI-compatible server as a model for the chat
// (specs/jira-integration/jira-pane.feature.md "Models for the chat are
// kept in Settings"): LM Studio, Ollama, or any server that answers
// `POST {address}/chat/completions` and `GET {address}/models`. One turn is
// one streamed completion asked with the plugin's tools as functions; the
// model's words arrive as they are written, and the functions it calls
// arrive in pieces that are put together here.

import { bodyExcerpt } from "@specdriven/host";
import { LlmError, readArguments, type LlmClient, type LlmEvent, type LlmMessage, type LlmRequest, type ModelAccess } from "./types";

/** How long a server gets to start answering, and to list its models. */
export const CONNECT_TIMEOUT_MS = 60_000;

const headers = (access: ModelAccess): Record<string, string> => ({
  "Content-Type": "application/json",
  Accept: "application/json, text/event-stream",
  ...(access.key ? { Authorization: `Bearer ${access.key}` } : {}),
});

/** A conversation as chat completions take it. */
function wire(system: string, messages: LlmMessage[]): unknown[] {
  const out: unknown[] = [{ role: "system", content: system }];
  for (const m of messages) {
    if (m.role === "user") out.push({ role: "user", content: m.text });
    else if (m.role === "tool") out.push({ role: "tool", tool_call_id: m.callId, content: m.text });
    else {
      out.push({
        role: "assistant",
        content: m.text || null,
        ...(m.calls.length > 0
          ? { tool_calls: m.calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.args) } })) }
          : {}),
      });
    }
  }
  return out;
}

/** A server's refusal as one sentence. */
async function refused(access: ModelAccess, method: string, url: string, res: Response): Promise<LlmError> {
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");
  const details = { method, url, status: res.status, ...(contentType ? { contentType } : {}), ...(text ? { body: bodyExcerpt(text, contentType) } : {}), time: new Date().toISOString() };
  let said = "";
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } | string };
    said = typeof parsed.error === "string" ? parsed.error : (parsed.error?.message ?? "");
  } catch {
    // Not JSON: the detail box shows the body.
  }
  const tail = said ? `: ${said}` : "";
  if (res.status === 401 || res.status === 403) return new LlmError(`The model's server at ${access.baseUrl} refused the key${tail}`, res.status, details);
  if (res.status === 404) return new LlmError(`The server at ${access.baseUrl} does not know the model ${access.model}, or is no OpenAI-compatible server${tail}`, 404, details);
  return new LlmError(`The model's server at ${access.baseUrl} answered HTTP ${res.status}${tail}`, 502, details);
}

const unreachable = (access: ModelAccess, method: string, url: string, e: unknown): LlmError => {
  const cause = e instanceof Error ? e.message : String(e);
  return new LlmError(`Could not reach the model's server at ${access.baseUrl} — is it running? (${cause})`, 502, { method, url, cause, time: new Date().toISOString() });
};

/** The lines of a server-sent event stream that carry data. */
export async function* sseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let pending = "";
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    pending += decoder.decode(chunk, { stream: true });
    let end: number;
    while ((end = pending.indexOf("\n")) !== -1) {
      const line = pending.slice(0, end).replace(/\r$/, "");
      pending = pending.slice(end + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
  if (pending.startsWith("data:")) yield pending.slice(5).trim();
}

interface Delta {
  content?: string | null;
  tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[];
}

export function openaiClient(access: ModelAccess): LlmClient {
  return {
    async *turn({ system, messages, tools, signal }: LlmRequest): AsyncGenerator<LlmEvent> {
      const url = `${access.baseUrl}/chat/completions`;
      let res: Response;
      try {
        res = await fetch(url, {
          method: "POST",
          headers: headers(access),
          signal,
          body: JSON.stringify({
            model: access.model,
            messages: wire(system, messages),
            stream: true,
            ...(tools.length > 0
              ? { tools: tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } })) }
              : {}),
          }),
        });
      } catch (e) {
        if (signal?.aborted) throw e;
        throw unreachable(access, "POST", url, e);
      }
      if (!res.ok || !res.body) throw await refused(access, "POST", url, res);
      let text = "";
      const calls: { id: string; name: string; written: string }[] = [];
      for await (const data of sseData(res.body)) {
        if (data === "[DONE]") break;
        let delta: Delta | undefined;
        try {
          const parsed = JSON.parse(data) as { choices?: { delta?: Delta }[]; error?: { message?: string } };
          if (parsed.error) throw new LlmError(`The model's server stopped answering: ${parsed.error.message ?? "no reason given"}`, 502);
          delta = parsed.choices?.[0]?.delta;
        } catch (e) {
          if (e instanceof LlmError) throw e;
          continue;
        }
        if (delta?.content) {
          text += delta.content;
          yield { type: "text", delta: delta.content };
        }
        for (const piece of delta?.tool_calls ?? []) {
          const at = piece.index ?? calls.length - 1;
          const call = (calls[at] ??= { id: "", name: "", written: "" });
          if (piece.id) call.id = piece.id;
          if (piece.function?.name) call.name += piece.function.name;
          if (piece.function?.arguments) call.written += piece.function.arguments;
        }
      }
      yield {
        type: "done",
        message: {
          role: "assistant",
          text,
          calls: calls.filter((c) => c?.name).map((c, i) => ({ id: c.id || `call_${i}`, name: c.name, ...readArguments(c.written) })),
        },
      };
    },

    async models(signal) {
      const url = `${access.baseUrl}/models`;
      let res: Response;
      try {
        res = await fetch(url, { headers: headers(access), signal: signal ?? AbortSignal.timeout(CONNECT_TIMEOUT_MS) });
      } catch (e) {
        throw unreachable(access, "GET", url, e);
      }
      if (!res.ok) throw await refused(access, "GET", url, res);
      const listed = (await res.json().catch(() => ({}))) as { data?: { id?: unknown }[] };
      return (listed.data ?? []).map((m) => m.id).filter((id): id is string => typeof id === "string" && id !== "");
    },
  };
}
