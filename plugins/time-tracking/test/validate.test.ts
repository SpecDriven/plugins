// Whether ActivityWatch is there and recording what a day is read from
// (src/server/validate.ts), against an ActivityWatch of the test's own.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { RECENT_MS, validate } from "../src/server/validate";
import { HOSTNAME, fakeActivityWatch, type FakeActivityWatch } from "./fakes";

const NOW = Date.parse("2026-12-12T10:00:00Z");
/** An event that began `secondsAgo` before NOW and lasted `duration` seconds. */
const event = (secondsAgo: number, duration: number, title: string, app = "Code") => ({
  timestamp: new Date(NOW - secondsAgo * 1000).toISOString(),
  duration,
  data: { app, title },
});

/** A stretch the AFK watcher recorded, ending `secondsAgo` before NOW. */
const stretch = (status: string, secondsAgo: number, duration = 60) => ({
  timestamp: new Date(NOW - (secondsAgo + duration) * 1000).toISOString(),
  duration,
  data: { status },
});

let aw: FakeActivityWatch;
beforeEach(() => {
  aw = fakeActivityWatch();
  // Somebody is at the keyboard unless a test says otherwise.
  aw.presence = [stretch("not-afk", 4)];
});
afterEach(() => aw.stop());

const look = (platform = "darwin") => validate(aw.url, { now: NOW, platform });

test("an ActivityWatch that records window titles passes every check", async () => {
  aw.stored = [event(40, 30, "host.ts — plugins"), event(400, 360, "Inbox", "Mail")];
  const result = await look();
  expect(result.ok).toBe(true);
  expect(result.checks.map((c) => [c.id, c.ok, c.label])).toEqual([
    ["server", true, `ActivityWatch v0.13.2 is answering at ${aw.url}, on ${HOSTNAME}.`],
    ["window", true, `The window watcher is there (aw-watcher-window_${HOSTNAME}).`],
    ["afk", true, `The AFK watcher is there (aw-watcher-afk_${HOSTNAME}).`],
    ["recording", true, "The window in front was recorded 10 seconds ago."],
    ["titles", true, "Window titles are recorded."],
    ["present", true, "Somebody was seen at the keyboard just now."],
  ]);
  expect(result.checks.every((c) => c.hint === undefined)).toBe(true);
});

test("an ActivityWatch that does not answer fails the first check, and the rest are not looked at", async () => {
  aw.stop();
  const result = await look();
  expect(result.ok).toBe(false);
  expect(result.checks.map((c) => [c.id, c.ok])).toEqual([
    ["server", false],
    ["window", null],
    ["afk", null],
    ["recording", null],
    ["titles", null],
    ["present", null],
  ]);
  expect(result.checks[0]!.label).toBe(`ActivityWatch is not answering at ${aw.url}. Is it running?`);
});

test("a watcher that has no bucket yet is named, with what it needs on a Mac", async () => {
  aw.buckets = {};
  const mac = await look("darwin");
  expect(mac.ok).toBe(false);
  expect(mac.checks.map((c) => [c.id, c.ok])).toEqual([
    ["server", true],
    ["window", false],
    ["afk", false],
    ["recording", null],
    ["titles", null],
    ["present", null],
  ]);
  expect(mac.checks[1]!.hint).toContain("Accessibility");
  expect((await look("win32")).checks[1]!.hint).toBe("It starts with ActivityWatch and shows up within a minute.");
});

test("a missing AFK watcher fails the install even where windows are recorded", async () => {
  delete aw.buckets[`aw-watcher-afk_${HOSTNAME}`];
  aw.stored = [event(5, 5, "host.ts")];
  const result = await look();
  expect(result.ok).toBe(false);
  expect(result.checks.map((c) => c.ok)).toEqual([true, true, false, true, true, null]);
});

test("a window watcher that has recorded nothing, or nothing lately, is not recording", async () => {
  const empty = await look();
  expect(empty.checks.slice(3).map((c) => [c.id, c.ok, c.label])).toEqual([
    ["recording", false, "No window has been recorded yet."],
    ["titles", null, "Window titles"],
    ["present", null, "Somebody at the keyboard"],
  ]);
  // Within the limit by a second, then past it.
  aw.stored = [event(RECENT_MS / 1000 + 9, 10, "host.ts")];
  expect((await look()).checks[3]!.ok).toBe(true);
  aw.stored = [event(3600, 600, "host.ts")];
  const stale = await look();
  expect([stale.ok, stale.checks[3]!.ok, stale.checks[3]!.label]).toEqual([false, false, "The last window was recorded 50 minutes ago, and nothing since."]);
  expect(stale.checks[3]!.hint).toBe("The window watcher has stopped. Restart ActivityWatch.");
});

test("windows recorded without their titles point at the Accessibility permission on a Mac", async () => {
  aw.stored = [event(20, 15, ""), event(90, 60, "  ", "Safari")];
  const mac = await look("darwin");
  expect(mac.ok).toBe(false);
  expect(mac.checks.map((c) => c.ok)).toEqual([true, true, true, true, false, true]);
  expect(mac.checks[4]!.label).toBe("Windows are recorded without their titles.");
  expect(mac.checks[4]!.hint).toStartWith("Give ActivityWatch the Accessibility permission (System Settings → Privacy & Security → Accessibility)");
  expect((await look("win32")).checks[4]!.hint).not.toContain("Accessibility");
  // One title among them is enough: some windows have none.
  aw.stored = [event(20, 15, ""), event(90, 60, "Inbox", "Mail")];
  expect((await look()).ok).toBe(true);
});

test("an AFK watcher that sees nobody fails the check: every day would read empty", async () => {
  aw.stored = [event(10, 8, "host.ts")];
  // What a Mac nobody has touched in days answers: one long stretch away.
  aw.presence = [stretch("afk", -100, 443_854), stretch("not-afk", 443_754, 0)];
  const away = await look("darwin");
  expect([away.ok, away.checks.map((c) => c.ok)]).toEqual([false, [true, true, true, true, true, false]]);
  expect(away.checks[5]!.label).toBe("Nobody has been seen at the keyboard since 5 days ago.");
  expect(away.checks[5]!.hint).toBe(
    "Time away from the keyboard is left out of a day, so the day stays empty until the AFK watcher sees a key or the mouse. Use the computer for a moment; if this does not change, look at ActivityWatch’s permissions under System Settings → Privacy & Security.",
  );
  expect((await look("win32")).checks[5]!.hint).toEndWith("Use the computer for a moment.");
  aw.presence = [];
  expect((await look()).checks[5]!.label).toBe("Nobody has been seen at the keyboard yet.");
  // Back at the keyboard, it passes.
  aw.presence = [stretch("afk", 30, 600), stretch("not-afk", 2, 20)];
  expect((await look()).ok).toBe(true);
});

test("an AFK watcher that sees nobody while the window in front keeps changing is stuck, and the check passes", async () => {
  // Found on macOS 27: the idle time the AFK watcher reads stopped moving six days back.
  aw.presence = [stretch("afk", -100, 518_971), stretch("not-afk", 518_971, 0)];
  aw.stored = [event(10, 8, "host.ts", "Code"), event(30, 20, "Inbox", "Mail"), event(60, 30, "docs", "Firefox")];
  const stuck = await look("darwin");
  expect(stuck.ok).toBe(true);
  expect(stuck.checks[5]!.label).toBe(
    "The AFK watcher has seen nobody since 6 days ago, while the window in front keeps changing: it is stuck, so a day counts every window that was in front, except the lock screen.",
  );
  // The lock screen changing its title is nobody at the keyboard.
  aw.stored = [event(10, 8, "host.ts", "Code"), event(30, 20, "Login", "loginwindow"), event(60, 30, "loginwindow", "loginwindow")];
  expect((await look()).checks[5]!.ok).toBe(false);
});

test("events that are not events are passed over", async () => {
  aw.stored = [{ nonsense: true }, null, event(10, 5, "host.ts")] as unknown as FakeActivityWatch["stored"];
  expect((await look()).ok).toBe(true);
});
