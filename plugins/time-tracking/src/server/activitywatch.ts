// ActivityWatch (https://github.com/ActivityWatch/activitywatch) as this
// plugin reads it: the server on this computer, its REST API under /api/0.
//
//   GET  /api/0/info        the server's version and this computer's name
//   GET  /api/0/buckets/    the watchers' buckets, by id
//   POST /api/0/query/      a query over a time period
//
// Only read: the window watcher's bucket (which app and window title were
// in front) and the AFK watcher's (whether anyone was at the keyboard).
// Nothing is ever written to ActivityWatch.

import { dayStart, shiftDay, type Day } from "../shared";
import { activitiesOf, type Activity } from "./activities";
import { UpstreamError, fetchJson } from "./http";

const INFO_TIMEOUT_MS = 4000;
const QUERY_TIMEOUT_MS = 30_000;

export interface AwBucket {
  id: string;
  type: string;
  client: string;
  hostname: string;
}

export interface AwSource {
  version?: string;
  hostname?: string;
  /** The window watcher's bucket; without one there is nothing to read. */
  window: string | null;
  /** The AFK watcher's bucket; without one, time away counts too. */
  afk: string | null;
}

const WINDOW_TYPE = "currentwindow";
const AFK_TYPE = "afkstatus";

/**
 * The bucket of a type to read: this computer's when the server holds
 * other computers' too (a synced server does), ActivityWatch's own watcher
 * before another program's, and the first by id after that.
 */
export function pickBucket(buckets: AwBucket[], type: string, hostname: string | undefined): string | null {
  const own = (b: AwBucket) => (hostname && b.hostname === hostname ? 0 : 1);
  const official = (b: AwBucket) => (b.client.startsWith("aw-watcher-") ? 0 : 1);
  const [first] = buckets
    .filter((b) => b.type === type)
    .sort((a, b) => own(a) - own(b) || official(a) - official(b) || a.id.localeCompare(b.id));
  return first?.id ?? null;
}

function bucketsOf(answer: unknown): AwBucket[] {
  if (!answer || typeof answer !== "object") return [];
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return Object.entries(answer as Record<string, unknown>).flatMap(([id, raw]) => {
    if (!raw || typeof raw !== "object") return [];
    const b = raw as Record<string, unknown>;
    return [{ id: text(b.id) || id, type: text(b.type), client: text(b.client), hostname: text(b.hostname) }];
  });
}

/** The server and the two buckets a day is read from. */
export async function awSource(base: string): Promise<AwSource> {
  const info = (await fetchJson("ActivityWatch", `${base}/api/0/info`, { timeoutMs: INFO_TIMEOUT_MS })) as {
    version?: unknown;
    hostname?: unknown;
  } | null;
  const hostname = typeof info?.hostname === "string" ? info.hostname : undefined;
  const buckets = bucketsOf(await fetchJson("ActivityWatch", `${base}/api/0/buckets/`, { timeoutMs: INFO_TIMEOUT_MS }));
  return {
    ...(typeof info?.version === "string" ? { version: info.version } : {}),
    ...(hostname ? { hostname } : {}),
    window: pickBucket(buckets, WINDOW_TYPE, hostname),
    afk: pickBucket(buckets, AFK_TYPE, hostname),
  };
}

/**
 * The query for a day's activities: the window events, cut to the time
 * somebody was at the keyboard when an AFK bucket says when that was, then
 * added up per app and title. `flood` closes the small gaps between a
 * watcher's heartbeats, as ActivityWatch's own views do.
 */
export function dayQuery(window: string, afk: string | null): string[] {
  const id = (bucket: string) => JSON.stringify(bucket);
  return [
    `events = flood(query_bucket(${id(window)}));`,
    ...(afk
      ? [
          `not_afk = flood(query_bucket(${id(afk)}));`,
          `not_afk = filter_keyvals(not_afk, "status", ["not-afk"]);`,
          `events = filter_period_intersect(events, not_afk);`,
        ]
      : []),
    `events = merge_events_by_keys(events, ["app", "title"]);`,
    `RETURN = sort_by_duration(events);`,
  ];
}

/** A day as the query's time period: this computer's midnight to its next, as instants. */
export function dayPeriod(day: Day): string {
  return `${dayStart(day).toISOString()}/${dayStart(shiftDay(day, 1)).toISOString()}`;
}

/** A day's activities, longest first; none when the day holds no events. */
export async function awDay(base: string, source: AwSource, day: Day): Promise<Activity[]> {
  if (!source.window) {
    throw new UpstreamError(
      "ActivityWatch has no window watcher bucket yet. Start aw-watcher-window (it comes with ActivityWatch) and give it a minute.",
    );
  }
  const answer = await fetchJson("ActivityWatch", `${base}/api/0/query/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timeperiods: [dayPeriod(day)], query: dayQuery(source.window, source.afk) }),
    timeoutMs: QUERY_TIMEOUT_MS,
  });
  // One result per time period; one period was asked.
  return activitiesOf(Array.isArray(answer) ? answer[0] : null);
}
