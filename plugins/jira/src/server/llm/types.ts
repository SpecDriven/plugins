// A model for the Jira pane's chat, whatever server it answers from
// (specs/jira-integration/jira-pane.feature.md "Models for the chat are
// kept in Settings"): one turn of a conversation asked with the tools the
// plugin offers, answered as words as they arrive and the tools the model
// asked for. Two clients speak it: an OpenAI-compatible server's chat
// completions (./openai.ts) — LM Studio on this machine above all — and
// Anthropic's Messages API (./anthropic.ts).

import type { FailureDetails } from "@specdriven/host";

/** A tool the model may ask for: its name, what it is for, and its arguments as a JSON schema. */
export interface LlmTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

/** A tool the model asked for. */
export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  /** The arguments were not a JSON object: said to the model in the tool's place. */
  bad?: string;
}

/** A conversation as the plugin keeps it, whichever server reads it next. */
export type LlmMessage =
  | { role: "user"; text: string }
  | {
      role: "assistant";
      text: string;
      calls: ToolCall[];
      /** The turn as its own server wrote it, sent back to that server unchanged. */
      raw?: { kind: string; content: unknown };
    }
  | { role: "tool"; callId: string; name: string; text: string };

export type LlmEvent = { type: "text"; delta: string } | { type: "done"; message: Extract<LlmMessage, { role: "assistant" }> };

export interface LlmRequest {
  system: string;
  messages: LlmMessage[];
  tools: LlmTool[];
  signal?: AbortSignal;
}

export interface LlmClient {
  /** One turn: the model's words as they arrive, then the whole turn. */
  turn(request: LlmRequest): AsyncGenerator<LlmEvent>;
  /** The models the server lists. */
  models(signal?: AbortSignal): Promise<string[]>;
}

/** A failed call to a model's server, as one sentence, with what the server answered when it did. */
export class LlmError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: FailureDetails,
  ) {
    super(message);
  }
}

/** A model as the clients take it: where it is, what it is called there, and the key when it has one. */
export interface ModelAccess {
  kind: "openai" | "anthropic";
  baseUrl: string;
  model: string;
  key?: string;
}

/** A tool's arguments as the model wrote them, read as a JSON object. */
export function readArguments(written: string): Pick<ToolCall, "args" | "bad"> {
  if (!written.trim()) return { args: {} };
  try {
    const parsed = JSON.parse(written) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return { args: parsed as Record<string, unknown> };
  } catch {
    // Said to the model below.
  }
  return { args: {}, bad: "The arguments were not a JSON object." };
}
