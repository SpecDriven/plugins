// specdriven-shim:@specdriven/host
var m = globalThis.__specdriven?.modules?.["@specdriven/host"];
if (!m)
  throw new Error("SpecDriven did not publish @specdriven/host for plugins");
var host_default = m.default ?? m;
var A = m.A;
var AgentError = m.AgentError;
var BODY_EXCERPT_CHARS = m.BODY_EXCERPT_CHARS;
var EFFORT_LEVELS = m.EFFORT_LEVELS;
var HOSTED_REFUSAL = m.HOSTED_REFUSAL;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
var QTEST_PROGRAM = m.QTEST_PROGRAM;
var agents = m.agents;
var bodyExcerpt = m.bodyExcerpt;
var commitAndPush = m.commitAndPush;
var createFeature = m.createFeature;
var createFileDoc = m.createFileDoc;
var escapeXml = m.escapeXml;
var failureAttributes = m.failureAttributes;
var fileDocDirRel = m.fileDocDirRel;
var fileExists = m.fileExists;
var getLogger = m.getLogger;
var hasFileDoc = m.hasFileDoc;
var htmlToMarkdown = m.htmlToMarkdown;
var isDemoMode = m.isDemoMode;
var isHostedMode = m.isHostedMode;
var isJiraIssueKey = m.isJiraIssueKey;
var isPauseSeconds = m.isPauseSeconds;
var isPublishScope = m.isPublishScope;
var jiraIssueUrl = m.jiraIssueUrl;
var json = m.json;
var jsonlReader = m.jsonlReader;
var listFileDocs = m.listFileDocs;
var loadFileDoc = m.loadFileDoc;
var moduleIdFromUrl = m.moduleIdFromUrl;
var moduleWebUrl = m.moduleWebUrl;
var newFileDoc = m.newFileDoc;
var normalizeEffort = m.normalizeEffort;
var normalizeJiraBase = m.normalizeJiraBase;
var normalizeModel = m.normalizeModel;
var normalizePermissionMode = m.normalizePermissionMode;
var normalizeQtestBase = m.normalizeQtestBase;
var onQtestBase = m.onQtestBase;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var parseModuleUrl = m.parseModuleUrl;
var pauseBefore = m.pauseBefore;
var readFeatureView = m.readFeatureView;
var readTextFile = m.readTextFile;
var removeAndPush = m.removeAndPush;
var removeFileDoc = m.removeFileDoc;
var requirementWebUrl = m.requirementWebUrl;
var run = m.run;
var sameJiraBase = m.sameJiraBase;
var sameQtestBase = m.sameQtestBase;
var saveFeature = m.saveFeature;
var saveFileDoc = m.saveFileDoc;
var saveQtestModule = m.saveQtestModule;
var scenarioAnchorUrl = m.scenarioAnchorUrl;
var scenarioNumbers = m.scenarioNumbers;
var serializeFeature = m.serializeFeature;
var sessionWorkDir = m.sessionWorkDir;
var siteTokens = m.siteTokens;
var slugify = m.slugify;
var testCaseIdFromUrl = m.testCaseIdFromUrl;
var testCaseWebUrl = m.testCaseWebUrl;
var titleFromFileName = m.titleFromFileName;
var which = m.which;
var withSpan = m.withSpan;
var writeTextFile = m.writeTextFile;

// plugins/time-tracking/src/shared.ts
function isDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m)
    return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
}
var two = (n) => String(n).padStart(2, "0");
function dayOf(date) {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
function dayStart(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function shiftDay(day, n) {
  const start = dayStart(day);
  return dayOf(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n));
}
function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0)
    return "0m";
  if (seconds < 60)
    return `${Math.max(1, Math.round(seconds))}s`;
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0)
    return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${two(m)}m`;
}
var DEFAULT_SETTINGS = {
  activityWatchUrl: "http://localhost:5600",
  lmStudioUrl: "http://localhost:1234",
  model: "",
  minSeconds: 60
};
var MAX_MIN_SECONDS = 3600;

// plugins/time-tracking/src/server/activities.ts
var activityKey = (a) => JSON.stringify([a.app, a.title]);
var MAX_LISTED = 200;
var text = (value) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
function activitiesOf(events) {
  if (!Array.isArray(events))
    return [];
  const byKey = new Map;
  for (const event of events) {
    if (!event || typeof event !== "object")
      continue;
    const { duration, data } = event;
    if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0)
      continue;
    const fields = data && typeof data === "object" ? data : {};
    const activity = { app: text(fields.app) || "Unknown", title: text(fields.title), seconds: duration };
    const key = activityKey(activity);
    const known = byKey.get(key);
    if (known)
      known.seconds += duration;
    else
      byKey.set(key, activity);
  }
  return [...byKey.values()].sort((a, b) => b.seconds - a.seconds || a.app.localeCompare(b.app) || a.title.localeCompare(b.title));
}
function listActivities(activities, minSeconds) {
  const long = activities.filter((a) => a.seconds >= minSeconds);
  const listed = long.slice(0, MAX_LISTED);
  const total = activities.reduce((sum, a) => sum + a.seconds, 0);
  const listedSeconds = listed.reduce((sum, a) => sum + a.seconds, 0);
  return {
    listed,
    short: { count: activities.length - listed.length, seconds: Math.max(0, total - listedSeconds) },
    total
  };
}

// plugins/time-tracking/src/server/http.ts
class UpstreamError extends Error {
}
async function fetchJson(name, url, init) {
  const { timeoutMs, ...rest } = init;
  const origin = new URL(url).origin;
  let res;
  try {
    res = await fetch(url, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    const timedOut = e.name === "TimeoutError";
    throw new UpstreamError(timedOut ? `${name} did not answer within ${Math.round(timeoutMs / 1000)} seconds (${origin}).` : `${name} is not answering at ${origin}. Is it running?`);
  }
  const body = await res.text();
  if (!res.ok) {
    throw new UpstreamError(`${name} answered ${res.status}${body.trim() ? `: ${errorText(body)}` : ""}`);
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new UpstreamError(`${name} answered something that is not JSON (${origin}). Is the address right?`);
  }
}
function errorText(body) {
  try {
    const parsed = JSON.parse(body);
    const error = parsed.error;
    const said = typeof error === "string" ? error : typeof error?.message === "string" ? error.message : typeof parsed.message === "string" ? parsed.message : "";
    if (said)
      return said.slice(0, 300);
  } catch {}
  return body.trim().slice(0, 300);
}

// plugins/time-tracking/src/server/timeline.ts
var text2 = (value) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
function windowEvents(answer) {
  if (!Array.isArray(answer))
    return [];
  return answer.flatMap((raw) => {
    if (!raw || typeof raw !== "object")
      return [];
    const { timestamp, duration, data } = raw;
    const start = typeof timestamp === "string" ? Date.parse(timestamp) : Number.NaN;
    if (!Number.isFinite(start) || typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0)
      return [];
    const fields = data && typeof data === "object" ? data : {};
    return [{ start, seconds: duration, app: text2(fields.app) || "Unknown", title: text2(fields.title) }];
  }).sort((a, b) => a.start - b.start);
}
var total = (events) => events.reduce((sum, e) => sum + e.seconds, 0);
var WINDOWS_FOR_SOMEBODY = 3;
function countedEvents(window, present) {
  if (present === null)
    return { events: window, afk: "none" };
  if (total(present) > 0)
    return { events: present, afk: "used" };
  const windows = new Set(window.map((e) => JSON.stringify([e.app, e.title])));
  return windows.size >= WINDOWS_FOR_SOMEBODY ? { events: window, afk: "stuck" } : { events: present, afk: "used" };
}
var SPAN_GAP_MS = 60000;
function timelineOf(events) {
  const spans = [];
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

// plugins/time-tracking/src/server/activitywatch.ts
var INFO_TIMEOUT_MS = 4000;
var QUERY_TIMEOUT_MS = 30000;
var WINDOW_TYPE = "currentwindow";
var AFK_TYPE = "afkstatus";
function pickBucket(buckets, type, hostname) {
  const own = (b) => hostname && b.hostname === hostname ? 0 : 1;
  const official = (b) => b.client.startsWith("aw-watcher-") ? 0 : 1;
  const [first] = buckets.filter((b) => b.type === type).sort((a, b) => own(a) - own(b) || official(a) - official(b) || a.id.localeCompare(b.id));
  return first?.id ?? null;
}
function bucketsOf(answer) {
  if (!answer || typeof answer !== "object")
    return [];
  const text = (v) => typeof v === "string" ? v : "";
  return Object.entries(answer).flatMap(([id, raw]) => {
    if (!raw || typeof raw !== "object")
      return [];
    const b = raw;
    return [{ id: text(b.id) || id, type: text(b.type), client: text(b.client), hostname: text(b.hostname) }];
  });
}
async function awSource(base) {
  const info = await fetchJson("ActivityWatch", `${base}/api/0/info`, { timeoutMs: INFO_TIMEOUT_MS });
  const hostname = typeof info?.hostname === "string" ? info.hostname : undefined;
  const buckets = bucketsOf(await fetchJson("ActivityWatch", `${base}/api/0/buckets/`, { timeoutMs: INFO_TIMEOUT_MS }));
  return {
    ...typeof info?.version === "string" ? { version: info.version } : {},
    ...hostname ? { hostname } : {},
    window: pickBucket(buckets, WINDOW_TYPE, hostname),
    afk: pickBucket(buckets, AFK_TYPE, hostname)
  };
}
var LOCK_SCREEN_APPS = ["loginwindow", "LockApp.exe"];
function dayQuery(window, afk) {
  const id = (bucket) => JSON.stringify(bucket);
  return [
    `window = flood(query_bucket(${id(window)}));`,
    `window = exclude_keyvals(window, "app", ${JSON.stringify(LOCK_SCREEN_APPS)});`,
    ...afk ? [
      `not_afk = flood(query_bucket(${id(afk)}));`,
      `not_afk = filter_keyvals(not_afk, "status", ["not-afk"]);`,
      `present = filter_period_intersect(window, not_afk);`,
      `RETURN = {"window": sort_by_timestamp(window), "present": sort_by_timestamp(present)};`
    ] : [`RETURN = {"window": sort_by_timestamp(window)};`]
  ];
}
function dayPeriod(day) {
  return `${dayStart(day).toISOString()}/${dayStart(shiftDay(day, 1)).toISOString()}`;
}
async function awDay(base, source, day) {
  if (!source.window) {
    throw new UpstreamError("ActivityWatch has no window watcher bucket yet. Start aw-watcher-window (it comes with ActivityWatch) and give it a minute.");
  }
  const answer = await fetchJson("ActivityWatch", `${base}/api/0/query/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timeperiods: [dayPeriod(day)], query: dayQuery(source.window, source.afk) }),
    timeoutMs: QUERY_TIMEOUT_MS
  });
  const result = Array.isArray(answer) ? answer[0] : null;
  const window = windowEvents(result?.window);
  const present = source.afk ? windowEvents(result?.present) : null;
  const { events, afk } = countedEvents(window, present);
  return {
    activities: activitiesOf(events.map((e) => ({ duration: e.seconds, data: { app: e.app, title: e.title } }))),
    timeline: timelineOf(events),
    afk
  };
}

// plugins/time-tracking/src/server/infer.ts
var BATCH_SIZE = 12;
var MAX_TASKS = 80;
var TASK_TEXT_BUDGET = 6000;
var MAX_EXCERPT = 200;
var MAX_TITLE = 160;
var MAX_EXAMPLES = 8;
var MAX_REASON = 200;
var NONE = "none";
function tasksForPrompt(tasks) {
  return [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)].slice(0, MAX_TASKS);
}
var clip = (text, max) => text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
var SYSTEM = [
  "You work out which task a person was working on from what was on their screen.",
  "You are given their tasks and a list of activities: the app that was in front, its window title, and how long it was there that day.",
  "For each activity, decide which one task it was most likely work on.",
  "",
  "How to decide:",
  "- Look for a relationship between the window title and a task: the same project, repository, file, document, ticket number, site, person or subject.",
  "- Reading about something a task's name or text mentions is work on that task: documentation, a search or an article about a tool, library, API or product the task names.",
  "- An app alone is not a relationship. A browser, an editor or a terminal belongs to a task only when its title points at that task.",
  `- Answer "${NONE}" when nothing in the activity points at a task: general browsing, chat, mail, music, system windows, an empty title. A wrong link is worse than no link.`,
  "- A done task can still be the answer: it may have been finished that day.",
  "- Give your reason first, in at most 12 words: what in the title relates to the task's subject. Write it for the person, in the task's own words; never mention an id like T1 or A1. Then the task.",
  "Answer every activity exactly once."
].join(`
`);
function taskLine(id, task, excerpt) {
  const tags = [task.project ? `project: ${task.project}` : "", task.done ? "done" : ""].filter(Boolean).join(", ");
  const text = excerpt > 0 && task.excerpt ? ` — ${clip(task.excerpt, excerpt)}` : "";
  return `${id}: ${task.name}${tags ? ` (${tags})` : ""}${text}`;
}
var activityLine = (a) => `${a.app} | ${a.title ? clip(a.title, MAX_TITLE) : "(no title)"}`;
function buildPrompt(tasks, batch, examples = []) {
  const listed = tasksForPrompt(tasks);
  const taskIds = new Map(listed.map((task, i) => [`T${i + 1}`, task]));
  const activityIds = new Map(batch.map((activity, i) => [`A${i + 1}`, activity]));
  const idOfTask = new Map([...taskIds].map(([id, task]) => [task.fileName, id]));
  const names = listed.reduce((sum, t) => sum + t.name.length + (t.project?.length ?? 0) + 12, 0);
  const excerpt = Math.max(0, Math.min(MAX_EXCERPT, Math.floor((TASK_TEXT_BUDGET - names) / Math.max(1, listed.length))));
  const shown = examples.filter((e) => e.task === null || idOfTask.has(e.task)).slice(0, MAX_EXAMPLES).map((e) => `${activityLine(e.activity)} -> ${e.task === null ? NONE : idOfTask.get(e.task)}`);
  const user = [
    "Tasks:",
    ...[...taskIds].map(([id, task]) => taskLine(id, task, excerpt < 24 ? 0 : excerpt)),
    "",
    ...shown.length ? ["The person already linked these activities themselves. Follow their lead for similar ones:", ...shown, ""] : [],
    "Activities (app | window title | time that day):",
    ...[...activityIds].map(([id, a]) => `${id}: ${activityLine(a)} | ${formatDuration(a.seconds)}`)
  ].join(`
`);
  const messages = [
    { role: "system", content: SYSTEM },
    { role: "user", content: user }
  ];
  const schema = {
    type: "object",
    properties: {
      links: {
        type: "array",
        minItems: batch.length,
        maxItems: batch.length,
        items: {
          type: "object",
          properties: {
            activity: { type: "string", enum: [...activityIds.keys()] },
            reason: { type: "string" },
            task: { type: "string", enum: [...taskIds.keys(), NONE] }
          },
          required: ["activity", "reason", "task"],
          additionalProperties: false
        }
      }
    },
    required: ["links"],
    additionalProperties: false
  };
  return {
    request: { messages, schemaName: "activity_task_links", schema, maxTokens: 90 * batch.length + 200 },
    activities: activityIds,
    tasks: taskIds
  };
}
function plainReason(prompt, reason) {
  return reason.replace(/\b([TA])(\d+)\b/g, (id) => {
    const task = prompt.tasks.get(id);
    if (task)
      return `“${task.name}”`;
    const activity = prompt.activities.get(id);
    return activity ? `“${activity.title || activity.app}”` : id;
  }).replace(/\s+/g, " ").trim();
}
function readAnswer(prompt, answer) {
  const decisions = new Map;
  const links = answer?.links;
  for (const raw of Array.isArray(links) ? links : []) {
    const link = raw && typeof raw === "object" ? raw : {};
    const activity = typeof link.activity === "string" ? prompt.activities.get(link.activity.trim()) : undefined;
    if (!activity)
      continue;
    const key = activityKey(activity);
    if (decisions.has(key))
      continue;
    const id = typeof link.task === "string" ? link.task.trim() : "";
    const task = prompt.tasks.get(id);
    const reason = typeof link.reason === "string" ? clip(plainReason(prompt, link.reason), MAX_REASON) : "";
    decisions.set(key, { task: task ? task.fileName : null, ...reason && (task || id === NONE) ? { reason } : {} });
  }
  for (const activity of prompt.activities.values()) {
    const key = activityKey(activity);
    if (!decisions.has(key))
      decisions.set(key, { task: null });
  }
  return decisions;
}
async function inferBatch(ask, tasks, batch, examples = []) {
  const prompt = buildPrompt(tasks, batch, examples);
  return readAnswer(prompt, await ask(prompt.request));
}

// plugins/time-tracking/src/server/install.ts
import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { access, mkdir as mkdir2, mkdtemp, open, readdir, rename as rename2, rm, rmdir } from "node:fs/promises";
import { homedir as homedir2, tmpdir } from "node:os";
import { join as join2 } from "node:path";
// plugins/time-tracking/src/server/activitywatch-release.json
var activitywatch_release_default = {
  version: "0.14.3",
  tag: "v0.14.3",
  files: {
    "darwin-arm64": {
      name: "activitywatch-v0.14.3-macos-arm64.dmg",
      size: 67250584,
      sha256: "5462f3b90f9e1c0352061888d5f041029abb2ccfbe05e42c6dc63d91ff26bd4a"
    },
    "darwin-x64": {
      name: "activitywatch-v0.14.3-macos-x86_64.dmg",
      size: 73139758,
      sha256: "6560ab224e21f004cc8b1b9cf0db523810cf00477a04aab9d5baf831076d18fe"
    },
    "win32-x64": {
      name: "activitywatch-v0.14.3-windows-x86_64-setup.exe",
      size: 84463590,
      sha256: "6ce8b3d3b0e5a143047d56489c56423d234b90a41681f3a42724902a7e9653c1"
    }
  }
};

// plugins/time-tracking/src/server/store.ts
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
function timeTrackingHome() {
  return join(process.env.SPECDRIVEN_HOME || join(homedir(), ".specdriven"), "time-tracking");
}
var linksFile = () => join(timeTrackingHome(), "links.json");
var EMPTY = () => ({ version: 1, folders: {} });
function isLink(value) {
  if (!value || typeof value !== "object")
    return false;
  const link = value;
  return (link.task === null || typeof link.task === "string") && (link.source === "inferred" || link.source === "manual");
}
async function load() {
  let parsed;
  try {
    parsed = JSON.parse(await readFile(linksFile(), "utf8"));
  } catch {
    return EMPTY();
  }
  const folders = parsed?.folders;
  const file = EMPTY();
  if (!folders || typeof folders !== "object")
    return file;
  for (const [folder, days] of Object.entries(folders)) {
    if (!days || typeof days !== "object")
      continue;
    for (const [day, links] of Object.entries(days)) {
      if (!links || typeof links !== "object")
        continue;
      const kept = Object.fromEntries(Object.entries(links).filter(([, link]) => isLink(link)));
      if (Object.keys(kept).length > 0)
        (file.folders[folder] ??= {})[day] = kept;
    }
  }
  return file;
}
async function save(file) {
  const path = linksFile();
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(file, null, 2)}
`, { mode: 384 });
  await rename(temp, path);
}
var queue = Promise.resolve();
function change(work) {
  const next = queue.then(async () => {
    const file = await load();
    const result = work(file);
    await save(file);
    return result;
  });
  queue = next.catch(() => {});
  return next;
}
async function dayLinks(folder, day) {
  await queue;
  return (await load()).folders[folder]?.[day] ?? {};
}
async function linkedDays(folder) {
  await queue;
  const days = (await load()).folders[folder] ?? {};
  return Object.entries(days).map(([day, links]) => ({ day, linked: Object.values(links).filter((l) => l.task !== null).length })).sort((a, b) => b.day.localeCompare(a.day));
}
function putLinks(folder, day, links, opts = {}) {
  return change((file) => {
    const kept = (file.folders[folder] ??= {})[day] ??= {};
    for (const [key, link] of Object.entries(links)) {
      if (opts.keepManual && kept[key]?.source === "manual")
        continue;
      kept[key] = link;
    }
    return kept;
  });
}
function removeLinks(folder, day, which) {
  return change((file) => {
    const days = file.folders[folder];
    const kept = days?.[day];
    if (!days || !kept)
      return {};
    for (const [key, link] of Object.entries(kept)) {
      if ("key" in which ? key === which.key : link.source === which.source)
        delete kept[key];
    }
    if (Object.keys(kept).length === 0)
      delete days[day];
    if (Object.keys(days).length === 0)
      delete file.folders[folder];
    return kept;
  });
}

// plugins/time-tracking/src/server/install.ts
var RELEASE = activitywatch_release_default;
var REPO_URL = "https://github.com/ActivityWatch/activitywatch";
var RUN_TIMEOUT_MS = 180000;
var HDIUTIL = "/usr/bin/hdiutil";
var DITTO = "/usr/bin/ditto";
var OPEN = "/usr/bin/open";
var runCommand = (cmd, args) => new Promise((done) => {
  execFile(cmd, args, { timeout: RUN_TIMEOUT_MS, windowsHide: true }, (error, stdout, stderr) => {
    const exitCode = error ? typeof error.code === "number" ? error.code : 1 : 0;
    done({ exitCode, stdout: String(stdout), stderr: String(stderr) || (error ? error.message : "") });
  });
});
var openWithExplorer = (path) => new Promise((done, fail) => {
  const child = spawn("explorer.exe", [path], { detached: true, stdio: "ignore" });
  child.once("error", fail);
  child.once("spawn", () => {
    child.unref();
    done();
  });
});
function defaults() {
  return {
    platform: process.platform,
    arch: process.arch,
    fetch,
    run: runCommand,
    openFile: openWithExplorer,
    appFolders: ["/Applications", join2(homedir2(), "Applications")],
    downloads: join2(timeTrackingHome(), "downloads"),
    release: RELEASE,
    downloadUrl: (release, name) => `${REPO_URL}/releases/download/${release.tag}/${name}`
  };
}
var overrides = {};
var deps = () => ({ ...defaults(), ...overrides });
function installFile(d = deps()) {
  return d.release.files[`${d.platform}-${d.arch}`] ?? null;
}
async function findApp(folders) {
  for (const folder of folders) {
    const names = await readdir(folder).catch(() => []);
    const name = names.find((n) => /^activitywatch.*\.app$/i.test(n));
    if (name)
      return join2(folder, name);
  }
  return null;
}
async function writableFolder(folders) {
  for (const [i, folder] of folders.entries()) {
    if (i === folders.length - 1)
      await mkdir2(folder, { recursive: true }).catch(() => {});
    try {
      await access(folder, constants.W_OK);
      return folder;
    } catch {}
  }
  throw new Error("There is no Applications folder to put ActivityWatch in.");
}
async function sha256Of(path) {
  try {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path))
      hash.update(chunk);
    return hash.digest("hex");
  } catch {
    return null;
  }
}
function must(result, what) {
  if (result.exitCode === 0)
    return;
  const said = (result.stderr || result.stdout).trim().split(`
`).pop() ?? "";
  throw new Error(`Could not ${what}${said ? `: ${said.slice(0, 200)}` : "."}`);
}
var job = { phase: "idle" };
var pending = null;
async function download(d, file) {
  await mkdir2(d.downloads, { recursive: true });
  const target = join2(d.downloads, file.name);
  if (await sha256Of(target) === file.sha256)
    return target;
  for (const name of await readdir(d.downloads)) {
    if (name.endsWith(".partial"))
      await rm(join2(d.downloads, name), { force: true });
  }
  job = { phase: "downloading", receivedBytes: 0, totalBytes: file.size };
  let res;
  try {
    res = await d.fetch(d.downloadUrl(d.release, file.name));
  } catch (e) {
    throw new Error(`Could not download ActivityWatch: ${e.message}`);
  }
  if (!res.ok || !res.body)
    throw new Error(`Could not download ActivityWatch: HTTP ${res.status}`);
  const partial = `${target}.${process.pid}.partial`;
  const hash = createHash("sha256");
  let received = 0;
  try {
    const handle = await open(partial, "w", 384);
    try {
      const reader = res.body.getReader();
      for (;; ) {
        const { done, value } = await reader.read();
        if (done)
          break;
        received += value.byteLength;
        if (received > file.size) {
          await reader.cancel().catch(() => {});
          break;
        }
        hash.update(value);
        await handle.write(value);
        job = { phase: "downloading", receivedBytes: received, totalBytes: file.size };
      }
    } finally {
      await handle.close();
    }
    if (received !== file.size || hash.digest("hex") !== file.sha256) {
      throw new Error("The download is not the ActivityWatch release this plugin was checked against, so it was not opened.");
    }
    await rename2(partial, target);
  } catch (e) {
    await rm(partial, { force: true });
    throw e;
  }
  return target;
}
async function installFromDmg(d, dmg) {
  const mount = await mkdtemp(join2(tmpdir(), "activitywatch-dmg-"));
  try {
    must(await d.run(HDIUTIL, ["attach", dmg, "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mount]), "open ActivityWatch's disk image");
    try {
      const apps = (await readdir(mount)).filter((n) => n.endsWith(".app") && !n.startsWith("."));
      const name = apps.find((n) => /activitywatch/i.test(n)) ?? apps[0];
      if (!name)
        throw new Error("ActivityWatch's disk image holds no app.");
      const folder = await writableFolder(d.appFolders);
      const dest = join2(folder, name);
      const partial = join2(folder, `.${name}.installing`);
      try {
        await rm(partial, { recursive: true, force: true });
        must(await d.run(DITTO, [join2(mount, name), partial]), `copy ActivityWatch to ${folder}`);
        await rename2(partial, dest);
      } catch (e) {
        await rm(partial, { recursive: true, force: true });
        throw e;
      }
      return dest;
    } finally {
      await d.run(HDIUTIL, ["detach", mount, "-force"]).catch(() => {});
    }
  } finally {
    await rmdir(mount).catch(() => {});
  }
}
async function work(d, file, found) {
  if (d.platform === "darwin") {
    let app = found;
    if (!app) {
      const dmg = await download(d, file);
      job = { phase: "installing" };
      app = await installFromDmg(d, dmg);
      await rm(dmg, { force: true });
    }
    job = { phase: "starting" };
    must(await d.run(OPEN, [app]), "start ActivityWatch");
  } else {
    const installer = await download(d, file);
    job = { phase: "starting" };
    try {
      await d.openFile(installer);
    } catch (e) {
      throw new Error(`Could not open ActivityWatch's installer: ${e.message}`);
    }
  }
  job = { phase: "started" };
}

class UnsupportedError extends Error {
}
async function startInstall() {
  if (pending)
    return;
  const d = deps();
  const file = installFile(d);
  if (!file)
    throw new UnsupportedError("The plugin does not install ActivityWatch on this kind of computer. Get it from its release page.");
  const found = d.platform === "darwin" ? await findApp(d.appFolders) : null;
  if (pending)
    return;
  job = { phase: found ? "starting" : "downloading" };
  pending = work(d, file, found).catch((e) => {
    job = { phase: "failed", error: e.message || String(e) };
  }).finally(() => {
    pending = null;
  });
}
async function installView() {
  const d = deps();
  const file = installFile(d);
  const installed = file && d.platform === "darwin" ? await findApp(d.appFolders) : null;
  return {
    supported: file !== null,
    version: d.release.version,
    page: `${REPO_URL}/releases/tag/${d.release.tag}`,
    ...file ? { file: file.name, sizeBytes: file.size, kind: d.platform === "darwin" ? "app" : "installer" } : {},
    ...installed ? { installed } : {},
    ...job
  };
}

// plugins/time-tracking/src/server/lmstudio.ts
var NAME = "LM Studio";
var LIST_TIMEOUT_MS = 4000;
var ANSWER_TIMEOUT_MS = 180000;
var isEmbedding = (id, type) => type === "embeddings" || /embed/i.test(id);
function modelsOf(answer) {
  const data = answer?.data;
  if (!Array.isArray(data))
    return [];
  return data.flatMap((raw) => {
    const row = raw && typeof raw === "object" ? raw : {};
    if (typeof row.id !== "string" || !row.id || isEmbedding(row.id, row.type))
      return [];
    return [{ id: row.id, ...typeof row.state === "string" ? { loaded: row.state === "loaded" } : {} }];
  });
}
async function lmModels(base) {
  let answer;
  try {
    answer = await fetchJson(NAME, `${base}/api/v0/models`, { timeoutMs: LIST_TIMEOUT_MS });
  } catch {
    answer = await fetchJson(NAME, `${base}/v1/models`, { timeoutMs: LIST_TIMEOUT_MS });
  }
  const models = modelsOf(answer);
  return [...models.filter((m) => m.loaded), ...models.filter((m) => !m.loaded)];
}
function chooseModel(models, wanted) {
  if (wanted)
    return wanted;
  return models[0]?.id ?? null;
}
function jsonIn(content) {
  const text = content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  try {
    return JSON.parse(text);
  } catch {
    const from = text.indexOf("{");
    const to = text.lastIndexOf("}");
    if (from < 0 || to <= from)
      throw new UpstreamError("The model's answer was not JSON.");
    try {
      return JSON.parse(text.slice(from, to + 1));
    } catch {
      throw new UpstreamError("The model's answer was not JSON.");
    }
  }
}
async function lmJson(base, request) {
  const answer = await fetchJson(NAME, `${base}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: request.model,
      messages: request.messages,
      response_format: {
        type: "json_schema",
        json_schema: { name: request.schemaName, strict: true, schema: request.schema }
      },
      temperature: 0,
      max_tokens: request.maxTokens,
      stream: false
    }),
    timeoutMs: ANSWER_TIMEOUT_MS
  });
  const choice = answer?.choices?.[0];
  const content = choice?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new UpstreamError(`${NAME} answered without any text. Is ${request.model} a chat model?`);
  }
  try {
    return jsonIn(content);
  } catch (e) {
    if (choice?.finish_reason === "length") {
      throw new UpstreamError("The model ran out of room before it finished its answer. Load it with a longer context in LM Studio.");
    }
    throw e;
  }
}

// plugins/time-tracking/src/server/report.ts
var nameFromFile = (fileName) => fileName.slice(fileName.lastIndexOf("/") + 1).replace(/\.md$/, "").replace(/-/g, " ");
function buildReport(day, activities, links, tasks, recorded = { timeline: [], afk: "used" }) {
  const byFile = new Map((tasks ?? []).map((t) => [t.fileName, t]));
  const totals = new Map;
  let linked = 0;
  let pending = 0;
  const rows = activities.listed.map((activity) => {
    const link = links[activityKey(activity)];
    if (!link) {
      pending += 1;
      return activity;
    }
    if (link.task !== null) {
      linked += activity.seconds;
      const known = totals.get(link.task);
      if (known) {
        known.seconds += activity.seconds;
        known.activities += 1;
      } else {
        const task = byFile.get(link.task);
        totals.set(link.task, {
          fileName: link.task,
          name: task?.name ?? nameFromFile(link.task),
          ...task?.project ? { project: task.project } : {},
          ...task?.done ? { done: true } : {},
          ...task?.estimate !== undefined ? { estimate: task.estimate } : {},
          seconds: activity.seconds,
          activities: 1,
          ...tasks !== null && !task ? { missing: true } : {}
        });
      }
    }
    return {
      ...activity,
      link: { task: link.task, source: link.source, ...link.reason ? { reason: link.reason } : {} }
    };
  });
  return {
    day,
    total: activities.total,
    timeline: recorded.timeline,
    afk: recorded.afk,
    activities: rows,
    short: activities.short,
    tasks: [...totals.values()].sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name)),
    linked,
    pending,
    taskList: (tasks ?? []).map((t) => ({
      fileName: t.fileName,
      name: t.name,
      ...t.project ? { project: t.project } : {},
      ...t.done ? { done: true } : {}
    })),
    tasksOn: tasks !== null
  };
}

// plugins/time-tracking/src/server/settings.ts
class DraftError extends Error {
}
function normalizeBase(text, apiSuffix) {
  const typed = text.trim();
  if (!typed)
    return null;
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `http://${typed}`);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return null;
  if (url.username || url.password)
    return null;
  const path = url.pathname.replace(/\/+$/, "").replace(apiSuffix, "").replace(/\/+$/, "");
  return `${url.origin}${path}`;
}
var AW_SUFFIX = /\/api(\/0)?$/;
var LM_SUFFIX = /\/(v1|api\/v[01])$/;
var normalizeActivityWatchUrl = (text) => normalizeBase(text, AW_SUFFIX);
var normalizeLmStudioUrl = (text) => normalizeBase(text, LM_SUFFIX);
var isMinSeconds = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_MIN_SECONDS;
function settingsOf(section) {
  const text = (key) => typeof section[key] === "string" ? section[key] : "";
  return {
    activityWatchUrl: normalizeActivityWatchUrl(text("activityWatchUrl")) ?? DEFAULT_SETTINGS.activityWatchUrl,
    lmStudioUrl: normalizeLmStudioUrl(text("lmStudioUrl")) ?? DEFAULT_SETTINGS.lmStudioUrl,
    model: text("model").trim(),
    minSeconds: isMinSeconds(section.minSeconds) ? Math.round(section.minSeconds) : DEFAULT_SETTINGS.minSeconds
  };
}
function settingsPatch(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new DraftError("The request needs a JSON object.");
  const draft = body;
  const patch = {};
  const address = (key, name, normalize) => {
    if (draft[key] === undefined)
      return;
    if (typeof draft[key] !== "string")
      throw new DraftError(`${name}'s address must be text.`);
    if (!draft[key].trim()) {
      patch[key] = null;
      return;
    }
    const base = normalize(draft[key]);
    if (!base)
      throw new DraftError(`Enter ${name}'s address as a url, like ${DEFAULT_SETTINGS[key]}.`);
    patch[key] = base === DEFAULT_SETTINGS[key] ? null : base;
  };
  address("activityWatchUrl", "ActivityWatch", normalizeActivityWatchUrl);
  address("lmStudioUrl", "LM Studio", normalizeLmStudioUrl);
  if (draft.model !== undefined) {
    if (typeof draft.model !== "string" || draft.model.length > 200)
      throw new DraftError("The model is its id in LM Studio.");
    patch.model = draft.model.trim() || null;
  }
  if (draft.minSeconds !== undefined) {
    if (!isMinSeconds(draft.minSeconds)) {
      throw new DraftError(`The shortest activity listed is a number of seconds from 0 to ${MAX_MIN_SECONDS}.`);
    }
    patch.minSeconds = Math.round(draft.minSeconds);
  }
  return patch;
}

// plugins/time-tracking/src/server/tasks.ts
import { join as join3 } from "node:path";
var TASKS_ROUTE = "/api/tasks";
var EXCERPT_CHARS = 240;
var isTaskFile = (fileName) => fileName.startsWith("tasks/") && fileName.endsWith(".md") && !fileName.split("/").includes("..");
function taskExcerpt(markdown, max = EXCERPT_CHARS) {
  const body = markdown.split(`
`).filter((line) => !/^\s*#\s/.test(line) && !/^\s*\*\*[^*:]+:\*\*/.test(line)).join(" ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]+/g, "").replace(/[>#|]+/g, " ").replace(/\s+/g, " ").trim();
  if (body.length <= max)
    return body;
  const cut = body.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
var text3 = (value) => typeof value === "string" ? value : "";
function projectOf(fileName, projects) {
  const folder = fileName.slice(0, fileName.lastIndexOf("/"));
  return projects.filter((p) => folder === p.folder || folder.startsWith(`${p.folder}/`)).sort((a, b) => b.folder.length - a.folder.length)[0]?.name;
}
async function readTasks(routes, req, dir) {
  const match = routes.match("GET", TASKS_ROUTE);
  if (!match)
    return null;
  const res = await match.handler(new Request(new URL(TASKS_ROUTE, req.url), { headers: req.headers }), match.params);
  if (!res.ok)
    return null;
  const listing = await res.json().catch(() => null);
  const projects = (Array.isArray(listing?.projects) ? listing.projects : []).flatMap((p) => {
    const row = p && typeof p === "object" ? p : {};
    return text3(row.folder) && text3(row.name) ? [{ folder: text3(row.folder), name: text3(row.name) }] : [];
  });
  const pages = Array.isArray(listing?.pages) ? listing.pages : [];
  const tasks = [];
  for (const raw of pages) {
    const page = raw && typeof raw === "object" ? raw : {};
    const fileName = text3(page.fileName);
    if (!isTaskFile(fileName))
      continue;
    const project = projectOf(fileName, projects);
    const markdown = await readTextFile(join3(dir, fileName)).catch(() => null) ?? "";
    tasks.push({
      fileName,
      name: text3(page.name) || fileName.slice(fileName.lastIndexOf("/") + 1, -3),
      ...project ? { project } : {},
      ...page.done === true ? { done: true } : {},
      ...typeof page.estimate === "number" ? { estimate: page.estimate } : {},
      excerpt: taskExcerpt(markdown)
    });
  }
  return tasks;
}

// plugins/time-tracking/src/server/validate.ts
var RECENT_MS = 3 * 60000;
var EVENTS_READ = 20;
var EVENTS_TIMEOUT_MS = 4000;
var ACCESSIBILITY = "System Settings → Privacy & Security → Accessibility";
function eventsOf(answer) {
  if (!Array.isArray(answer))
    return [];
  return answer.flatMap((raw) => {
    if (!raw || typeof raw !== "object")
      return [];
    const e = raw;
    const start = typeof e.timestamp === "string" ? Date.parse(e.timestamp) : Number.NaN;
    if (!Number.isFinite(start))
      return [];
    const seconds = typeof e.duration === "number" && Number.isFinite(e.duration) ? e.duration : 0;
    return [
      {
        end: start + seconds * 1000,
        title: typeof e.data?.title === "string" ? e.data.title.trim() : "",
        app: typeof e.data?.app === "string" ? e.data.app : "",
        status: typeof e.data?.status === "string" ? e.data.status : ""
      }
    ];
  });
}
function ago(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 5)
    return "just now";
  if (seconds < 90)
    return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 90)
    return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`;
}
var waiting = (id, label) => ({ id, ok: null, label });
async function validate(base, options = {}) {
  const now = options.now ?? Date.now();
  const mac = (options.platform ?? process.platform) === "darwin";
  const rest = [
    waiting("window", "The window watcher"),
    waiting("afk", "The AFK watcher"),
    waiting("recording", "Recording"),
    waiting("titles", "Window titles"),
    waiting("present", "Somebody at the keyboard")
  ];
  let source;
  try {
    source = await awSource(base);
  } catch (e) {
    return { ok: false, checks: [{ id: "server", ok: false, label: e.message }, ...rest] };
  }
  const checks = [
    {
      id: "server",
      ok: true,
      label: `ActivityWatch${source.version ? ` ${source.version}` : ""} is answering at ${base}${source.hostname ? `, on ${source.hostname}` : ""}.`
    },
    source.window ? { id: "window", ok: true, label: `The window watcher is there (${source.window}).` } : {
      id: "window",
      ok: false,
      label: "The window watcher has no bucket yet.",
      hint: `It starts with ActivityWatch and shows up within a minute.${mac ? ` On macOS it needs the Accessibility permission: ${ACCESSIBILITY}.` : ""}`
    },
    source.afk ? { id: "afk", ok: true, label: `The AFK watcher is there (${source.afk}).` } : {
      id: "afk",
      ok: false,
      label: "The AFK watcher has no bucket yet.",
      hint: "It starts with ActivityWatch too. Without it, time away from the keyboard counts as time on a window."
    }
  ];
  if (!source.window) {
    checks.push(...rest.slice(2));
    return { ok: false, checks };
  }
  const newestIn = async (bucket) => eventsOf(await fetchJson("ActivityWatch", `${base}/api/0/buckets/${encodeURIComponent(bucket)}/events?limit=${EVENTS_READ}`, {
    timeoutMs: EVENTS_TIMEOUT_MS
  }));
  let events;
  try {
    events = await newestIn(source.window);
  } catch (e) {
    checks.push({ id: "recording", ok: false, label: e.message }, ...rest.slice(3));
    return { ok: false, checks };
  }
  const newest = events.reduce((latest, e) => Math.max(latest, e.end), Number.NEGATIVE_INFINITY);
  if (events.length === 0) {
    checks.push({ id: "recording", ok: false, label: "No window has been recorded yet.", hint: "Give it a minute, with a window in front." }, ...rest.slice(3));
    return { ok: false, checks };
  }
  const age = now - newest;
  checks.push(age <= RECENT_MS ? { id: "recording", ok: true, label: `The window in front was recorded ${ago(age)}.` } : {
    id: "recording",
    ok: false,
    label: `The last window was recorded ${ago(age)}, and nothing since.`,
    hint: "The window watcher has stopped. Restart ActivityWatch."
  });
  checks.push(events.some((e) => e.title) ? { id: "titles", ok: true, label: "Window titles are recorded." } : {
    id: "titles",
    ok: false,
    label: "Windows are recorded without their titles.",
    hint: mac ? `Give ActivityWatch the Accessibility permission (${ACCESSIBILITY}), then restart it. Titles are most of what the model goes on.` : "Titles are most of what the model goes on. See ActivityWatch's own page for what its window watcher needs on this system."
  });
  checks.push(source.afk ? await presence(source.afk) : rest[4]);
  return { ok: checks.every((c) => c.ok === true), checks };
  async function presence(bucket) {
    let stretches;
    try {
      stretches = await newestIn(bucket);
    } catch (e) {
      return { id: "present", ok: false, label: e.message };
    }
    const seen = stretches.filter((e) => e.status === "not-afk").reduce((latest, e) => Math.max(latest, e.end), Number.NEGATIVE_INFINITY);
    if (now - seen <= RECENT_MS)
      return { id: "present", ok: true, label: `Somebody was seen at the keyboard ${ago(now - seen)}.` };
    const windows = new Set(events.filter((e) => e.title && !LOCK_SCREEN_APPS.includes(e.app)).map((e) => JSON.stringify([e.app, e.title])));
    if (age <= RECENT_MS && windows.size >= WINDOWS_FOR_SOMEBODY) {
      return {
        id: "present",
        ok: true,
        label: `The AFK watcher has seen nobody ${Number.isFinite(seen) ? `since ${ago(now - seen)}` : "yet"}, while the window in front keeps changing: it is stuck, so a day counts every window that was in front, except the lock screen.`
      };
    }
    return {
      id: "present",
      ok: false,
      label: Number.isFinite(seen) ? `Nobody has been seen at the keyboard since ${ago(now - seen)}.` : "Nobody has been seen at the keyboard yet.",
      hint: `Time away from the keyboard is left out of a day, so the day stays empty until the AFK watcher sees a key or the mouse. Use the computer for a moment${mac ? `; if this does not change, look at ActivityWatch’s permissions under ${ACCESSIBILITY.replace(" → Accessibility", "")}` : ""}.`
    };
  }
}

// plugins/time-tracking/src/host.ts
var ROUTE = "/api/time-tracking";

class NotReadyError extends Error {
}
function unavailable() {
  if (isHostedMode())
    return HOSTED_REFUSAL;
  if (isDemoMode())
    return "This is not available in the demo";
  return null;
}
var errorMessage = (e) => e.message || String(e);
function dayOfParams(params) {
  const day = params.day ?? "";
  if (!isDay(day))
    throw new DraftError("A day is named like 2026-12-12.");
  return day;
}
async function bodyOf(req) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new DraftError("The request needs a JSON object.");
  return body;
}
function activityOf(body) {
  if (typeof body.app !== "string" || !body.app || typeof body.title !== "string") {
    throw new DraftError("An activity is named by its app and its title.");
  }
  return { app: body.app, title: body.title };
}
var plugin = {
  name: "time-tracking",
  inject: ["routes", "data"],
  apply(ctx, config) {
    const routes = ctx.need("routes");
    const data = ctx.need("data");
    const settings = async () => settingsOf(await config.settings.read());
    const guarded = (work) => async (req, params) => {
      const refused = unavailable();
      if (refused)
        return json({ error: refused }, 403);
      try {
        return await work(req, params);
      } catch (e) {
        const status = e instanceof DraftError ? 400 : e instanceof NotReadyError || e instanceof UnsupportedError ? 409 : e instanceof UpstreamError ? 502 : 500;
        return json({ error: errorMessage(e) }, status);
      }
    };
    const add = (method, pattern, work) => ctx.effect(() => routes.add(method, pattern, guarded(work)));
    const addDay = (method, pattern, work) => add(method, pattern, async (req, params) => data.withDir((dir, request, p) => work(dir, request, p))(req, params));
    const activitiesOn = async (day, s) => {
      const { activities, timeline, afk } = await awDay(s.activityWatchUrl, await awSource(s.activityWatchUrl), day);
      return { listed: listActivities(activities, s.minSeconds), recorded: { timeline, afk } };
    };
    const report = async (dir, req, day, known) => {
      const s = await settings();
      const [activities, links, tasks] = await Promise.all([
        activitiesOn(day, s),
        known?.links ?? dayLinks(dir, day),
        known?.tasks !== undefined ? known.tasks : readTasks(routes, req, dir)
      ]);
      return buildReport(day, activities.listed, links, tasks, activities.recorded);
    };
    add("GET", `${ROUTE}/status`, async () => {
      const s = await settings();
      const [aw, models] = await Promise.all([
        awSource(s.activityWatchUrl).catch((e) => errorMessage(e)),
        lmModels(s.lmStudioUrl).catch((e) => errorMessage(e))
      ]);
      const model = typeof models === "string" ? null : chooseModel(models, s.model);
      const status = {
        activityWatch: typeof aw === "string" ? { url: s.activityWatchUrl, ok: false, error: aw } : {
          url: s.activityWatchUrl,
          ok: aw.window !== null,
          ...aw.window === null ? { error: "ActivityWatch is running, but its window watcher has recorded nothing yet." } : {},
          ...aw.version ? { version: aw.version } : {},
          ...aw.hostname ? { hostname: aw.hostname } : {},
          ...aw.window ? { windowBucket: aw.window } : {},
          ...aw.afk ? { afkBucket: aw.afk } : {}
        },
        lmStudio: typeof models === "string" ? { url: s.lmStudioUrl, ok: false, error: models, models: [] } : {
          url: s.lmStudioUrl,
          ok: model !== null,
          ...model === null ? { error: "LM Studio is running, but it has no model to answer with. Download one in LM Studio." } : { model },
          models: models.map((m) => m.id)
        }
      };
      return json(status);
    });
    add("GET", `${ROUTE}/settings`, async () => json({ settings: await settings() }));
    add("PUT", `${ROUTE}/settings`, async (req) => {
      await config.settings.write(settingsPatch(await bodyOf(req)));
      return json({ settings: await settings() });
    });
    add("GET", `${ROUTE}/install`, async () => json(await installView()));
    add("POST", `${ROUTE}/install`, async () => {
      await startInstall();
      return json(await installView());
    });
    add("GET", `${ROUTE}/check`, async () => json(await validate((await settings()).activityWatchUrl)));
    addDay("GET", `${ROUTE}/days`, async (dir) => json({ days: await linkedDays(dir) }));
    addDay("GET", `${ROUTE}/days/:day`, async (dir, req, params) => json(await report(dir, req, dayOfParams(params))));
    addDay("POST", `${ROUTE}/days/:day/infer`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const s = await settings();
      const tasks = await readTasks(routes, req, dir);
      if (tasks === null)
        throw new NotReadyError("Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks.");
      if (tasks.length === 0)
        throw new NotReadyError("There are no tasks to link to yet. Add one on the Tasks tab.");
      const { listed: activities, recorded } = await activitiesOn(day, s);
      const links = await dayLinks(dir, day);
      const batch = activities.listed.filter((a) => !links[activityKey(a)]).slice(0, BATCH_SIZE);
      if (batch.length === 0) {
        const step = { report: buildReport(day, activities, links, tasks, recorded), decided: 0 };
        return json(step);
      }
      const model = chooseModel(await lmModels(s.lmStudioUrl), s.model);
      if (!model)
        throw new UpstreamError("LM Studio has no model to answer with. Download one in LM Studio.");
      const examples = activities.listed.flatMap((activity) => {
        const link = links[activityKey(activity)];
        return link?.source === "manual" ? [{ activity, task: link.task }] : [];
      }).slice(0, MAX_EXAMPLES);
      const decisions = await inferBatch((request) => lmJson(s.lmStudioUrl, { ...request, model }), tasks, batch, examples);
      const decided = {};
      for (const [key, decision] of decisions) {
        decided[key] = { task: decision.task, source: "inferred", model, ...decision.reason ? { reason: decision.reason } : {} };
      }
      const kept = await putLinks(dir, day, decided, { keepManual: true });
      const step = { report: buildReport(day, activities, kept, tasks, recorded), decided: decisions.size, model };
      return json(step);
    });
    addDay("PUT", `${ROUTE}/days/:day/link`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const body = await bodyOf(req);
      const activity = activityOf(body);
      if (body.task !== null && typeof body.task !== "string")
        throw new DraftError("A link names a task's file, or null for no task.");
      const tasks = await readTasks(routes, req, dir);
      if (typeof body.task === "string" && !tasks?.some((t) => t.fileName === body.task)) {
        throw new DraftError("There is no such task.");
      }
      const links = await putLinks(dir, day, { [activityKey(activity)]: { task: body.task, source: "manual" } });
      return json(await report(dir, req, day, { links, tasks }));
    });
    addDay("DELETE", `${ROUTE}/days/:day/link`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const links = await removeLinks(dir, day, { key: activityKey(activityOf(await bodyOf(req))) });
      return json(await report(dir, req, day, { links }));
    });
    addDay("DELETE", `${ROUTE}/days/:day/links`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const links = await removeLinks(dir, day, { source: "inferred" });
      return json(await report(dir, req, day, { links }));
    });
  }
};
var host_default2 = plugin;
export {
  ROUTE,
  host_default2 as default
};

//# debugId=B0C8209693C2A16A64756E2164756E21
//# sourceMappingURL=host.js.map
