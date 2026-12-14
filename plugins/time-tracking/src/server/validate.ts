// Whether ActivityWatch is there and records what the plugin reads — what
// the tab checks at the end of an install it started, and whenever asked.
// Six things, each needing the ones before it:
//
//   server     /api/0/info answers at the address in Settings
//   window     the window watcher has a bucket for this computer
//   afk        so has the AFK watcher
//   recording  the window bucket's newest event is a few minutes old at most
//   titles     those events carry window titles, not only app names
//   present    the AFK watcher saw somebody at the keyboard in that time
//
// Titles are what macOS withholds until ActivityWatch has the
// Accessibility permission — and titles are most of what the model goes on.
// The last was found installing it for real: an AFK watcher that sees
// nobody leaves every day empty, since time away is left out of a day.
// Only read: GET /api/0/buckets/<id>/events?limit=N, newest events.

import type { Check, Validation } from "../shared";
import { LOCK_SCREEN_APPS, awSource, type AwSource } from "./activitywatch";
import { fetchJson } from "./http";
import { WINDOWS_FOR_SOMEBODY } from "./timeline";

/** How old the newest window event may be for ActivityWatch to count as recording. */
export const RECENT_MS = 3 * 60_000;

const EVENTS_READ = 20;
const EVENTS_TIMEOUT_MS = 4000;

const ACCESSIBILITY = "System Settings → Privacy & Security → Accessibility";

interface WindowEvent {
  /** When the event ended, in epoch milliseconds. */
  end: number;
  title: string;
  app: string;
  /** The AFK watcher's word for the stretch: `not-afk` or `afk`. */
  status: string;
}

function eventsOf(answer: unknown): WindowEvent[] {
  if (!Array.isArray(answer)) return [];
  return answer.flatMap((raw: unknown) => {
    if (!raw || typeof raw !== "object") return [];
    const e = raw as { timestamp?: unknown; duration?: unknown; data?: { title?: unknown; app?: unknown; status?: unknown } | null };
    const start = typeof e.timestamp === "string" ? Date.parse(e.timestamp) : Number.NaN;
    if (!Number.isFinite(start)) return [];
    const seconds = typeof e.duration === "number" && Number.isFinite(e.duration) ? e.duration : 0;
    return [
      {
        end: start + seconds * 1000,
        title: typeof e.data?.title === "string" ? e.data.title.trim() : "",
        app: typeof e.data?.app === "string" ? e.data.app : "",
        status: typeof e.data?.status === "string" ? e.data.status : "",
      },
    ];
  });
}

/** How long ago, to the nearest thing worth saying. */
function ago(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 90) return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`;
}

const waiting = (id: Check["id"], label: string): Check => ({ id, ok: null, label });

export interface ValidateOptions {
  now?: number;
  platform?: string;
}

/** Look at the ActivityWatch at `base`; never throws — what is wrong is the answer. */
export async function validate(base: string, options: ValidateOptions = {}): Promise<Validation> {
  const now = options.now ?? Date.now();
  const mac = (options.platform ?? process.platform) === "darwin";
  const rest: Check[] = [
    waiting("window", "The window watcher"),
    waiting("afk", "The AFK watcher"),
    waiting("recording", "Recording"),
    waiting("titles", "Window titles"),
    waiting("present", "Somebody at the keyboard"),
  ];

  let source: AwSource;
  try {
    source = await awSource(base);
  } catch (e) {
    return { ok: false, checks: [{ id: "server", ok: false, label: (e as Error).message }, ...rest] };
  }
  const checks: Check[] = [
    {
      id: "server",
      ok: true,
      label: `ActivityWatch${source.version ? ` ${source.version}` : ""} is answering at ${base}${source.hostname ? `, on ${source.hostname}` : ""}.`,
    },
    source.window
      ? { id: "window", ok: true, label: `The window watcher is there (${source.window}).` }
      : {
          id: "window",
          ok: false,
          label: "The window watcher has no bucket yet.",
          hint: `It starts with ActivityWatch and shows up within a minute.${mac ? ` On macOS it needs the Accessibility permission: ${ACCESSIBILITY}.` : ""}`,
        },
    source.afk
      ? { id: "afk", ok: true, label: `The AFK watcher is there (${source.afk}).` }
      : {
          id: "afk",
          ok: false,
          label: "The AFK watcher has no bucket yet.",
          hint: "It starts with ActivityWatch too. Without it, time away from the keyboard counts as time on a window.",
        },
  ];

  if (!source.window) {
    checks.push(...rest.slice(2));
    return { ok: false, checks };
  }

  const newestIn = async (bucket: string) =>
    eventsOf(
      await fetchJson("ActivityWatch", `${base}/api/0/buckets/${encodeURIComponent(bucket)}/events?limit=${EVENTS_READ}`, {
        timeoutMs: EVENTS_TIMEOUT_MS,
      }),
    );

  let events: WindowEvent[];
  try {
    events = await newestIn(source.window);
  } catch (e) {
    checks.push({ id: "recording", ok: false, label: (e as Error).message }, ...rest.slice(3));
    return { ok: false, checks };
  }

  const newest = events.reduce((latest, e) => Math.max(latest, e.end), Number.NEGATIVE_INFINITY);
  if (events.length === 0) {
    checks.push(
      { id: "recording", ok: false, label: "No window has been recorded yet.", hint: "Give it a minute, with a window in front." },
      ...rest.slice(3),
    );
    return { ok: false, checks };
  }
  const age = now - newest;
  checks.push(
    age <= RECENT_MS
      ? { id: "recording", ok: true, label: `The window in front was recorded ${ago(age)}.` }
      : {
          id: "recording",
          ok: false,
          label: `The last window was recorded ${ago(age)}, and nothing since.`,
          hint: "The window watcher has stopped. Restart ActivityWatch.",
        },
  );
  checks.push(
    events.some((e) => e.title)
      ? { id: "titles", ok: true, label: "Window titles are recorded." }
      : {
          id: "titles",
          ok: false,
          label: "Windows are recorded without their titles.",
          hint: mac
            ? `Give ActivityWatch the Accessibility permission (${ACCESSIBILITY}), then restart it. Titles are most of what the model goes on.`
            : "Titles are most of what the model goes on. See ActivityWatch's own page for what its window watcher needs on this system.",
        },
  );
  checks.push(source.afk ? await presence(source.afk) : rest[4]!);
  return { ok: checks.every((c) => c.ok === true), checks };

  /** Whether the AFK watcher saw somebody lately: without that, a day's time is all "away" and none of it counts. */
  async function presence(bucket: string): Promise<Check> {
    let stretches: WindowEvent[];
    try {
      stretches = await newestIn(bucket);
    } catch (e) {
      return { id: "present", ok: false, label: (e as Error).message };
    }
    const seen = stretches.filter((e) => e.status === "not-afk").reduce((latest, e) => Math.max(latest, e.end), Number.NEGATIVE_INFINITY);
    if (now - seen <= RECENT_MS) return { id: "present", ok: true, label: `Somebody was seen at the keyboard ${ago(now - seen)}.` };
    // Nobody seen, yet the window in front keeps changing: the AFK watcher is stuck, and a day is read without it (timeline.ts).
    const windows = new Set(events.filter((e) => e.title && !LOCK_SCREEN_APPS.includes(e.app)).map((e) => JSON.stringify([e.app, e.title])));
    if (age <= RECENT_MS && windows.size >= WINDOWS_FOR_SOMEBODY) {
      return {
        id: "present",
        ok: true,
        label: `The AFK watcher has seen nobody ${Number.isFinite(seen) ? `since ${ago(now - seen)}` : "yet"}, while the window in front keeps changing: it is stuck, so a day counts every window that was in front, except the lock screen.`,
      };
    }
    return {
      id: "present",
      ok: false,
      label: Number.isFinite(seen)
        ? `Nobody has been seen at the keyboard since ${ago(now - seen)}.`
        : "Nobody has been seen at the keyboard yet.",
      hint: `Time away from the keyboard is left out of a day, so the day stays empty until the AFK watcher sees a key or the mouse. Use the computer for a moment${
        mac ? `; if this does not change, look at ActivityWatch’s permissions under ${ACCESSIBILITY.replace(" → Accessibility", "")}` : ""
      }.`,
    };
  }
}
