// What the tests stand in for the two servers the plugin reads: an
// ActivityWatch and an LM Studio of their own, each a small HTTP server on
// a free port that answers the calls the plugin makes and remembers them —
// and a home folder emptied between tests.

import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { setInstallDeps, type InstallDeps, type PinnedRelease, type RunResult } from "../src/server/install";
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

/** An event as a bucket lists it: when it began, how long it lasted. */
export interface AwStoredEvent extends AwEvent {
  timestamp: string;
}

export interface FakeActivityWatch {
  url: string;
  /** The day's window events, laid end to end from 09:00 on the day asked; set by the test. */
  events: AwEvent[];
  /** The AFK watcher saw nobody that day: the query's `present` is empty. */
  away: boolean;
  /** The buckets the server lists, by id. */
  buckets: Record<string, { id: string; type: string; client: string; hostname: string }>;
  /** Every query body received. */
  queries: { timeperiods: string[]; query: string[] }[];
  /** What the window bucket's own list of events answers, newest first; set by the test. */
  stored: AwStoredEvent[];
  /** What the AFK bucket's list answers: the stretches somebody was, or was not, at the keyboard. */
  presence: { timestamp: string; duration: number; data: { status: string } }[];
  stop(): void;
}

export const HOSTNAME = "test-mac";

export function fakeActivityWatch(events: AwEvent[] = []): FakeActivityWatch {
  const fake: FakeActivityWatch = {
    url: "",
    events,
    away: false,
    buckets: {
      [`aw-watcher-window_${HOSTNAME}`]: { id: `aw-watcher-window_${HOSTNAME}`, type: "currentwindow", client: "aw-watcher-window", hostname: HOSTNAME },
      [`aw-watcher-afk_${HOSTNAME}`]: { id: `aw-watcher-afk_${HOSTNAME}`, type: "afkstatus", client: "aw-watcher-afk", hostname: HOSTNAME },
    },
    queries: [],
    stored: [],
    presence: [],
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
        const body = (await req.json()) as FakeActivityWatch["queries"][number];
        fake.queries.push(body);
        const from = Date.parse(body.timeperiods[0]!.split("/")[0]!) + 9 * 3600_000;
        let at = from;
        const window = fake.events.map((e) => {
          const placed = { timestamp: new Date(at).toISOString(), ...e };
          at += e.duration * 1000;
          return placed;
        });
        const withAfk = body.query.some((line) => line.startsWith("present = "));
        return Response.json([{ window, ...(withAfk ? { present: fake.away ? [] : window } : {}) }]);
      }
      const listed = /^\/api\/0\/buckets\/([^/]+)\/events$/.exec(pathname);
      const bucket = listed ? fake.buckets[decodeURIComponent(listed[1]!)] : undefined;
      if (bucket) return Response.json(bucket.type === "afkstatus" ? fake.presence : fake.stored);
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

// ---- Installing ActivityWatch, with nothing real downloaded or run ----

/** No test downloads or runs anything real: what the preload and every test's end put in place. */
export function blockInstall(): void {
  const refuse = (what: string) => () => Promise.reject(new Error(`a test tried to ${what} for real`));
  setInstallDeps({
    platform: "linux",
    arch: "x64",
    fetch: refuse("download") as unknown as typeof fetch,
    run: refuse("run a command"),
    openFile: refuse("open a file"),
    appFolders: [],
  });
}

/** What stands in for ActivityWatch's installer: any bytes will do, as long as the pin is theirs. */
export const INSTALLER = Buffer.from("not really ActivityWatch\n".repeat(4000));

export const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** A release pinning `bytes` as the installer for one kind of computer. */
export function pinned(key: string, name: string, bytes: Uint8Array = INSTALLER): PinnedRelease {
  return { version: "9.9.9", tag: "v9.9.9", files: { [key]: { name, size: bytes.byteLength, sha256: sha256(bytes) } } };
}

export interface FakeInstall {
  /** Every command run, as `[name, ...args]`. */
  commands: string[][];
  /** Every file opened as a double click would. */
  opened: string[];
  /** Every url downloaded. */
  fetched: string[];
  /** The Applications folders, in the order they are tried. */
  appFolders: string[];
  downloads: string;
  /** Let a download that `hold` paused go on. */
  release(): void;
}

export interface FakeInstallOptions {
  platform: string;
  arch?: string;
  release: PinnedRelease;
  /** What the download answers; the pinned bytes unless a test serves something else. */
  served?: Uint8Array;
  status?: number;
  /** Pause the download after its first piece until `release()` is called. */
  hold?: boolean;
  /** Commands that fail, by name: `{ ditto: "No space left on device" }`. */
  failing?: Record<string, string>;
  /** The Applications folders; a writable one of the test's own unless given. */
  appFolders?: string[];
  /** The app the disk image holds. */
  appName?: string;
}

/**
 * The plugin's install with stand-ins: a download served from memory in
 * pieces, an `hdiutil` that "mounts" a folder holding an app, a `ditto`
 * that copies, and an `open` that only remembers what it was given.
 */
export function fakeInstall(options: FakeInstallOptions): FakeInstall {
  const scratch = mkdtempSync(join(tmpdir(), "specdriven-time-install-"));
  let letGo: () => void = () => {};
  const held = options.hold ? new Promise<void>((done) => (letGo = done)) : Promise.resolve();
  const fake: FakeInstall = {
    commands: [],
    opened: [],
    fetched: [],
    appFolders: options.appFolders ?? [join(scratch, "Applications")],
    downloads: join(scratch, "downloads"),
    release: () => letGo(),
  };
  if (!options.appFolders) mkdirSync(fake.appFolders[0]!, { recursive: true });
  const ok: RunResult = { exitCode: 0, stdout: "", stderr: "" };
  const deps: Partial<InstallDeps> = {
    platform: options.platform,
    arch: options.arch ?? "arm64",
    release: options.release,
    appFolders: fake.appFolders,
    downloads: fake.downloads,
    downloadUrl: (release, name) => `https://downloads.test/${release.tag}/${name}`,
    fetch: (async (url: string) => {
      fake.fetched.push(String(url));
      if (options.status && options.status !== 200) return new Response("no", { status: options.status });
      const bytes = options.served ?? INSTALLER;
      const pieces = [bytes.subarray(0, 1000), bytes.subarray(1000, 50_000), bytes.subarray(50_000)].filter((p) => p.byteLength > 0);
      return new Response(
        new ReadableStream<Uint8Array>({
          async pull(controller) {
            const piece = pieces.shift();
            if (!piece) return controller.close();
            controller.enqueue(new Uint8Array(piece));
            await held;
          },
        }),
      );
    }) as unknown as typeof fetch,
    run: async (path, args) => {
      // Remembered by name: the plugin calls macOS's tools by their full paths.
      const cmd = basename(path);
      fake.commands.push([cmd, ...args]);
      const failure = options.failing?.[cmd];
      if (failure) return { exitCode: 1, stdout: "", stderr: `${cmd}: ${failure}\n` };
      if (cmd === "hdiutil" && args[0] === "attach") {
        const mount = args[args.indexOf("-mountpoint") + 1]!;
        const app = join(mount, options.appName ?? "ActivityWatch.app");
        mkdirSync(join(app, "Contents"), { recursive: true });
        writeFileSync(join(app, "Contents", "Info.plist"), "<plist/>");
        mkdirSync(join(mount, ".background"));
      } else if (cmd === "hdiutil" && args[0] === "detach") {
        for (const name of readdirSync(args[1]!)) rmSync(join(args[1]!, name), { recursive: true, force: true });
      } else if (cmd === "ditto") {
        cpSync(args[0]!, args[1]!, { recursive: true });
      }
      return ok;
    },
    openFile: async (path) => {
      fake.opened.push(path);
    },
  };
  setInstallDeps(deps);
  return fake;
}
