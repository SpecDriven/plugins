// What both halves agree on: a day's name, how a length of time reads, and
// the shapes the routes answer with. Nothing here touches the network, the
// disk or the page.

/** A day as the routes and the urls name it: `2026-12-12`, in this computer's time zone. */
export type Day = string;

/** Whether the text names a real day (`2026-02-30` does not). */
export function isDay(text: string): text is Day {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
}

const two = (n: number) => String(n).padStart(2, "0");

/** The day a moment falls on, here. */
export function dayOf(date: Date): Day {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Local midnight at the start of a day. */
export function dayStart(day: Day): Date {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/** The day `n` days later (earlier, for a negative `n`); the calendar's days, so a 23-hour day is still one. */
export function shiftDay(day: Day, n: number): Day {
  const start = dayStart(day);
  return dayOf(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n));
}

/** The days up to and including `last`, newest first. */
export function recentDays(last: Day, count: number): Day[] {
  return Array.from({ length: count }, (_, i) => shiftDay(last, -i));
}

/**
 * A length of time as the Tasks tab writes an estimate: `45s` under a
 * minute, then `12m`, `2h`, `1h 05m` — to the minute, since a day's
 * activity is not known more finely than that.
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0m";
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))}s`;
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${two(m)}m`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * How a day is named in the list: Today, Yesterday, then `Wed 9 Dec`, with
 * the year for a day of another one. Spelled here and not by the runtime's
 * locale data, so the server, the desktop app and the browser agree.
 */
export function dayLabel(day: Day, today: Day): string {
  if (day === today) return "Today";
  if (day === shiftDay(today, -1)) return "Yesterday";
  const date = dayStart(day);
  const year = day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${date.getFullYear()}`;
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}

// ---- What the routes answer ----

/** How an activity came to be linked: by the model, or by the person. */
export type LinkSource = "inferred" | "manual";

/** One activity's link as a day's report carries it. */
export interface LinkView {
  /** The task's file (`tasks/ship.md`), or null for "no task". */
  task: string | null;
  source: LinkSource;
  /** Why the model chose it, in its own few words. */
  reason?: string;
}

/** One window a person had in front of them, with the time it added up to that day. */
export interface ActivityRow {
  app: string;
  title: string;
  seconds: number;
  /** Absent while nobody, model or person, has said which task it was. */
  link?: LinkView;
}

/** A task as the picker offers it. */
export interface TaskOption {
  fileName: string;
  name: string;
  /** The project the task is in, by its name. */
  project?: string;
  done?: boolean;
}

/** The time a day's linked activities add up to for one task. */
export interface TaskTotal {
  fileName: string;
  name: string;
  project?: string;
  done?: boolean;
  /** The task's estimate in minutes, when it carries one. */
  estimate?: number;
  seconds: number;
  /** How many activities are linked to it. */
  activities: number;
  /** The link names a task the Tasks tab no longer lists (renamed, deleted). */
  missing?: boolean;
}

/** One stretch of the day with one app in front, as the timeline draws it. */
export interface TimelineSpan {
  /** Epoch milliseconds. */
  start: number;
  end: number;
  app: string;
  /** The title the app had in front the longest in the stretch. */
  title: string;
}

/**
 * How the AFK watcher was used for a day. `used`: time away from the
 * keyboard is left out. `none`: there is no AFK watcher, so it counts.
 * `stuck`: it saw nobody all day while windows changed, so it was left out
 * and only the lock screen is not counted.
 */
export type AfkUse = "used" | "none" | "stuck";

export interface DayReport {
  day: Day;
  /** Seconds at the computer that day, away-from-keyboard time left out. */
  total: number;
  /** The counted time, in order, joined into one span per app. */
  timeline: TimelineSpan[];
  afk: AfkUse;
  /** The activities long enough to list, longest first. */
  activities: ActivityRow[];
  /** What was too short to list: never sent to the model, counted as not linked. */
  short: { count: number; seconds: number };
  /** Time per task, longest first. */
  tasks: TaskTotal[];
  /** Seconds linked to a task. */
  linked: number;
  /** Listed activities nobody has decided on yet. */
  pending: number;
  /** The tasks an activity can be linked to; empty while Tasks is off or holds none. */
  taskList: TaskOption[];
  /** Whether the Tasks plugin answered: off, its routes are not there. */
  tasksOn: boolean;
}

/** What one "Link to tasks" step answers: the day as it stands, and how much is left. */
export interface InferStep {
  report: DayReport;
  /** Activities the model decided in this step. */
  decided: number;
  /** The model that answered; absent when there was nothing to ask. */
  model?: string;
}

export interface ServiceState {
  url: string;
  ok: boolean;
  /** Why not, when not. */
  error?: string;
}

export interface Status {
  activityWatch: ServiceState & { version?: string; hostname?: string; windowBucket?: string; afkBucket?: string };
  lmStudio: ServiceState & { models: string[]; model?: string };
}

/** The plugin's settings as the form shows them. */
export interface TimeSettings {
  activityWatchUrl: string;
  lmStudioUrl: string;
  /** The model's id in LM Studio; empty for whichever is loaded. */
  model: string;
  /** Activities shorter than this in a day are not listed. */
  minSeconds: number;
}

export const DEFAULT_SETTINGS: TimeSettings = {
  activityWatchUrl: "http://localhost:5600",
  lmStudioUrl: "http://localhost:1234",
  model: "",
  minSeconds: 60,
};

export const MAX_MIN_SECONDS = 3600;

// ---- Installing ActivityWatch, and checking that it records ----

/**
 * Where an install the plugin started stands: the installer is being
 * downloaded, put in place, started — and `started` once ActivityWatch (on
 * macOS) or its installer (on Windows) is open, which is where checking
 * that it records takes over.
 */
export type InstallPhase = "idle" | "downloading" | "installing" | "starting" | "started" | "failed";

export const INSTALL_BUSY: readonly InstallPhase[] = ["downloading", "installing", "starting"];

/** What the plugin can do about an ActivityWatch that is not there, and the install under way. */
export interface InstallView {
  /** Whether the plugin installs ActivityWatch on this kind of computer. */
  supported: boolean;
  /** The ActivityWatch release the plugin installs. */
  version: string;
  /** The release's page: where to get it by hand. */
  page: string;
  /** The installer's file name and size, where there is one for this computer. */
  file?: string;
  sizeBytes?: number;
  /** `app`: the app is put in Applications and started. `installer`: ActivityWatch's own installer is opened. */
  kind?: "app" | "installer";
  /** An ActivityWatch found on this computer: it is started rather than installed again. */
  installed?: string;
  phase: InstallPhase;
  receivedBytes?: number;
  totalBytes?: number;
  /** Why the install stopped, when it failed. */
  error?: string;
}

export type CheckId = "server" | "window" | "afk" | "recording" | "titles" | "present";

/** One thing that has to hold for a day to be readable. */
export interface Check {
  id: CheckId;
  /** Null: not looked at, because an earlier check has to pass first. */
  ok: boolean | null;
  /** What was found, as a sentence. */
  label: string;
  /** What to do about it, when it did not pass. */
  hint?: string;
}

/** Whether ActivityWatch is installed, running and recording what the plugin reads. */
export interface Validation {
  ok: boolean;
  checks: Check[];
}

/** A file's size as a download's progress reads: `64 MB`. */
export function formatMegabytes(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}
