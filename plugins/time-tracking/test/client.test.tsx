// The plugin's browser half (src/client.tsx) on the app's client kernel:
// the tab and its urls, the Settings section, the client store's calls to
// the plugin's routes, and the pane and the form as static markup.

import { afterEach, describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { client, matchPluginRoute, tabs } from "@specdriven/app/src/plugins/client/loader";
import { CORE_SETTINGS_ORDER, settingsSections, visibleSettingsSections } from "@specdriven/app/src/plugins/client/settings";
import { tabReachable } from "@specdriven/app/src/plugins/client/tabs";
import timeClient from "../src/client";
import { parseTimeRoute, taskHref, timePath } from "../src/route";
import type { DayReport, InferStep, Status } from "../src/shared";
import { linkingNote, sidebarDays, taskGroups, TimePane, TimeSidebar } from "../src/ui/TimePane";
import { serviceLine, TimeSettings } from "../src/ui/TimeSettings";
import { time, timeState } from "../src/ui/store";
import { manifest, mountClient } from "./app";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const TODAY = "2026-12-12";
const DAY = "2026-12-11";

const REPORT: DayReport = {
  day: DAY,
  total: 9655,
  activities: [
    { app: "Code", title: "jiraPace.test.ts — plugins", seconds: 4200, link: { task: "tasks/rate-limit.md", source: "inferred", reason: "The file is the Jira plugin's test" } },
    { app: "Chrome", title: "Pricing (draft)", seconds: 2400, link: { task: "tasks/website/pricing.md", source: "manual" } },
    { app: "Slack", title: "general", seconds: 900, link: { task: null, source: "inferred" } },
    { app: "Finder", title: "", seconds: 600 },
  ],
  short: { count: 2, seconds: 55 },
  tasks: [
    { fileName: "tasks/rate-limit.md", name: "Wait when Jira rate limits", estimate: 120, seconds: 4200, activities: 1 },
    { fileName: "tasks/website/pricing.md", name: "Pricing page copy", project: "Website relaunch", seconds: 2400, activities: 1 },
  ],
  linked: 6600,
  pending: 1,
  taskList: [
    { fileName: "tasks/expenses.md", name: "File expenses", done: true },
    { fileName: "tasks/rate-limit.md", name: "Wait when Jira rate limits" },
    { fileName: "tasks/website/pricing.md", name: "Pricing page copy", project: "Website relaunch" },
  ],
  tasksOn: true,
};

const STATUS: Status = {
  activityWatch: { url: "http://localhost:5600", ok: true, version: "v0.13.2", hostname: "mac" },
  lmStudio: { url: "http://localhost:1234", ok: true, model: "qwen3", models: ["qwen3", "gemma"] },
};

const realFetch = globalThis.fetch;
let sent: { url: string; method: string; body: unknown }[] = [];
/** Answer the page's calls: each by its method and url, a Response or an object to send as JSON. */
function answer(routes: (call: { url: string; method: string; body: unknown }) => unknown): void {
  sent = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const call = { url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined };
    sent.push(call);
    const res = routes(call);
    return res instanceof Response ? res : Response.json(res);
  }) as unknown as typeof fetch;
}

let unmount: (() => Promise<void>) | null = null;

afterEach(async () => {
  await unmount?.();
  unmount = null;
  time.reset();
  globalThis.fetch = realFetch;
});

describe("the tab", () => {
  test("a day's url is its date under the tab's path, and the bare path is today", () => {
    expect(parseTimeRoute("/time-tracking")).toEqual({ day: null });
    expect(parseTimeRoute("/time-tracking/2026-12-11")).toEqual({ day: "2026-12-11" });
    expect(parseTimeRoute("/time-tracking/2026-02-30")).toBeNull();
    expect(parseTimeRoute("/time-tracking/2026-12-11/more")).toBeNull();
    expect(parseTimeRoute("/time-trackingx")).toBeNull();
    expect(timePath({ day: "2026-12-11" })).toBe("/time-tracking/2026-12-11");
    expect(timePath({ day: null })).toBe("/time-tracking");
    expect(taskHref("tasks/website/pricing page.md")).toBe("/tasks/website/pricing%20page");
  });

  test("goes by the id package.json names, on the path the manifest lists", () => {
    expect(manifest.id).toBe("time-tracking");
    expect(timeClient.name).toBe(manifest.id);
    expect(manifest.paths).toEqual(["/time-tracking"]);
  });

  test("there while the plugin is on, opening on today, and gone with it", async () => {
    expect(tabs.get("time-tracking")).toBeUndefined();
    unmount = await mountClient();
    const tab = tabs.get("time-tracking")!;
    expect(tab.title).toBe("Time tracking");
    expect(tabReachable(tab)).toBe(true);
    expect(matchPluginRoute("/time-tracking")!.view).toEqual({ day: null });
    expect(matchPluginRoute("/time-tracking/2026-12-11")!.view).toEqual({ day: "2026-12-11" });
    expect(tab.route.path(tab.route.home)).toBe("/time-tracking");
    expect(tab.route.title({ day: null })).toBe("Time tracking");
    expect(tab.route.key({ day: "2026-12-11" })).toBe("2026-12-11");
    await unmount();
    unmount = null;
    expect(tabs.get("time-tracking")).toBeUndefined();
  });

  test("the demo has no Time tracking tab and no section", async () => {
    unmount = await mountClient({ demo: true });
    expect(tabs.get("time-tracking")).toBeUndefined();
    expect(settingsSections.list().some((s) => s.id === "time-tracking")).toBe(false);
  });
});

describe("Settings → Time tracking", () => {
  const section = () => settingsSections.list().find((s) => s.id === "time-tracking");

  test("the plugin's section, among the integrations, never in the demo or the hosted app", async () => {
    expect(section()).toBeUndefined();
    unmount = await mountClient();
    expect(section()?.title).toBe("Time tracking");
    expect(section()!.order).toBeGreaterThan(CORE_SETTINGS_ORDER.qtest);
    expect(section()!.order).toBeLessThan(CORE_SETTINGS_ORDER.confluence);
    const shown = (ctx: { demo: boolean; hosted: boolean }) =>
      visibleSettingsSections(settingsSections.list(), ctx).some((s) => s.id === "time-tracking");
    expect(shown({ demo: false, hosted: false })).toBe(true);
    expect(shown({ demo: true, hosted: false })).toBe(false);
    expect(shown({ demo: false, hosted: true })).toBe(false);
  });

  test("the form holds the two addresses, the model and the shortest activity, with their defaults", () => {
    const markup = html(<TimeSettings />);
    expect(markup).toContain('aria-label="ActivityWatch address"');
    expect(markup).toContain('value="http://localhost:5600"');
    expect(markup).toContain('aria-label="LM Studio address"');
    expect(markup).toContain('value="http://localhost:1234"');
    expect(markup).toContain("sent to this address and nowhere else");
    expect(markup).toContain('<option value="" selected="">Whichever LM Studio has loaded</option>');
    expect(markup).toMatch(/<input type="number" aria-label="Shortest activity listed, in seconds" min="0" max="3600" step="10" value="60"\/>/);
    expect(markup).toContain("Checking ActivityWatch…");
  });

  test("a server's row says whether it answers, in the server's own words when it does not", () => {
    expect(serviceLine("LM Studio", undefined)).toBe("Checking LM Studio…");
    expect(serviceLine("LM Studio", { url: "u", ok: true }, "asking qwen3")).toBe("Answering: asking qwen3");
    expect(serviceLine("ActivityWatch", { url: "u", ok: true })).toBe("Answering.");
    expect(serviceLine("ActivityWatch", { url: "u", ok: false, error: "ActivityWatch is not answering at u. Is it running?" })).toBe(
      "ActivityWatch is not answering at u. Is it running?",
    );
    expect(serviceLine("ActivityWatch", { url: "u", ok: false })).toBe("ActivityWatch is not answering.");
  });
});

describe("the client store", () => {
  test("a day is read from its route, and what went wrong is kept for the pane to say", async () => {
    answer(() => REPORT);
    await time.loadDay(DAY);
    expect(sent).toEqual([{ url: "/api/time-tracking/days/2026-12-11", method: "GET", body: undefined }]);
    expect(timeState().reports[DAY]).toEqual(REPORT);
    answer(() => Response.json({ error: "ActivityWatch is not answering at http://localhost:5600. Is it running?" }, { status: 502 }));
    await time.loadDay(TODAY);
    expect(timeState().errors[TODAY]).toBe("ActivityWatch is not answering at http://localhost:5600. Is it running?");
    expect(timeState().reports[TODAY]).toBeUndefined();
    expect(timeState().loading).toEqual({});
  });

  test("a slow answer never writes over a faster one: the status arriving late keeps the day's error", async () => {
    let releaseStatus = () => {};
    const statusAsked = new Promise<void>((resolve) => (releaseStatus = resolve));
    globalThis.fetch = (async (url: string) => {
      if (url.endsWith("/status")) {
        await statusAsked;
        return Response.json(STATUS);
      }
      if (url.endsWith("/days")) return Response.json({ days: [{ day: DAY, linked: 1 }] });
      return Response.json({ error: "ActivityWatch is not answering at http://localhost:5600. Is it running?" }, { status: 502 });
    }) as unknown as typeof fetch;
    const status = time.loadStatus();
    await Promise.all([time.loadDay(DAY), time.loadDays()]);
    releaseStatus();
    await status;
    expect(timeState().errors[DAY]).toBe("ActivityWatch is not answering at http://localhost:5600. Is it running?");
    expect(timeState().loading).toEqual({});
    expect(timeState().linkedDays).toEqual([{ day: DAY, linked: 1 }]);
    expect(timeState().status).toEqual(STATUS);
  });

  test("“Link to tasks” steps until nothing is pending, the day filling in as it goes", async () => {
    const pending = [13, 1, 0];
    let step = 0;
    answer(({ url }) => {
      if (url.endsWith("/infer")) {
        const left = pending[step++]!;
        return { report: { ...REPORT, pending: left }, decided: left === 13 ? 12 : left === 1 ? 12 : 1, model: "qwen3" } satisfies InferStep;
      }
      return { days: [{ day: DAY, linked: 3 }] };
    });
    await time.infer(DAY);
    expect(sent.filter((c) => c.url.endsWith("/infer")).map((c) => c.method)).toEqual(["POST", "POST", "POST"]);
    expect(timeState().run).toBeNull();
    expect(timeState().reports[DAY]!.pending).toBe(0);
  });

  test("Stop lets the step in flight finish and asks no more; a step that decides nothing ends the run too", async () => {
    answer(({ url }) => {
      if (!url.endsWith("/infer")) return { days: [] };
      time.stop();
      return { report: { ...REPORT, pending: 30 }, decided: 12, model: "qwen3" } satisfies InferStep;
    });
    await time.infer(DAY);
    expect(sent.filter((c) => c.url.endsWith("/infer"))).toHaveLength(1);
    expect(timeState().reports[DAY]!.pending).toBe(30);

    answer(({ url }) => (url.endsWith("/infer") ? { report: { ...REPORT, pending: 30 }, decided: 0, model: "qwen3" } : { days: [] }));
    await time.infer(DAY);
    expect(sent.filter((c) => c.url.endsWith("/infer"))).toHaveLength(1);
    expect(timeState().run).toBeNull();
  });

  test("a link by hand, a link forgotten and the model's links forgotten each go to the day's routes", async () => {
    answer(({ url }) => (url.endsWith("/days") ? { days: [] } : REPORT));
    const slack = { app: "Slack", title: "general" };
    await time.link(DAY, slack, "tasks/expenses.md");
    await time.link(DAY, slack, null);
    await time.unlink(DAY, slack);
    await time.forgetInferred(DAY);
    expect(sent.filter((c) => !c.url.endsWith("/days"))).toEqual([
      { url: "/api/time-tracking/days/2026-12-11/link", method: "PUT", body: { ...slack, task: "tasks/expenses.md" } },
      { url: "/api/time-tracking/days/2026-12-11/link", method: "PUT", body: { ...slack, task: null } },
      { url: "/api/time-tracking/days/2026-12-11/link", method: "DELETE", body: slack },
      { url: "/api/time-tracking/days/2026-12-11/links", method: "DELETE", body: undefined },
    ]);
    expect(timeState().reports[DAY]).toEqual(REPORT);
  });
});

describe("the pane", () => {
  const seed = async (report: DayReport = REPORT, status: Status | null = STATUS) => {
    answer(({ url }) => (url.endsWith("/status") ? (status ?? Response.json({}, { status: 500 })) : url.endsWith("/days") ? { days: [{ day: DAY, linked: 2 }] } : report));
    await time.loadDay(report.day);
    await time.loadStatus();
    await time.loadDays();
  };

  test("a day shows its three figures, the time per task and each activity with its task", async () => {
    await seed();
    const markup = html(<TimePane day={DAY} today={TODAY} onNavigate={() => {}} />);
    expect(markup).toContain('<span class="crumb current plain">Yesterday</span>');
    // 2h 41m at the computer, 1h 50m of it linked, 51m not.
    expect(markup).toContain('<span class="tt-stat-value">2h 41m</span><span class="tt-stat-label">At the computer</span>');
    expect(markup).toContain('<span class="tt-stat-value">1h 50m</span><span class="tt-stat-label">Linked to tasks</span>');
    expect(markup).toContain('<span class="tt-stat-value">51m</span><span class="tt-stat-label">Not linked</span><span class="tt-stat-hint">1 not decided yet</span>');
    // Time per task: the task's page, its project, its time and its estimate.
    expect(markup).toContain('<a class="tt-task-name" href="/tasks/rate-limit">Wait when Jira rate limits</a>');
    expect(markup).toContain("1 activity · 44% of the day · estimated 2h");
    expect(markup).toContain('<span class="tt-chip">Website relaunch</span>');
    // Each activity's picker holds its task; what the model linked says so, with its reason.
    expect(markup).toContain('aria-label="Task for Code: jiraPace.test.ts — plugins"');
    expect(markup).toContain('<option value="tasks/rate-limit.md" selected="">Wait when Jira rate limits</option>');
    expect(markup).toContain('<optgroup label="Website relaunch"><option value="tasks/website/pricing.md" selected="">Pricing page copy</option></optgroup>');
    expect(markup).toContain("File expenses (done)");
    expect(markup).toContain('<option value="none" selected="">No task</option>');
    expect(markup).toContain('<select class="tt-picker tt-picker-undecided" aria-label="Task for Finder"><option value="" selected="">Not decided</option>');
    expect(markup.match(/aria-label="Linked by the model"/g)).toHaveLength(2);
    expect(markup).toContain("2 shorter activities, 55s together, are not listed and count as not linked.");
    expect(markup).toMatch(/<button type="button" class="btn btn-primary">.*Link to tasks<\/button>/);
    expect(markup).toContain("Forget the model’s links");
    // Yesterday has a day after; today has none.
    expect(markup).toContain('<button type="button" class="ibtn" aria-label="The day after">');
    expect(html(<TimePane day={TODAY} today={TODAY} onNavigate={() => {}} />)).toContain('aria-label="The day after" disabled=""');
  });

  test("with every activity decided, or no task to link to, there is nothing to ask the model", async () => {
    await seed({ ...REPORT, pending: 0 });
    expect(html(<TimePane day={DAY} today={TODAY} onNavigate={() => {}} />)).toMatch(/class="btn btn-primary" disabled="">.*Link to tasks/);
    time.reset();
    await seed({ ...REPORT, tasksOn: false, taskList: [], tasks: [], linked: 0 });
    const off = html(<TimePane day={DAY} today={TODAY} onNavigate={() => {}} />);
    expect(off).toMatch(/class="btn btn-primary" disabled="">.*Link to tasks/);
    expect(off).toContain("Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks.");
    expect(off).toContain("No activity is linked to a task yet.");
  });

  test("what stands between the day and its links is said once", () => {
    expect(linkingNote(REPORT, STATUS)).toBeNull();
    expect(linkingNote({ ...REPORT, taskList: [] }, STATUS)).toBe("There are no tasks to link to yet. Add one on the Tasks tab.");
    const down: Status = { ...STATUS, lmStudio: { url: "u", ok: false, error: "LM Studio is not answering at u. Is it running?", models: [] } };
    expect(linkingNote(REPORT, down)).toBe("LM Studio is not answering at u. Is it running? You can still link activities by hand below.");
    // With nothing left to decide, a model that is away is not in the way.
    expect(linkingNote({ ...REPORT, pending: 0 }, down)).toBeNull();
  });

  test("a day that could not be read says why and where ActivityWatch comes from; an empty one says so", async () => {
    answer(() => Response.json({ error: "ActivityWatch is not answering at http://localhost:5600. Is it running?" }, { status: 502 }));
    await time.loadDay(DAY);
    const markup = html(<TimePane day={DAY} today={TODAY} onNavigate={() => {}} />);
    expect(markup).toContain('<p class="error">ActivityWatch is not answering at http://localhost:5600. Is it running?</p>');
    expect(markup).toContain("Install it from activitywatch.net");
    time.reset();
    await seed({ ...REPORT, total: 0, activities: [], tasks: [], short: { count: 0, seconds: 0 }, linked: 0, pending: 0 });
    expect(html(<TimePane day={DAY} today={TODAY} onNavigate={() => {}} />)).toContain("ActivityWatch recorded nothing on this day.");
  });

  test("the tasks are grouped as the Tasks tab groups them: no project first, then each project", () => {
    expect(
      taskGroups([
        { fileName: "tasks/p/a.md", name: "A", project: "P" },
        { fileName: "tasks/b.md", name: "B" },
        { fileName: "tasks/p/c.md", name: "C", project: "P" },
        { fileName: "tasks/d.md", name: "D" },
      ]).map((g) => [g.project, g.tasks.map((t) => t.name)]),
    ).toEqual([
      [null, ["B", "D"]],
      ["P", ["A", "C"]],
    ]);
  });
});

describe("the sidebar", () => {
  test("lists the recent days, today first, and any older day that holds links", () => {
    const days = sidebarDays(TODAY, [{ day: "2026-10-03" }, { day: DAY }], "2026-09-01");
    expect(days.slice(0, 3)).toEqual(["2026-12-12", "2026-12-11", "2026-12-10"]);
    expect(days).toHaveLength(16);
    expect(days.slice(-2)).toEqual(["2026-10-03", "2026-09-01"]);
  });

  test("each day links to its url, the open one marked, with its time once it was read", async () => {
    answer(({ url }) => (url.endsWith("/days") ? { days: [{ day: DAY, linked: 2 }] } : REPORT));
    await time.loadDay(DAY);
    await time.loadDays();
    const markup = html(<TimeSidebar active={DAY} today={TODAY} onNavigate={() => {}} />);
    expect(markup).toContain('<a href="/time-tracking" class="page-entry tt-entry">');
    expect(markup).toContain('<a href="/time-tracking/2026-12-11" class="page-entry tt-entry active" aria-current="page" title="2 activities linked to tasks">');
    expect(markup).toContain('<span class="tt-dot tt-dot-linked" aria-hidden="true"></span><span class="tt-entry-name">Yesterday</span><span class="tt-entry-time">2h 41m</span>');
    expect(markup).toContain('<input type="date" aria-label="Go to a day" max="2026-12-12" value="2026-12-11"/>');
  });
});
