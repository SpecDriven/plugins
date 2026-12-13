// A day's activities: what ActivityWatch's window watcher saw, one row per
// app and window title with the time it added up to. Pure — the reading is
// activitywatch.ts's.

export interface Activity {
  app: string;
  title: string;
  seconds: number;
}

/** What names an activity within a day: its app and its title, exactly. */
export const activityKey = (a: Pick<Activity, "app" | "title">): string => JSON.stringify([a.app, a.title]);

/** The most activities a day lists; a day with more keeps its longest. */
export const MAX_LISTED = 200;

const text = (value: unknown): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

/**
 * The events a query answered as activities, longest first. An event with
 * no time or no shape is skipped; two that name the same app and title
 * (titles that differ only in whitespace, say) are one.
 */
export function activitiesOf(events: unknown): Activity[] {
  if (!Array.isArray(events)) return [];
  const byKey = new Map<string, Activity>();
  for (const event of events) {
    if (!event || typeof event !== "object") continue;
    const { duration, data } = event as { duration?: unknown; data?: unknown };
    if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0) continue;
    const fields = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
    const activity = { app: text(fields.app) || "Unknown", title: text(fields.title), seconds: duration };
    const key = activityKey(activity);
    const known = byKey.get(key);
    if (known) known.seconds += duration;
    else byKey.set(key, activity);
  }
  return [...byKey.values()].sort((a, b) => b.seconds - a.seconds || a.app.localeCompare(b.app) || a.title.localeCompare(b.title));
}

export interface Listed {
  /** Long enough to list, longest first, at most MAX_LISTED. */
  listed: Activity[];
  /** The rest: how many, and their time together. */
  short: { count: number; seconds: number };
  /** Every activity's time together. */
  total: number;
}

/** Split a day's activities into those worth a row and the short rest. */
export function listActivities(activities: Activity[], minSeconds: number): Listed {
  const long = activities.filter((a) => a.seconds >= minSeconds);
  const listed = long.slice(0, MAX_LISTED);
  const total = activities.reduce((sum, a) => sum + a.seconds, 0);
  const listedSeconds = listed.reduce((sum, a) => sum + a.seconds, 0);
  return {
    listed,
    short: { count: activities.length - listed.length, seconds: Math.max(0, total - listedSeconds) },
    total,
  };
}
