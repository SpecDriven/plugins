// The tab's client store: the sessions as GET /api/tokenless-proxy/sessions
// lists them, kept current by the actions below and by a poll while the
// tab is on screen. A session's state changes outside the page (a browser
// window closed by hand, a first-time setup finishing), so the list is
// re-read every two seconds rather than only after a click.

import { useEffect, useSyncExternalStore } from "react";
import { toast } from "@specdriven/client";
import type { SessionView } from "../server/sessions";

export const ROUTE = "/api/tokenless-proxy/sessions";
const POLL_MS = 2000;

export interface ProxyStore {
  sessions: SessionView[];
  /** Whether the list has been answered since the last reset. */
  loaded: boolean;
  error: string | null;
}

const EMPTY: ProxyStore = { sessions: [], loaded: false, error: null };

let state: ProxyStore = EMPTY;
const listeners = new Set<() => void>();

function set(next: ProxyStore): void {
  state = next;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useProxy(): ProxyStore {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** The list outside React: what a bare `/tokenless-proxy` resolves its first session from. */
export function proxyState(): ProxyStore {
  return state;
}

export async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

function same(a: SessionView[], b: SessionView[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Put one session's new view in the list without waiting for the next poll. */
function put(session: SessionView): void {
  const known = state.sessions.some((s) => s.id === session.id);
  set({
    ...state,
    sessions: known ? state.sessions.map((s) => (s.id === session.id ? session : s)) : [...state.sessions, session],
  });
}

let watchers = 0;
let timer: ReturnType<typeof setInterval> | null = null;

export interface SessionPatch {
  name?: string;
  port?: number | string;
  hosts?: string[];
  startUrl?: string;
}

export const proxy = {
  subscribe,

  /** Read the list; an error lands in the store, not in a toast, since the poll would repeat it. */
  async load(): Promise<void> {
    try {
      const data = await call<{ sessions: SessionView[] }>(ROUTE);
      if (state.loaded && state.error === null && same(state.sessions, data.sessions)) return;
      set({ sessions: data.sessions, loaded: true, error: null });
    } catch (e) {
      const error = (e as Error).message;
      if (state.loaded && state.error === error) return;
      set({ ...state, loaded: true, error });
    }
  },

  /** A new session by name; its id, or null when it was refused (said in a toast). */
  async create(name: string): Promise<string | null> {
    try {
      const { session } = await call<{ session: SessionView }>(ROUTE, { method: "POST", body: JSON.stringify({ name }) });
      put(session);
      return session.id;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    }
  },

  /** The session as it was kept (a pasted url is kept as its host, say), or null when the change was refused. */
  async update(id: string, patch: SessionPatch): Promise<SessionView | null> {
    try {
      const { session } = await call<{ session: SessionView }>(`${ROUTE}/${id}`, { method: "PUT", body: JSON.stringify(patch) });
      put(session);
      return session;
    } catch (e) {
      toast.error((e as Error).message);
      return null;
    }
  },

  /** Start the session's browser. The answer comes once it is up, so the row says "Opening" meanwhile. */
  async open(id: string): Promise<void> {
    const before = state.sessions.find((s) => s.id === id);
    if (before && before.state !== "open") {
      const { error: _cleared, ...rest } = before;
      put({ ...rest, state: "opening" });
    }
    try {
      const { session } = await call<{ session: SessionView }>(`${ROUTE}/${id}/open`, { method: "POST" });
      put(session);
    } catch (e) {
      toast.error((e as Error).message);
      await proxy.load();
    }
  },

  async close(id: string): Promise<void> {
    try {
      const { session } = await call<{ session: SessionView }>(`${ROUTE}/${id}/close`, { method: "POST" });
      put(session);
    } catch (e) {
      toast.error((e as Error).message);
      await proxy.load();
    }
  },

  /** Whether the session is gone. */
  async remove(id: string): Promise<boolean> {
    try {
      await call(`${ROUTE}/${id}`, { method: "DELETE" });
      set({ ...state, sessions: state.sessions.filter((s) => s.id !== id) });
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    }
  },

  /** Keep the list current while something shows it; the returned function stops. */
  watch(): () => void {
    watchers += 1;
    if (watchers === 1) {
      void proxy.load();
      timer = setInterval(() => void proxy.load(), POLL_MS);
    }
    return () => {
      watchers -= 1;
      if (watchers === 0 && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
  },

  reset(): void {
    set(EMPTY);
  },
};

/** The list kept current for as long as the calling component is mounted. */
export function useProxyWatch(): void {
  useEffect(() => proxy.watch(), []);
}
