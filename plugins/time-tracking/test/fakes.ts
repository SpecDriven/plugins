// What the tests stand in for the two servers the plugin reads: an
// ActivityWatch and an LM Studio of their own, each a small HTTP server on
// a free port that answers the calls the plugin makes and remembers them —
// and a home folder emptied between tests.

import { mkdirSync, rmSync } from "node:fs";
import { timeTrackingHome } from "../src/server/store";

/** An empty plugin home: no links from the test before. */
export function freshHome(): void {
  rmSync(timeTrackingHome(), { recursive: true, force: true });
  mkdirSync(timeTrackingHome(), { recursive: true });
}

export interface AwEvent {
  duration: number;
  data: { app?: string; title?: string };
}

export interface FakeActivityWatch {
  url: string;
  /** What the day's query answers; set by the test. */
  events: AwEvent[];
  /** The buckets the server lists, by id. */
  buckets: Record<string, { id: string; type: string; client: string; hostname: string }>;
  /** Every query body received. */
  queries: { timeperiods: string[]; query: string[] }[];
  stop(): void;
}

export const HOSTNAME = "test-mac";

export function fakeActivityWatch(events: AwEvent[] = []): FakeActivityWatch {
  const fake: FakeActivityWatch = {
    url: "",
    events,
    buckets: {
      [`aw-watcher-window_${HOSTNAME}`]: { id: `aw-watcher-window_${HOSTNAME}`, type: "currentwindow", client: "aw-watcher-window", hostname: HOSTNAME },
      [`aw-watcher-afk_${HOSTNAME}`]: { id: `aw-watcher-afk_${HOSTNAME}`, type: "afkstatus", client: "aw-watcher-afk", hostname: HOSTNAME },
    },
    queries: [],
    stop: () => server.stop(true),
  };
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const { pathname } = new URL(req.url);
      if (pathname === "/api/0/info") return Response.json({ hostname: HOSTNAME, version: "v0.13.2", testing: false, device_id: "x" });
      if (pathname === "/api/0/buckets/") return Response.json(fake.buckets);
      if (pathname === "/api/0/query/" && req.method === "POST") {
        fake.queries.push((await req.json()) as FakeActivityWatch["queries"][number]);
        return Response.json([fake.events]);
      }
      return Response.json({ message: "Not found" }, { status: 404 });
    },
  });
  fake.url = `http://127.0.0.1:${server.port}`;
  return fake;
}

export interface ChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  response_format: { type: string; json_schema: { name: string; strict: boolean; schema: Record<string, unknown> } };
  temperature: number;
  max_tokens: number;
  stream: boolean;
}

export interface FakeLmStudio {
  url: string;
  /** The models LM Studio's own list answers with. */
  models: { id: string; type: string; state: string }[];
  /** Every chat request received. */
  chats: ChatRequest[];
  /** What the model writes for a request: an object is sent as JSON text, a string as it is. */
  answer: (request: ChatRequest) => unknown;
  /** Answer the next chat with this status and body instead. */
  failNext: { status: number; body: unknown } | null;
  stop(): void;
}

export function fakeLmStudio(answer: FakeLmStudio["answer"] = () => ({ links: [] })): FakeLmStudio {
  const fake: FakeLmStudio = {
    url: "",
    models: [
      { id: "text-embedding-nomic-embed-text-v1.5", type: "embeddings", state: "not-loaded" },
      { id: "small-model", type: "llm", state: "not-loaded" },
      { id: "loaded-model", type: "llm", state: "loaded" },
    ],
    chats: [],
    answer,
    failNext: null,
    stop: () => server.stop(true),
  };
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const { pathname } = new URL(req.url);
      if (pathname === "/api/v0/models") return Response.json({ object: "list", data: fake.models.map((m) => ({ ...m, object: "model" })) });
      if (pathname === "/v1/models") return Response.json({ object: "list", data: fake.models.map(({ id }) => ({ id, object: "model" })) });
      if (pathname === "/v1/chat/completions" && req.method === "POST") {
        const request = (await req.json()) as ChatRequest;
        fake.chats.push(request);
        if (fake.failNext) {
          const { status, body } = fake.failNext;
          fake.failNext = null;
          return Response.json(body, { status });
        }
        const written = fake.answer(request);
        return Response.json({
          choices: [{ index: 0, message: { role: "assistant", content: typeof written === "string" ? written : JSON.stringify(written) }, finish_reason: "stop" }],
        });
      }
      return Response.json({ error: "Unexpected endpoint" }, { status: 404 });
    },
  });
  fake.url = `http://127.0.0.1:${server.port}`;
  return fake;
}

/** The activities a prompt lists, by id: `A1` to its app and title. */
export function promptActivities(request: ChatRequest): { id: string; app: string; title: string }[] {
  const user = request.messages.find((m) => m.role === "user")?.content ?? "";
  const lines = user.slice(user.indexOf("Activities (")).split("\n").slice(1);
  return lines.flatMap((line) => {
    const m = /^(A\d+): (.*?) \| (.*) \| [^|]+$/.exec(line);
    return m ? [{ id: m[1]!, app: m[2]!, title: m[3]! }] : [];
  });
}

/** The tasks a prompt lists, by id: `T1` to its name. */
export function promptTasks(request: ChatRequest): { id: string; name: string }[] {
  const user = request.messages.find((m) => m.role === "user")?.content ?? "";
  return user
    .slice(0, user.indexOf("Activities ("))
    .split("\n")
    .flatMap((line) => {
      const m = /^(T\d+): (.*?)(?: \(| — |$)/.exec(line);
      return m ? [{ id: m[1]!, name: m[2]! }] : [];
    });
}

/**
 * A model that links by a word: an activity whose title holds one of the
 * rules' words goes to the task whose name holds the rule's task word, and
 * everything else to none.
 */
export function wordModel(rules: Record<string, string>): FakeLmStudio["answer"] {
  return (request) => {
    const tasks = promptTasks(request);
    return {
      links: promptActivities(request).map(({ id, title }) => {
        const word = Object.keys(rules).find((w) => title.toLowerCase().includes(w.toLowerCase()));
        const task = word ? tasks.find((t) => t.name.toLowerCase().includes(rules[word]!.toLowerCase())) : undefined;
        return { activity: id, reason: task ? `The title mentions ${word}` : "Nothing points at a task", task: task?.id ?? "none" };
      }),
    };
  };
}
