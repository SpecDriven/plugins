// Getting ActivityWatch onto this computer from the tab: what the plugin
// can install here, the install it started, and the check that ends it —
// asked again every few seconds until ActivityWatch is recording window
// titles, since a first start takes a moment and macOS asks the person for
// a permission on the way. The install itself runs in the host; this store
// follows it, so leaving the tab and coming back picks it up where it is.

import { useSyncExternalStore } from "react";
import { toast } from "@specdriven/client";
import { INSTALL_BUSY, type InstallView, type Validation } from "../shared";
import { ROUTE, call } from "./store";

export interface SetupStore {
  view: InstallView | null;
  validation: Validation | null;
  /** One check is out. */
  checking: boolean;
  /** Checking again and again until it passes, Stop is pressed or it has been too long. */
  watching: boolean;
  /** The watch ran out of time with something still not passing. */
  gaveUp: boolean;
}

const EMPTY: SetupStore = { view: null, validation: null, checking: false, watching: false, gaveUp: false };

/** How often the store asks, in milliseconds; the tests shorten it. */
export const pace = { install: 700, check: 2000, giveUpAfter: 10 * 60_000 };

let state: SetupStore = EMPTY;
/** Counts up whenever what is followed changes: a loop that wakes to another number stops. */
let turn = 0;
const listeners = new Set<() => void>();

function set(next: SetupStore): void {
  state = next;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useSetup(): SetupStore {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function setupState(): SetupStore {
  return state;
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const busy = (view: InstallView | null) => !!view && INSTALL_BUSY.includes(view.phase);

type Ready = () => void;

const PASSED = "ActivityWatch is running and recording window titles.";

/** Whether a day can be read: ActivityWatch answers and its window watcher has a bucket. */
export function readable(validation: Validation): boolean {
  const passed = (id: string) => validation.checks.find((c) => c.id === id)?.ok === true;
  return passed("server") && passed("window");
}

/** Ask where the install stands until it is no longer under way; a finished one goes on to the check. */
async function follow(onReady?: Ready): Promise<void> {
  const mine = ++turn;
  while (busy(state.view)) {
    await sleep(pace.install);
    if (mine !== turn) return;
    try {
      const view = await call<InstallView>(`${ROUTE}/install`);
      if (mine !== turn) return;
      set({ ...state, view });
    } catch {
      // The host did not answer this once: asked again.
    }
  }
  if (state.view?.phase === "started") await setup.watch(onReady);
}

export const setup = {
  subscribe,

  /** What the plugin can install here; an install already under way is followed. */
  async load(onReady?: Ready): Promise<void> {
    try {
      const view = await call<InstallView>(`${ROUTE}/install`);
      set({ ...state, view });
      if (busy(view) && !state.watching) void follow(onReady);
    } catch {
      // Nothing to offer: the pane still says what is wrong.
    }
  },

  /** Install ActivityWatch (or start the one that is there), then check it until it records. */
  async install(onReady?: Ready): Promise<void> {
    if (busy(state.view)) return;
    try {
      const view = await call<InstallView>(`${ROUTE}/install`, { method: "POST" });
      set({ ...state, view, gaveUp: false });
      await follow(onReady);
    } catch (e) {
      toast.error((e as Error).message);
    }
  },

  /**
   * Look once, because the person asked. `onReady` is told as soon as a day
   * can be read, which is before everything passes: a day reads without
   * window titles, it only links poorly.
   */
  async check(onReady?: Ready): Promise<boolean> {
    if (state.checking) return false;
    set({ ...state, checking: true });
    try {
      const validation = await call<Validation>(`${ROUTE}/check`);
      set({ ...state, validation, checking: false, gaveUp: false });
      if (onReady && readable(validation)) onReady();
      if (onReady && validation.ok) toast.success(PASSED);
      return validation.ok;
    } catch {
      set({ ...state, checking: false });
      return false;
    }
  },

  /** Look again and again until everything passes. */
  async watch(onReady?: Ready): Promise<void> {
    const mine = ++turn;
    const until = Date.now() + pace.giveUpAfter;
    let told = false;
    set({ ...state, watching: true, gaveUp: false });
    for (;;) {
      try {
        const validation = await call<Validation>(`${ROUTE}/check`);
        if (mine !== turn) return;
        set({ ...state, validation });
        // The day is shown as soon as it can be read; the check goes on until titles are recorded too.
        if (!told && readable(validation)) {
          told = true;
          onReady?.();
        }
        if (validation.ok) {
          set({ ...state, watching: false });
          toast.success(PASSED);
          return;
        }
      } catch {
        if (mine !== turn) return;
      }
      if (Date.now() >= until) {
        set({ ...state, watching: false, gaveUp: true });
        return;
      }
      await sleep(pace.check);
      if (mine !== turn) return;
    }
  },

  /** Stop checking; the install, if one is under way, goes on in the host. */
  stop(): void {
    turn++;
    if (state.watching) set({ ...state, watching: false });
  },

  reset(): void {
    turn++;
    set(EMPTY);
  },
};
