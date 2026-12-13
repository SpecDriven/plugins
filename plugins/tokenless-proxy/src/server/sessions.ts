// The sessions while the app runs: which are open, on which port, with
// which browser. The kept part of a session is its record (store.ts); this
// adds what lives only in the process.
//
//   closed ──open──▶ setting-up? ──▶ opening ──▶ open ──close──▶ closed
//                                      │
//                                      └──▶ error  (said on the session, cleared by the next open)
//
// The port is taken before the browser starts, so a port another program
// holds fails at once and not after a browser window has come up. Closing
// the browser window by hand closes the port with it.

import { mkdir, rm } from "node:fs/promises";
import { launchBrowser, type ProxyBrowser } from "./browser";
import { startProxy, type RunningProxy } from "./proxy";
import { TraceLog, type Trace, type TraceSummary } from "./traces";
import {
  DraftError,
  draftSession,
  nextPort,
  patchSession,
  profileDir,
  readSessions,
  writeSessions,
  type SessionDraft,
  type SessionRecord,
} from "./store";

export type SessionState = "closed" | "setting-up" | "opening" | "open" | "error";

/** A session as the tab and the routes show it. */
export interface SessionView extends SessionRecord {
  state: SessionState;
  /** Why the last open failed. */
  error?: string;
  /** "Chrome" or "Edge", while open. */
  browser?: string;
}

/** A session that is not there: answered with 404. */
export class NotFoundError extends Error {}
/** A change the session's state does not allow: answered with 409. */
export class ConflictError extends Error {}

interface Live {
  state: SessionState;
  error?: string;
  browser?: ProxyBrowser;
  proxy?: RunningProxy;
  /** The open in flight, so a second open waits for the first. */
  opening?: Promise<void>;
}

export interface ManagerOptions {
  /** A playwright-core folder the person named in the plugin's settings. */
  playwrightPath?: () => Promise<string | null>;
}

export interface SessionManager {
  list(): Promise<SessionView[]>;
  create(draft: SessionDraft): Promise<SessionView>;
  update(id: string, draft: SessionDraft): Promise<SessionView>;
  open(id: string): Promise<SessionView>;
  close(id: string): Promise<SessionView>;
  remove(id: string): Promise<void>;
  /** The session's last calls through its port, newest first. */
  traces(id: string): Promise<TraceSummary[]>;
  /** One call, request and answer. */
  trace(id: string, traceId: number): Promise<Trace>;
  /** Forget the session's calls. */
  clearTraces(id: string): Promise<void>;
  /** Close every browser and port: the plugin is going. */
  closeAll(): Promise<void>;
}

export function createManager(options: ManagerOptions = {}): SessionManager {
  const live = new Map<string, Live>();
  /** Each session's calls, kept across a close and a reopen while the app runs. */
  const traceLogs = new Map<string, TraceLog>();
  const traceLog = (id: string): TraceLog => {
    let log = traceLogs.get(id);
    if (!log) traceLogs.set(id, (log = new TraceLog()));
    return log;
  };
  /** The records as last read or written, so a request to a port reads no file. */
  let records: SessionRecord[] | null = null;
  /** Changes to the file, one at a time. */
  let queue: Promise<unknown> = Promise.resolve();

  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work, work);
    queue = next.catch(() => {});
    return next;
  };

  const load = async (): Promise<SessionRecord[]> => (records ??= await readSessions());
  const save = async (next: SessionRecord[]): Promise<void> => {
    await writeSessions(next);
    records = next;
  };

  const view = (record: SessionRecord): SessionView => {
    const state = live.get(record.id);
    return {
      ...record,
      state: state?.state ?? "closed",
      ...(state?.error ? { error: state.error } : {}),
      ...(state?.state === "open" && state.browser ? { browser: state.browser.label } : {}),
    };
  };

  const find = async (id: string): Promise<SessionRecord> => {
    const record = (await load()).find((s) => s.id === id);
    if (!record) throw new NotFoundError("There is no such session.");
    return record;
  };

  /** Let go of a session's port and browser; `error` leaves it failed rather than closed. */
  const release = async (id: string, error?: string): Promise<void> => {
    const state = live.get(id);
    if (!state) return;
    live.set(id, error ? { state: "error", error } : { state: "closed" });
    await state.proxy?.close().catch(() => {});
    await state.browser?.close().catch(() => {});
  };

  const start = async (record: SessionRecord): Promise<void> => {
    const state: Live = { state: "opening" };
    live.set(record.id, state);
    try {
      state.proxy = await startProxy(
        // Read from the records on every request: a rename or a new
        // allowed host applies to an open session at once.
        () => records?.find((s) => s.id === record.id) ?? record,
        () => (state.state === "open" ? (state.browser ?? null) : null),
        traceLog(record.id),
      );
      if (live.get(record.id) !== state) {
        // Closed or deleted while the port was being taken.
        await state.proxy.close().catch(() => {});
        return;
      }
      await mkdir(profileDir(record.id), { recursive: true });
      const browser = await launchBrowser({
        profileDir: profileDir(record.id),
        startUrl: record.startUrl,
        playwrightPath: (await options.playwrightPath?.()) ?? null,
        onSettingUp: () => {
          if (live.get(record.id) === state) state.state = "setting-up";
        },
      });
      if (live.get(record.id) !== state) {
        // Closed or deleted while the browser was starting.
        await browser.close().catch(() => {});
        return;
      }
      state.browser = browser;
      state.state = "open";
      browser.onClose(() => {
        if (live.get(record.id) === state) void release(record.id);
      });
    } catch (e) {
      if (live.get(record.id) === state) await release(record.id, (e as Error).message || String(e));
      throw e;
    }
  };

  return {
    async list() {
      return (await load()).map(view);
    },

    create(draft) {
      return serial(async () => {
        const existing = await load();
        const record = draftSession(draft, existing, await nextPort(existing));
        await save([...existing, record]);
        return view(record);
      });
    },

    update(id, draft) {
      return serial(async () => {
        const existing = await load();
        const record = await find(id);
        const next = patchSession(record, draft, existing);
        const state = live.get(id)?.state ?? "closed";
        if (next.port !== record.port && state !== "closed" && state !== "error") {
          throw new ConflictError("Close the browser before changing the session's port.");
        }
        await save(existing.map((s) => (s.id === id ? next : s)));
        return view(next);
      });
    },

    async open(id) {
      const record = await find(id);
      const state = live.get(id);
      if (state?.state === "open") return view(record);
      if (state?.opening) {
        await state.opening;
        return view(await find(id));
      }
      const opening = start(record);
      // `start` put the session's live state in place before its first await.
      live.get(id)!.opening = opening;
      try {
        await opening;
      } finally {
        const now = live.get(id);
        if (now) delete now.opening;
      }
      return view(await find(id));
    },

    async close(id) {
      const record = await find(id);
      await release(id);
      return view(record);
    },

    remove(id) {
      return serial(async () => {
        const existing = await load();
        await find(id);
        await release(id);
        live.delete(id);
        traceLogs.delete(id);
        await save(existing.filter((s) => s.id !== id));
        // Chrome may still be writing as it exits: a few tries.
        await rm(profileDir(id), { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      });
    },

    async traces(id) {
      await find(id);
      return traceLogs.get(id)?.list() ?? [];
    },

    async trace(id, traceId) {
      await find(id);
      const trace = traceLogs.get(id)?.get(traceId);
      if (!trace) throw new NotFoundError("That call is no longer kept.");
      return trace;
    },

    async clearTraces(id) {
      await find(id);
      traceLogs.get(id)?.clear();
    },

    async closeAll() {
      await Promise.all([...live.keys()].map((id) => release(id)));
    },
  };
}

export { DraftError };
