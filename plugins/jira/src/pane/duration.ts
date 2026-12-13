// A worklog's time and day, as typed and as Jira takes them
// (specs/jira-integration/jira-pane.feature.md "Time is typed as hours and
// minutes"): "1h 30m", "90m", "1.5h" and a bare "1.5" are all an hour and a
// half. Days and weeks are refused — how long one is differs from one Jira
// to the next, and a worklog of the wrong length is worse than a second try.
// Pure, and shared by both halves: the form reads what is typed before it
// is sent, and the host half reads it again before Jira is asked.

/** The longest one worklog may be. */
export const LONGEST_WORKLOG_SECONDS = 24 * 60 * 60;

export type Read<T> = { ok: true; value: T } | { ok: false; error: string };

const HOURS = "h|hr|hrs|hour|hours";
const MINUTES = "m|min|mins|minute|minutes";
const PARTS = new RegExp(`^(?:(\\d+(?:[.,]\\d+)?)\\s*(?:${HOURS}))?\\s*(?:(\\d+)\\s*(?:${MINUTES}))?$`, "i");

/** A time as typed, in seconds — whole minutes — or why it cannot be read. */
export function readDuration(typed: string): Read<number> {
  const text = typed.trim();
  if (!text) return { ok: false, error: "Enter a time, like 1h 30m" };
  if (/\d\s*(d|day|days|w|wk|week|weeks)\b/i.test(text)) {
    return { ok: false, error: "Give the time in hours and minutes, like 6h — how long a day is differs from one Jira to the next" };
  }
  let minutes: number;
  if (/^\d+(?:[.,]\d+)?$/.test(text)) {
    // A bare number is hours.
    minutes = Number(text.replace(",", ".")) * 60;
  } else {
    const parts = PARTS.exec(text);
    if (!parts || (parts[1] === undefined && parts[2] === undefined)) {
      return { ok: false, error: `"${text}" is not a time — write it like 1h 30m, 90m or 1.5` };
    }
    minutes = Number((parts[1] ?? "0").replace(",", ".")) * 60 + Number(parts[2] ?? "0");
  }
  const seconds = Math.round(minutes) * 60;
  if (seconds <= 0) return { ok: false, error: "A worklog is at least a minute" };
  if (seconds > LONGEST_WORKLOG_SECONDS) return { ok: false, error: "One worklog is 24 hours at most" };
  return { ok: true, value: seconds };
}

/** Seconds as a time is said: "14h 30m", "45m", "2h". */
export function sayDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const two = (n: number) => String(n).padStart(2, "0");

/** A date as a form's day field holds it, in the device's own time zone. */
export function dayOf(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** A day as typed — `yyyy-mm-dd`, "today" or "yesterday" — as `yyyy-mm-dd`, or why it is none. */
export function readDay(typed: string, now: Date): Read<string> {
  const text = typed.trim().toLowerCase();
  if (!text || text === "today") return { ok: true, value: dayOf(now) };
  if (text === "yesterday") return { ok: true, value: dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) };
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (parts) {
    const [y, m, d] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
    const date = new Date(y, m - 1, d);
    // 2026-02-31 is no day: a Date would make it one in March.
    if (date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d) return { ok: true, value: text };
  }
  return { ok: false, error: `"${typed.trim()}" is not a day — write it like ${dayOf(now)}` };
}

/** The hour a worklog starts at when only its day was given. */
export const START_HOUR = 9;

/**
 * When a worklog on a day started, as Jira's REST API takes it:
 * `2026-12-11T09:00:00.000+0100`, at START_HOUR in the device's time zone
 * as it is on that day.
 */
export function startedOn(day: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const at = new Date(y, m - 1, d, START_HOUR);
  const offset = -at.getTimezoneOffset();
  const sign = offset < 0 ? "-" : "+";
  const zone = `${sign}${two(Math.floor(Math.abs(offset) / 60))}${two(Math.abs(offset) % 60)}`;
  return `${day}T${two(START_HOUR)}:00:00.000${zone}`;
}

/** The day a worklog started, from what Jira says of it; empty when that is no date. */
export function dayStarted(started: string): string {
  // Jira writes the zone without a colon, which a Date takes only with one.
  const at = new Date(started.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(at.getTime()) ? "" : dayOf(at);
}
