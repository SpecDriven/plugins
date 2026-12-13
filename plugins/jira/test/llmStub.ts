// A model's server for the Jira pane's tests: a loopback stub that answers
// a script, one turn a request, the way an OpenAI-compatible server
// streams chat completions (LM Studio's) and the way Anthropic's Messages
// API streams. Every request is noted with what it carried, so a test can
// say what a model was sent — and that a key reached only its own server.

/** One scripted turn: words, tools asked for, or both. */
export interface Turn {
  text?: string;
  calls?: { name: string; args: Record<string, unknown> }[];
}

export interface LlmStub {
  /** The address to save a model with. */
  url: string;
  /** The turns still to answer, first next; when none is left, `loop` is answered. */
  script: Turn[];
  loop: Turn;
  /** Every request to answer a turn: its body, and the key it carried. */
  requests: { path: string; body: Record<string, unknown>; key: string | null }[];
  /** What the server answers in the place of a turn, when set: an http status and a body. */
  refuse: { status: number; body: unknown } | null;
  stop(): void;
}

const sse = (events: string[]) =>
  new Response(events.join(""), { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });

function openaiTurn(turn: Turn, n: number): Response {
  const chunk = (delta: unknown, finish: string | null = null) =>
    `data: ${JSON.stringify({ id: `chatcmpl-${n}`, object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
  const events = [chunk({ role: "assistant" })];
  // Words arrive in pieces, as a model writes them.
  for (const piece of (turn.text ?? "").match(/.{1,7}/gs) ?? []) events.push(chunk({ content: piece }));
  (turn.calls ?? []).forEach((call, index) => {
    const args = JSON.stringify(call.args);
    events.push(chunk({ tool_calls: [{ index, id: `call_${n}_${index}`, type: "function", function: { name: call.name, arguments: "" } }] }));
    // And a tool's arguments in halves.
    events.push(chunk({ tool_calls: [{ index, function: { arguments: args.slice(0, Math.ceil(args.length / 2)) } }] }));
    events.push(chunk({ tool_calls: [{ index, function: { arguments: args.slice(Math.ceil(args.length / 2)) } }] }));
  });
  events.push(chunk({}, turn.calls?.length ? "tool_calls" : "stop"), "data: [DONE]\n\n");
  return sse(events);
}

function anthropicTurn(turn: Turn, n: number, model: string): Response {
  const event = (type: string, data: Record<string, unknown>) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  const usage = { input_tokens: 10, output_tokens: 1 };
  const events = [
    event("message_start", {
      message: { id: `msg_${n}`, type: "message", role: "assistant", model, content: [], stop_reason: null, stop_sequence: null, usage },
    }),
  ];
  let index = 0;
  if (turn.text) {
    events.push(event("content_block_start", { index, content_block: { type: "text", text: "" } }));
    for (const piece of turn.text.match(/.{1,7}/gs) ?? []) events.push(event("content_block_delta", { index, delta: { type: "text_delta", text: piece } }));
    events.push(event("content_block_stop", { index }));
    index++;
  }
  for (const call of turn.calls ?? []) {
    events.push(event("content_block_start", { index, content_block: { type: "tool_use", id: `toolu_${n}_${index}`, name: call.name, input: {} } }));
    events.push(event("content_block_delta", { index, delta: { type: "input_json_delta", partial_json: JSON.stringify(call.args) } }));
    events.push(event("content_block_stop", { index }));
    index++;
  }
  events.push(
    event("message_delta", { delta: { stop_reason: turn.calls?.length ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: 12 } }),
    event("message_stop", {}),
  );
  return sse(events);
}

/** A model server speaking one of the two APIs; `models` is what it lists. */
export function llmStub(kind: "openai" | "anthropic", models = ["local-model"]): LlmStub {
  const stub: LlmStub = { url: "", script: [], loop: { text: "Done." }, requests: [], refuse: null, stop: () => server.stop(true) };
  const server = Bun.serve({
    port: 0,
    async fetch(req) {
      const { pathname } = new URL(req.url);
      const key = req.headers.get("x-api-key") ?? req.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
      if (req.method === "GET" && pathname === "/v1/models") {
        return Response.json(
          kind === "openai"
            ? { object: "list", data: models.map((id) => ({ id, object: "model" })) }
            : { data: models.map((id) => ({ id, type: "model", display_name: id, created_at: "2026-01-01T00:00:00Z" })), has_more: false, first_id: models[0], last_id: models.at(-1) },
        );
      }
      const turnPath = kind === "openai" ? "/v1/chat/completions" : "/v1/messages";
      if (req.method !== "POST" || pathname !== turnPath) return new Response("Not found", { status: 404 });
      const body = (await req.json()) as Record<string, unknown>;
      stub.requests.push({ path: pathname, body, key });
      if (stub.refuse) return Response.json(stub.refuse.body, { status: stub.refuse.status });
      const turn = stub.script.shift() ?? stub.loop;
      return kind === "openai" ? openaiTurn(turn, stub.requests.length) : anthropicTurn(turn, stub.requests.length, String(body.model));
    },
  });
  stub.url = kind === "openai" ? `http://127.0.0.1:${server.port}/v1` : `http://127.0.0.1:${server.port}`;
  return stub;
}
