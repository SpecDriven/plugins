// A day read from ActivityWatch (src/server/activitywatch.ts,
// src/server/activities.ts): which buckets, which query, and the
// activities its answer amounts to.

import { expect, test } from "bun:test";
import { activitiesOf, activityKey, listActivities, MAX_LISTED } from "../src/server/activities";
import { awDay, awSource, dayPeriod, dayQuery, pickBucket } from "../src/server/activitywatch";
import { UpstreamError } from "../src/server/http";
import { dayStart } from "../src/shared";
import { fakeActivityWatch, HOSTNAME } from "./fakes";

const bucket = (id: string, type: string, hostname = HOSTNAME, client = id.split("_")[0]!) => ({ id, type, client, hostname });

test("the window and AFK buckets read are this computer's, ActivityWatch's own first", () => {
  const buckets = [
    bucket("aw-watcher-window_other-mac", "currentwindow", "other-mac"),
    bucket("zz-window_test-mac", "currentwindow", HOSTNAME, "some-tool"),
    bucket("aw-watcher-window_test-mac", "currentwindow"),
    bucket("aw-watcher-afk_test-mac", "afkstatus"),
    bucket("aw-watcher-web-chrome", "web.tab.current"),
  ];
  expect(pickBucket(buckets, "currentwindow", HOSTNAME)).toBe("aw-watcher-window_test-mac");
  expect(pickBucket(buckets, "afkstatus", HOSTNAME)).toBe("aw-watcher-afk_test-mac");
  // A server that names no host, or holds only another computer's data, still has a bucket to read.
  expect(pickBucket(buckets, "currentwindow", undefined)).toBe("aw-watcher-window_other-mac");
  expect(pickBucket(buckets.slice(0, 1), "currentwindow", HOSTNAME)).toBe("aw-watcher-window_other-mac");
  expect(pickBucket(buckets, "app.editor.activity", HOSTNAME)).toBeNull();
});

test("the query reads the window events without the lock screen, and those cut to the time at the keyboard", () => {
  expect(dayQuery("aw-watcher-window_mac", "aw-watcher-afk_mac")).toEqual([
    'window = flood(query_bucket("aw-watcher-window_mac"));',
    'window = exclude_keyvals(window, "app", ["loginwindow","LockApp.exe"]);',
    'not_afk = flood(query_bucket("aw-watcher-afk_mac"));',
    'not_afk = filter_keyvals(not_afk, "status", ["not-afk"]);',
    "present = filter_period_intersect(window, not_afk);",
    'RETURN = {"window": sort_by_timestamp(window), "present": sort_by_timestamp(present)};',
  ]);
  // Without an AFK watcher the window events stand as they are.
  expect(dayQuery("w", null)).toEqual([
    'window = flood(query_bucket("w"));',
    'window = exclude_keyvals(window, "app", ["loginwindow","LockApp.exe"]);',
    'RETURN = {"window": sort_by_timestamp(window)};',
  ]);
  // A bucket's id is quoted as a string, whatever it holds.
  expect(dayQuery('odd"id', null)[0]).toBe('window = flood(query_bucket("odd\\"id"));');
});

test("a day's period runs from this computer's midnight to the next", () => {
  const [from, to] = dayPeriod("2026-12-12").split("/");
  expect(new Date(from!).getTime()).toBe(dayStart("2026-12-12").getTime());
  expect(new Date(to!).getTime()).toBe(dayStart("2026-12-13").getTime());
});

test("events become activities, longest first, one per app and title", () => {
  const activities = activitiesOf([
    { duration: 60, data: { app: "Code", title: "host.ts — plugins" } },
    { duration: 600, data: { app: "Chrome", title: "ActivityWatch  docs " } },
    { duration: 30, data: { app: "Code", title: " host.ts — plugins" } },
    { duration: 0, data: { app: "Finder", title: "" } },
    { duration: 12, data: { title: "nameless" } },
    { duration: "long", data: { app: "Bad" } },
    null,
    "junk",
  ]);
  expect(activities).toEqual([
    { app: "Chrome", title: "ActivityWatch docs", seconds: 600 },
    { app: "Code", title: "host.ts — plugins", seconds: 90 },
    { app: "Unknown", title: "nameless", seconds: 12 },
  ]);
  expect(activitiesOf(null)).toEqual([]);
  expect(activitiesOf({ events: [] })).toEqual([]);
  expect(activityKey({ app: "Code", title: 'a "b"' })).toBe('["Code","a \\"b\\""]');
});

test("only activities long enough are listed, and the rest still count", () => {
  const activities = activitiesOf([
    { duration: 300, data: { app: "Code", title: "a" } },
    { duration: 60, data: { app: "Code", title: "b" } },
    { duration: 59, data: { app: "Code", title: "c" } },
    { duration: 5, data: { app: "Code", title: "d" } },
  ]);
  const listed = listActivities(activities, 60);
  expect(listed.listed.map((a) => a.title)).toEqual(["a", "b"]);
  expect(listed.short).toEqual({ count: 2, seconds: 64 });
  expect(listed.total).toBe(424);
  expect(listActivities(activities, 0).short).toEqual({ count: 0, seconds: 0 });
  // A day with more long activities than a list holds keeps its longest.
  const many = activitiesOf(Array.from({ length: MAX_LISTED + 5 }, (_, i) => ({ duration: 100 + i, data: { app: "App", title: `t${i}` } })));
  const capped = listActivities(many, 60);
  expect(capped.listed).toHaveLength(MAX_LISTED);
  expect(capped.listed[0]!.title).toBe(`t${MAX_LISTED + 4}`);
  expect(capped.short.count).toBe(5);
});

test("a day is asked of the server's query route, for that day only", async () => {
  const aw = fakeActivityWatch([{ duration: 120, data: { app: "Code", title: "x" } }]);
  try {
    const source = await awSource(aw.url);
    expect(source).toEqual({
      version: "v0.13.2",
      hostname: HOSTNAME,
      window: `aw-watcher-window_${HOSTNAME}`,
      afk: `aw-watcher-afk_${HOSTNAME}`,
    });
    const day = await awDay(aw.url, source, "2026-12-12");
    expect(day.activities).toEqual([{ app: "Code", title: "x", seconds: 120 }]);
    expect(day.afk).toBe("used");
    const nine = dayStart("2026-12-12").getTime() + 9 * 3600_000;
    expect(day.timeline).toEqual([{ start: nine, end: nine + 120_000, app: "Code", title: "x" }]);
    expect(aw.queries).toHaveLength(1);
    expect(aw.queries[0]!.timeperiods).toEqual([dayPeriod("2026-12-12")]);
    expect(aw.queries[0]!.query).toEqual(dayQuery(source.window!, source.afk));
  } finally {
    aw.stop();
  }
});

test("an ActivityWatch that is not there, or has no window watcher, is said in words", async () => {
  const aw = fakeActivityWatch();
  const url = aw.url;
  aw.buckets = {};
  try {
    const source = await awSource(url);
    expect(source.window).toBeNull();
    await expect(awDay(url, source, "2026-12-12")).rejects.toThrow("ActivityWatch has no window watcher bucket yet.");
  } finally {
    aw.stop();
  }
  const gone = awSource(url);
  await expect(gone).rejects.toBeInstanceOf(UpstreamError);
  await expect(gone).rejects.toThrow(`ActivityWatch is not answering at ${url}. Is it running?`);
});

test("a day whose AFK watcher saw nobody while windows changed is read without it", async () => {
  const aw = fakeActivityWatch([
    { duration: 600, data: { app: "Code", title: "a" } },
    { duration: 300, data: { app: "Chrome", title: "b" } },
    { duration: 60, data: { app: "Code", title: "c" } },
  ]);
  aw.away = true;
  try {
    const day = await awDay(aw.url, await awSource(aw.url), "2026-12-12");
    expect(day.afk).toBe("stuck");
    expect(day.activities.map((a) => a.seconds)).toEqual([600, 300, 60]);
    // One window left in front is no sign of anybody: the day stays empty.
    aw.events = [{ duration: 3600, data: { app: "Firefox", title: "a video" } }];
    const quiet = await awDay(aw.url, await awSource(aw.url), "2026-12-12");
    expect([quiet.afk, quiet.activities, quiet.timeline]).toEqual(["used", [], []]);
  } finally {
    aw.stop();
  }
});
