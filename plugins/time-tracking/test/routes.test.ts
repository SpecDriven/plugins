// The plugin mounted in the app (src/host.ts), with the Tasks plugin on and
// an ActivityWatch and an LM Studio of the test's own: a day is read, the
// model links its activities to tasks a handful per step, a link is
// corrected by hand, and what switching things off or a server being down
// answers.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { syncPlugins } from "@specdriven/app/src/plugins/host/loader";
import { readState, writeState } from "@specdriven/app/src/server/state";
import { BATCH_SIZE } from "../src/server/infer";
import { installSettled, resetInstall } from "../src/server/install";
import type { DayReport, InferStep, InstallView, Status, TimeSettings, Validation } from "../src/shared";
import { mountPlugin } from "./app";
import {
  blockInstall,
  fakeActivityWatch,
  fakeInstall,
  fakeLmStudio,
  freshHome,
  pinned,
  promptActivities,
  wordModel,
  type AwEvent,
  type FakeActivityWatch,
  type FakeLmStudio,
} from "./fakes";

const ROUTE = "/api/time-tracking";
const DAY = "2026-12-11";

const EVENTS: AwEvent[] = [
  { duration: 4200, data: { app: "Code", title: "jiraPace.test.ts — plugins" } },
  { duration: 2400, data: { app: "Chrome", title: "Pricing (draft) - Google Docs" } },
  { duration: 1500, data: { app: "Chrome", title: "Rate limiting | Jira REST API" } },
  { duration: 900, data: { app: "Slack", title: "general - Acme" } },
  { duration: 600, data: { app: "Spotify", title: "Daily Mix" } },
  { duration: 40, data: { app: "Finder", title: "" } },
  { duration: 15, data: { app: "Chrome", title: "New Tab" } },
];

/** A model that links Jira titles to the rate-limit task and pricing ones to the pricing task. */
const MODEL = wordModel({ jira: "rate limits", pricing: "pricing" });

let root: string;
let data: string;
let aw: FakeActivityWatch;
let lm: FakeLmStudio;
let unmount: (() => Promise<void>) | null = null;
const realRoot = process.env.SPECDRIVEN_ROOT;

async function api<T = Record<string, unknown>>(path: string, method = "GET", body?: unknown): Promise<{ status: number; data: T & { error?: string } }> {
  const res = await handleApi(
    new Request(`http://localhost${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    }),
  );
  // No route by that name: what the server answers with 404.
  if (!res) return { status: 404, data: {} as T & { error?: string } };
  return { status: res.status, data: (await res.json()) as T & { error?: string } };
}

async function seedTasks(): Promise<void> {
  await mkdir(join(data, "tasks/website"), { recursive: true });
  await writeFile(join(data, "tasks/rate-limit.md"), "# Wait when Jira rate limits\n\n**Estimate:** 2h\n\nWhen Jira answers 429, wait once and retry.\n");
  await writeFile(join(data, "tasks/expenses.md"), "# File expenses\n\n**Status:** Done\n");
  await writeFile(join(data, "tasks/website/project.md"), "# Website relaunch\n");
  await writeFile(join(data, "tasks/website/pricing.md"), "# Pricing page copy\n\nThree tiers and an FAQ.\n");
}

/** Switch the built-in Tasks plugin on or off for the folder, as its switch in Settings does. */
async function tasksOn(on: boolean): Promise<void> {
  await writeState({ ...(await readState(root)), dataRepo: data, tasks: on }, root);
  await syncPlugins({ tasks: on });
}

beforeEach(async () => {
  freshHome();
  root = await mkdtemp(join(tmpdir(), "specdriven-time-"));
  data = join(root, "data");
  process.env.SPECDRIVEN_ROOT = root;
  await mkdir(data, { recursive: true });
  await seedTasks();
  await tasksOn(true);
  aw = fakeActivityWatch(EVENTS);
  lm = fakeLmStudio(MODEL);
  unmount = await mountPlugin();
  // The plugin is pointed at the test's own servers through its own route.
  const saved = await api(`${ROUTE}/settings`, "PUT", { activityWatchUrl: aw.url, lmStudioUrl: lm.url });
  expect(saved.status).toBe(200);
});

afterEach(async () => {
  await unmount?.();
  unmount = null;
  aw.stop();
  lm.stop();
  reloader.stop();
  await installSettled();
  resetInstall();
  blockInstall();
  await syncPlugins({ tasks: false });
  delete process.env.DEMO_MODE;
  delete process.env.SPECDRIVEN_HOSTED;
  if (realRoot === undefined) delete process.env.SPECDRIVEN_ROOT;
  else process.env.SPECDRIVEN_ROOT = realRoot;
  await rm(root, { recursive: true, force: true });
});

const taskOf = (report: DayReport, title: string) => report.activities.find((a) => a.title === title)?.link;

test("a day lists its activities and the tasks they can be linked to, nothing decided yet", async () => {
  const { status, data: report } = await api<DayReport>(`${ROUTE}/days/${DAY}`);
  expect(status).toBe(200);
  expect(report.day).toBe(DAY);
  expect(report.total).toBe(9655);
  expect(report.activities.map((a) => [a.app, a.title, a.seconds])).toEqual([
    ["Code", "jiraPace.test.ts — plugins", 4200],
    ["Chrome", "Pricing (draft) - Google Docs", 2400],
    ["Chrome", "Rate limiting | Jira REST API", 1500],
    ["Slack", "general - Acme", 900],
    ["Spotify", "Daily Mix", 600],
  ]);
  expect(report.activities.every((a) => a.link === undefined)).toBe(true);
  expect(report.short).toEqual({ count: 2, seconds: 55 });
  expect([report.linked, report.pending, report.tasks]).toEqual([0, 5, []]);
  // The Tasks plugin's own list: its order, its projects, its done marks — never a project's page.
  expect(report.tasksOn).toBe(true);
  expect(report.taskList).toEqual([
    { fileName: "tasks/expenses.md", name: "File expenses", done: true },
    { fileName: "tasks/rate-limit.md", name: "Wait when Jira rate limits" },
    { fileName: "tasks/website/pricing.md", name: "Pricing page copy", project: "Website relaunch" },
  ]);
  expect(aw.queries).toHaveLength(1);
  expect(lm.chats).toHaveLength(0);
});

test("“Link to tasks” asks the model about the undecided activities and keeps what it decides", async () => {
  const { status, data: step } = await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect(status).toBe(200);
  expect([step.decided, step.model, step.report.pending]).toEqual([5, "loaded-model", 0]);

  // The model saw the tasks with their texts and the listed activities, never the short ones.
  const user = lm.chats[0]!.messages[1]!.content;
  expect(user).toContain("T1: Wait when Jira rate limits — When Jira answers 429, wait once and retry.");
  expect(user).toContain("T2: Pricing page copy (project: Website relaunch) — Three tiers and an FAQ.");
  expect(user).toContain("T3: File expenses (done)");
  expect(promptActivities(lm.chats[0]!).map((a) => a.title)).toEqual(step.report.activities.map((a) => a.title));
  expect(user).not.toContain("New Tab");

  const { report } = step;
  expect(taskOf(report, "jiraPace.test.ts — plugins")).toEqual({ task: "tasks/rate-limit.md", source: "inferred", reason: "The title mentions jira" });
  expect(taskOf(report, "Pricing (draft) - Google Docs")).toEqual({ task: "tasks/website/pricing.md", source: "inferred", reason: "The title mentions pricing" });
  expect(taskOf(report, "general - Acme")).toEqual({ task: null, source: "inferred", reason: "Nothing points at a task" });

  // Time per task, longest first, with the task's own estimate beside it.
  expect(report.tasks).toEqual([
    { fileName: "tasks/rate-limit.md", name: "Wait when Jira rate limits", estimate: 120, seconds: 5700, activities: 2 },
    { fileName: "tasks/website/pricing.md", name: "Pricing page copy", project: "Website relaunch", seconds: 2400, activities: 1 },
  ]);
  expect(report.linked).toBe(8100);

  // The links are kept: the day reads the same afterwards, and a second run has nothing to ask.
  expect((await api<DayReport>(`${ROUTE}/days/${DAY}`)).data).toEqual(report);
  const again = await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([again.data.decided, again.data.report.pending]).toEqual([0, 0]);
  expect(lm.chats).toHaveLength(1);
  // With nothing to ask, the model need not even be there.
  lm.stop();
  expect((await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST")).status).toBe(200);
  expect((await api<{ days: unknown[] }>(`${ROUTE}/days`)).data.days).toEqual([{ day: DAY, linked: 3 }]);
});

test("a long day is linked a handful of activities per step, longest first", async () => {
  aw.events = Array.from({ length: BATCH_SIZE + 3 }, (_, i) => ({ duration: 1000 - i, data: { app: "Code", title: `file-${i}.ts — jira` } }));
  const first = await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([first.data.decided, first.data.report.pending]).toEqual([BATCH_SIZE, 3]);
  expect(promptActivities(lm.chats[0]!).map((a) => a.title)).toEqual(Array.from({ length: BATCH_SIZE }, (_, i) => `file-${i}.ts — jira`));
  const second = await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([second.data.decided, second.data.report.pending]).toEqual([3, 0]);
  expect(promptActivities(lm.chats[1]!).map((a) => a.title)).toEqual(["file-12.ts — jira", "file-13.ts — jira", "file-14.ts — jira"]);
  expect(second.data.report.tasks[0]).toMatchObject({ fileName: "tasks/rate-limit.md", activities: BATCH_SIZE + 3 });
});

test("a link made by hand stands: the model is shown it and never replaces it", async () => {
  const slack = { app: "Slack", title: "general - Acme" };
  const linked = await api<DayReport>(`${ROUTE}/days/${DAY}/link`, "PUT", { ...slack, task: "tasks/website/pricing.md" });
  expect(linked.status).toBe(200);
  expect(taskOf(linked.data, slack.title)).toEqual({ task: "tasks/website/pricing.md", source: "manual" });
  expect([linked.data.pending, linked.data.linked]).toEqual([4, 900]);

  const { data: step } = await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect(step.decided).toBe(4);
  expect(promptActivities(lm.chats[0]!).map((a) => a.title)).not.toContain(slack.title);
  expect(lm.chats[0]!.messages[1]!.content).toContain("Slack | general - Acme -> T2");
  expect(taskOf(step.report, slack.title)).toEqual({ task: "tasks/website/pricing.md", source: "manual" });

  // By hand an activity is also said to be no task, or made undecided again.
  const none = await api<DayReport>(`${ROUTE}/days/${DAY}/link`, "PUT", { app: "Code", title: "jiraPace.test.ts — plugins", task: null });
  expect(taskOf(none.data, "jiraPace.test.ts — plugins")).toEqual({ task: null, source: "manual" });
  const undone = await api<DayReport>(`${ROUTE}/days/${DAY}/link`, "DELETE", slack);
  expect(taskOf(undone.data, slack.title)).toBeUndefined();
  expect(undone.data.pending).toBe(1);

  // Forgetting what the model decided keeps what the person did.
  const forgotten = await api<DayReport>(`${ROUTE}/days/${DAY}/links`, "DELETE");
  expect(forgotten.data.activities.filter((a) => a.link).map((a) => [a.title, a.link!.source])).toEqual([["jiraPace.test.ts — plugins", "manual"]]);
  expect(forgotten.data.pending).toBe(4);
});

test("nothing is written to the data folder: the links are kept on this computer", async () => {
  const before = (await readdir(data, { recursive: true })).sort();
  await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  await api(`${ROUTE}/days/${DAY}/link`, "PUT", { app: "Slack", title: "general - Acme", task: null });
  expect((await readdir(data, { recursive: true })).sort()).toEqual(before);
});

test("a mistake is answered in words, with the status it deserves", async () => {
  expect((await api(`${ROUTE}/days/2026-02-30`)).data.error).toBe("A day is named like 2026-12-12.");
  expect((await api(`${ROUTE}/days/yesterday/infer`, "POST")).status).toBe(400);
  const link = (body: unknown) => api(`${ROUTE}/days/${DAY}/link`, "PUT", body);
  expect((await link(["x"])).data.error).toBe("The request needs a JSON object.");
  expect((await link({ title: "x", task: null })).data.error).toBe("An activity is named by its app and its title.");
  expect((await link({ app: "Code", title: "x" })).data.error).toBe("A link names a task's file, or null for no task.");
  const missing = await link({ app: "Code", title: "x", task: "tasks/nope.md" });
  expect([missing.status, missing.data.error]).toEqual([400, "There is no such task."]);
  const settings = await api(`${ROUTE}/settings`, "PUT", { lmStudioUrl: "ftp://box" });
  expect([settings.status, settings.data.error]).toEqual([400, "Enter LM Studio's address as a url, like http://localhost:1234."]);
});

test("with Tasks switched off a day still reads, and linking says what to switch on", async () => {
  await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  await tasksOn(false);
  const { status, data: report } = await api<DayReport>(`${ROUTE}/days/${DAY}`);
  expect(status).toBe(200);
  expect([report.tasksOn, report.taskList]).toEqual([false, []]);
  // Links made earlier still count their time, under the names their files give.
  expect(report.tasks.map((t) => [t.name, t.seconds, t.missing])).toEqual([
    ["rate limit", 5700, undefined],
    ["pricing", 2400, undefined],
  ]);
  await api(`${ROUTE}/days/${DAY}/links`, "DELETE");
  const step = await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([step.status, step.data.error]).toEqual([409, "Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks."]);
  expect((await api(`${ROUTE}/days/${DAY}/link`, "PUT", { app: "Slack", title: "general - Acme", task: "tasks/expenses.md" })).status).toBe(400);
});

test("a task that was renamed or deleted keeps its time, marked as gone", async () => {
  await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  await rm(join(data, "tasks/website/pricing.md"));
  const { data: report } = await api<DayReport>(`${ROUTE}/days/${DAY}`);
  expect(report.tasks.find((t) => t.fileName === "tasks/website/pricing.md")).toEqual({
    fileName: "tasks/website/pricing.md",
    name: "pricing",
    seconds: 2400,
    activities: 1,
    missing: true,
  });
});

test("with no task to link to, the model is not asked", async () => {
  await rm(join(data, "tasks"), { recursive: true });
  await mkdir(join(data, "tasks"));
  const step = await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([step.status, step.data.error]).toEqual([409, "There are no tasks to link to yet. Add one on the Tasks tab."]);
  expect(lm.chats).toHaveLength(0);
});

test("the status says whether each server answers, and with what", async () => {
  const { data: up } = await api<Status>(`${ROUTE}/status`);
  expect(up.activityWatch).toEqual({
    url: aw.url,
    ok: true,
    version: "v0.13.2",
    hostname: "test-mac",
    windowBucket: "aw-watcher-window_test-mac",
    afkBucket: "aw-watcher-afk_test-mac",
  });
  expect(up.lmStudio).toEqual({ url: lm.url, ok: true, model: "loaded-model", models: ["loaded-model", "small-model"] });

  // The model Settings names is the one asked.
  await api(`${ROUTE}/settings`, "PUT", { model: "small-model" });
  expect((await api<Status>(`${ROUTE}/status`)).data.lmStudio.model).toBe("small-model");
  await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect(lm.chats[0]!.model).toBe("small-model");

  lm.models = lm.models.filter((m) => m.type === "embeddings");
  await api(`${ROUTE}/settings`, "PUT", { model: "" });
  expect((await api<Status>(`${ROUTE}/status`)).data.lmStudio).toMatchObject({ ok: false, error: "LM Studio is running, but it has no model to answer with. Download one in LM Studio." });

  aw.buckets = {};
  expect((await api<Status>(`${ROUTE}/status`)).data.activityWatch).toMatchObject({ ok: false, error: "ActivityWatch is running, but its window watcher has recorded nothing yet." });
});

test("a server that is down is said in words, and nothing is decided", async () => {
  lm.stop();
  const step = await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([step.status, step.data.error]).toEqual([502, `LM Studio is not answering at ${lm.url}. Is it running?`]);
  expect((await api<DayReport>(`${ROUTE}/days/${DAY}`)).data.pending).toBe(5);

  aw.stop();
  const day = await api(`${ROUTE}/days/${DAY}`);
  expect([day.status, day.data.error]).toEqual([502, `ActivityWatch is not answering at ${aw.url}. Is it running?`]);
  const { data: status } = await api<Status>(`${ROUTE}/status`);
  expect([status.activityWatch.ok, status.lmStudio.ok, status.lmStudio.models]).toEqual([false, false, []]);
  expect(status.activityWatch.error).toContain("ActivityWatch is not answering");
});

test("what the model refuses or garbles fails the step and keeps the day as it was", async () => {
  lm.failNext = { status: 400, body: { error: "The number of tokens to keep from the initial prompt is greater than the context length." } };
  const refused = await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([refused.status, refused.data.error]).toEqual([
    502,
    "LM Studio answered 400: The number of tokens to keep from the initial prompt is greater than the context length.",
  ]);
  lm.answer = () => "I think the first one is about Jira.";
  const garbled = await api(`${ROUTE}/days/${DAY}/infer`, "POST");
  expect([garbled.status, garbled.data.error]).toEqual([502, "The model's answer was not JSON."]);
  expect((await api<DayReport>(`${ROUTE}/days/${DAY}`)).data.pending).toBe(5);
  // The next step asks again, and a model that then answers decides.
  lm.answer = MODEL;
  expect((await api<InferStep>(`${ROUTE}/days/${DAY}/infer`, "POST")).data.decided).toBe(5);
});

test("the settings are the plugin's own, kept in the app's settings file", async () => {
  const { data } = await api<{ settings: TimeSettings }>(`${ROUTE}/settings`);
  expect(data.settings).toEqual({ activityWatchUrl: aw.url, lmStudioUrl: lm.url, model: "", minSeconds: 60 });
  const saved = await api<{ settings: TimeSettings }>(`${ROUTE}/settings`, "PUT", { minSeconds: 1000, lmStudioUrl: `${lm.url}/v1`, activityWatchUrl: "" });
  expect(saved.data.settings).toEqual({ activityWatchUrl: "http://localhost:5600", lmStudioUrl: lm.url, model: "", minSeconds: 1000 });
  const state = (await readState(root)) as { pluginSettings?: Record<string, unknown> };
  expect(state.pluginSettings?.["time-tracking"]).toEqual({ lmStudioUrl: lm.url, minSeconds: 1000 });
  // A longer shortest activity lists fewer of them.
  await api(`${ROUTE}/settings`, "PUT", { activityWatchUrl: aw.url });
  const { data: report } = await api<DayReport>(`${ROUTE}/days/${DAY}`);
  expect(report.activities.map((a) => a.seconds)).toEqual([4200, 2400, 1500]);
  expect(report.short).toEqual({ count: 4, seconds: 1555 });
});

test("ActivityWatch is installed when asked, the install is there to follow, and the check ends it", async () => {
  // Not there yet: nothing answers at the address, and the plugin has an installer for this Mac.
  aw.stop();
  const dmg = "activitywatch-v9.9.9-macos-arm64.dmg";
  const fake = fakeInstall({ platform: "darwin", release: pinned("darwin-arm64", dmg), hold: true });
  const before = await api<InstallView>(`${ROUTE}/install`);
  expect(before.status).toBe(200);
  expect([before.data.supported, before.data.kind, before.data.file, before.data.phase, before.data.installed]).toEqual([true, "app", dmg, "idle", undefined]);
  const down = await api<Validation>(`${ROUTE}/check`);
  expect([down.status, down.data.ok, down.data.checks[0]!.ok]).toEqual([200, false, false]);

  const started = await api<InstallView>(`${ROUTE}/install`, "POST");
  expect([started.status, started.data.phase]).toEqual([200, "downloading"]);
  // Asked for again while it runs: the same install, not a second one.
  expect((await api<InstallView>(`${ROUTE}/install`, "POST")).data.phase).toBe("downloading");
  fake.release();
  await installSettled();
  const after = await api<InstallView>(`${ROUTE}/install`);
  expect([after.data.phase, after.data.installed]).toEqual(["started", join(fake.appFolders[0]!, "ActivityWatch.app")]);
  expect(fake.fetched).toHaveLength(1);
  expect(fake.commands.at(-1)![0]).toBe("open");

  // ActivityWatch comes up and records: the check, at the address in Settings, passes.
  aw = fakeActivityWatch(EVENTS);
  aw.stored = [{ timestamp: new Date(Date.now() - 20_000).toISOString(), duration: 18, data: { app: "Code", title: "host.ts — plugins" } }];
  aw.presence = [{ timestamp: new Date(Date.now() - 30_000).toISOString(), duration: 28, data: { status: "not-afk" } }];
  await api(`${ROUTE}/settings`, "PUT", { activityWatchUrl: aw.url });
  const up = await api<Validation>(`${ROUTE}/check`);
  expect([up.status, up.data.ok]).toEqual([200, true]);
  expect(up.data.checks.map((c) => [c.id, c.ok])).toEqual([
    ["server", true],
    ["window", true],
    ["afk", true],
    ["recording", true],
    ["titles", true],
    ["present", true],
  ]);
});

test("where the plugin installs nothing, asking is refused and the release's page is named", async () => {
  fakeInstall({ platform: "linux", arch: "x64", release: pinned("darwin-arm64", "x.dmg") });
  const view = await api<InstallView>(`${ROUTE}/install`);
  expect([view.data.supported, view.data.page]).toEqual([false, "https://github.com/ActivityWatch/activitywatch/releases/tag/v9.9.9"]);
  const asked = await api(`${ROUTE}/install`, "POST");
  expect([asked.status, asked.data.error]).toEqual([
    409,
    "The plugin does not install ActivityWatch on this kind of computer. Get it from its release page.",
  ]);
});

test("an install that fails says why where the tab asks", async () => {
  const fake = fakeInstall({ platform: "darwin", release: pinned("darwin-arm64", "a.dmg"), served: Buffer.from("something else") });
  await api(`${ROUTE}/install`, "POST");
  await installSettled();
  const { data } = await api<InstallView>(`${ROUTE}/install`);
  expect([data.phase, data.error]).toEqual([
    "failed",
    "The download is not the ActivityWatch release this plugin was checked against, so it was not opened.",
  ]);
  expect(fake.commands).toEqual([]);
});

test("switching the plugin off takes its routes away", async () => {
  await unmount!();
  unmount = null;
  expect((await api(`${ROUTE}/status`)).status).toBe(404);
  expect((await api(`${ROUTE}/days/${DAY}`)).status).toBe(404);
});

test("a hosted or demo app offers none of it, since the activity would be the server's", async () => {
  process.env.DEMO_MODE = "1";
  const demo = await api(`${ROUTE}/days/${DAY}`);
  expect([demo.status, demo.data.error]).toEqual([403, "This is not available in the demo"]);
  delete process.env.DEMO_MODE;
  process.env.SPECDRIVEN_HOSTED = "1";
  expect((await api(`${ROUTE}/status`)).status).toBe(403);
  expect((await api(`${ROUTE}/days/${DAY}/infer`, "POST")).status).toBe(403);
  expect([aw.queries.length, lm.chats.length]).toEqual([0, 0]);
  // Nor is anything installed on the server's computer, or looked for there.
  const fake = fakeInstall({ platform: "darwin", release: pinned("darwin-arm64", "a.dmg") });
  expect((await api(`${ROUTE}/install`)).status).toBe(403);
  expect((await api(`${ROUTE}/install`, "POST")).status).toBe(403);
  expect((await api(`${ROUTE}/check`)).status).toBe(403);
  expect([fake.fetched, fake.commands]).toEqual([[], []]);
});
