// The tab's client store: each day's report as its route answered it, the
// two servers' state, the days that hold links, and the "Link to tasks" run
// in progress. A day is read when it is opened and again after every
// change; ActivityWatch keeps recording meanwhile, so today is re-read when
// its pane comes back on screen too.

import { useSyncExternalStore } from "react";
import { toast } from "@specdriven/client";
import type { Day, DayReport, InferStep, Status, TimeSettings } from "../shared";

export const ROUTE = "/api/time-tracking";

/** A "Link to tasks" run: the day it is on, and how many activities the model has decided so far. */
export interface InferRun {
  day: Day;
  decided: number;
  /** Stop was pressed: the step in flight is the last. */
  stopping: boolean;
}

export interface TimeStore {
  reports: Record<Day, DayReport>;
  /** Why a day could not be read, by day. */
  errors: Record<Day, string>;
  loading: Record<Day, boolean>;
  status: Status | null;
  /** The days that hold links, newest first. */
  linkedDays: { day: Day; linked: number }[];
  run: InferRun | null;
}

const EMPTY: TimeStore = { reports: {}, errors: {}, loading: {}, status: null, linkedDays: [], run: null };

let state: TimeStore = EMPTY;
const listeners = new Set<() => void>();

function set(next: TimeStore): void {
  state = next;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useTime(): TimeStore {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** The store outside React. */
export function timeState(): TimeStore {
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

const without = <T,>(record: Record<string, T>, key: string): Record<string, T> => {
  const { [key]: _gone, ...rest } = record;
  return rest;
};

function putReport(report: DayReport): void {
  set({
    ...state,
    reports: { ...state.reports, [report.day]: report },
    errors: without(state.errors, report.day),
    loading: without(state.loading, report.day),
  });
}

const dayRoute = (day: Day) => `${ROUTE}/days/${day}`;

interface ActivityRef {
  app: string;
  title: string;
}

export const time = {
  subscribe,

  /** Read a day; what went wrong lands in the store, where the pane says it. */
  async loadDay(day: Day): Promise<void> {
    if (state.loading[day]) return;
    set({ ...state, loading: { ...state.loading, [day]: true } });
    try {
      putReport(await call<DayReport>(dayRoute(day)));
    } catch (e) {
      set({
        ...state,
        errors: { ...state.errors, [day]: (e as Error).message },
        loading: without(state.loading, day),
      });
    }
  },

  async loadStatus(): Promise<void> {
    try {
      // Awaited before the state is read: a day answered meanwhile is kept.
      const status = await call<Status>(`${ROUTE}/status`);
      set({ ...state, status });
    } catch {
      // The pane says what a day's own read answered; the status is a courtesy.
    }
  },

  async loadDays(): Promise<void> {
    try {
      const { days } = await call<{ days: { day: Day; linked: number }[] }>(`${ROUTE}/days`);
      set({ ...state, linkedDays: days });
    } catch {
      // The list still shows the recent days.
    }
  },

  /**
   * "Link to tasks": ask the model about the day's undecided activities, a
   * handful per call, until none is left, a step decides nothing, or Stop
   * is pressed. The day fills in after every step.
   */
  async infer(day: Day): Promise<void> {
    if (state.run) return;
    set({ ...state, run: { day, decided: 0, stopping: false } });
    let decided = 0;
    try {
      for (;;) {
        const step = await call<InferStep>(`${dayRoute(day)}/infer`, { method: "POST" });
        decided += step.decided;
        putReport(step.report);
        // Read afresh: Stop may have been pressed while the step was out.
        const run = timeState().run;
        if (!run || run.stopping || step.decided === 0 || step.report.pending === 0) break;
        set({ ...state, run: { ...run, decided } });
      }
      if (decided === 0) toast.success("Every activity is decided already.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      set({ ...state, run: null });
      void time.loadDays();
    }
  },

  /** Let the step in flight finish, then stop; what was decided is kept. */
  stop(): void {
    if (state.run) set({ ...state, run: { ...state.run, stopping: true } });
  },

  /** Link an activity by hand: to a task's file, or to null for "no task". */
  async link(day: Day, activity: ActivityRef, task: string | null): Promise<void> {
    await time.change(day, `${dayRoute(day)}/link`, "PUT", { ...activity, task });
  },

  /** Make an activity undecided again. */
  async unlink(day: Day, activity: ActivityRef): Promise<void> {
    await time.change(day, `${dayRoute(day)}/link`, "DELETE", activity);
  },

  /** Forget what the model decided that day; the links made by hand stay. */
  async forgetInferred(day: Day): Promise<void> {
    await time.change(day, `${dayRoute(day)}/links`, "DELETE");
  },

  async change(day: Day, path: string, method: string, body?: unknown): Promise<void> {
    try {
      putReport(await call<DayReport>(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
      void time.loadDays();
    } catch (e) {
      toast.error((e as Error).message);
      void time.loadDay(day);
    }
  },

  reset(): void {
    set(EMPTY);
  },
};

// ---- Settings → Time tracking ----

export async function fetchSettings(): Promise<TimeSettings | null> {
  try {
    return (await call<{ settings: TimeSettings }>(`${ROUTE}/settings`)).settings;
  } catch {
    return null;
  }
}

/** Save a change; answers the settings as kept, or throws what the plugin refused. */
export async function saveSettings(patch: Partial<TimeSettings>): Promise<TimeSettings> {
  return (await call<{ settings: TimeSettings }>(`${ROUTE}/settings`, { method: "PUT", body: JSON.stringify(patch) })).settings;
}
