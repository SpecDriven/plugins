// A day's window events in the order they happened: which of them count,
// and the timeline they draw. Pure — the reading is activitywatch.ts's.
//
// What counts is the window time somebody was at the keyboard for, as the
// AFK watcher says — unless the AFK watcher is stuck. Found on macOS 27:
// the idle time it reads stopped moving, so it said "afk" for six days
// running while the window in front kept changing, and every day came out
// empty. A day whose AFK watcher saw nobody at all, while windows changed
// in front of somebody, is read without it.

import type { AfkUse, TimelineSpan } from "../shared";

/** One window event: when it began (epoch ms), how long it lasted, what was in front. */
export interface WindowEvent {
  start: number;
  seconds: number;
  app: string;
  title: string;
}

const text = (value: unknown): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

/** A query's events as window events, in the order they began; one with no time or no start is skipped. */
export function windowEvents(answer: unknown): WindowEvent[] {
  if (!Array.isArray(answer)) return [];
  return answer
    .flatMap((raw: unknown) => {
      if (!raw || typeof raw !== "object") return [];
      const { timestamp, duration, data } = raw as { timestamp?: unknown; duration?: unknown; data?: unknown };
      const start = typeof timestamp === "string" ? Date.parse(timestamp) : Number.NaN;
      if (!Number.isFinite(start) || typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0) return [];
      const fields = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
      return [{ start, seconds: duration, app: text(fields.app) || "Unknown", title: text(fields.title) }];
    })
    .sort((a, b) => a.start - b.start);
}

const total = (events: WindowEvent[]) => events.reduce((sum, e) => sum + e.seconds, 0);

/** How many different windows somebody would have had to bring to the front for a day to count as worked without the AFK watcher. */
export const WINDOWS_FOR_SOMEBODY = 3;

/**
 * Which events a day counts, and why. `present` is null without an AFK
 * bucket. A stuck AFK watcher is one that saw nobody all day while at
 * least WINDOWS_FOR_SOMEBODY different windows came to the front — a
 * single window left open (a video, a lock screen) is no sign of anybody.
 */
export function countedEvents(window: WindowEvent[], present: WindowEvent[] | null): { events: WindowEvent[]; afk: AfkUse } {
  if (present === null) return { events: window, afk: "none" };
  if (total(present) > 0) return { events: present, afk: "used" };
  const windows = new Set(window.map((e) => JSON.stringify([e.app, e.title])));
  return windows.size >= WINDOWS_FOR_SOMEBODY ? { events: window, afk: "stuck" } : { events: present, afk: "used" };
}

/** Two pieces of the same app this close together are one span on the timeline. */
export const SPAN_GAP_MS = 60_000;

/**
 * The timeline: the counted events joined into spans of one app each, in
 * order. A span is named by the title its app had in front the longest.
 */
export function timelineOf(events: WindowEvent[]): TimelineSpan[] {
  const spans: (TimelineSpan & { best: number })[] = [];
  for (const e of events) {
    const end = e.start + e.seconds * 1000;
    const last = spans.at(-1);
    if (last && last.app === e.app && e.start - last.end <= SPAN_GAP_MS) {
      last.end = Math.max(last.end, end);
      if (e.seconds > last.best) {
        last.best = e.seconds;
        last.title = e.title;
      }
    } else {
      spans.push({ start: e.start, end, app: e.app, title: e.title, best: e.seconds });
    }
  }
  return spans.map(({ best: _best, ...span }) => span);
}
