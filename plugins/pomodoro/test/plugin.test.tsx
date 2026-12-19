// The Pomodoro mounted in the app as the client loader mounts an installed
// plugin: its icon, bar and rail chip in the shell's places, its key and
// palette commands, its clock before the window title and its Settings
// section — and none of it, and no running timer, once it is switched off.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { shellWidgets } from "@specdriven/app/src/plugins/client/shellWidgets";
import { commands } from "@specdriven/app/src/plugins/client/commands";
import { titlePrefixText, titlePrefixes } from "@specdriven/app/src/plugins/client/titlePrefix";
import { settingsSections } from "@specdriven/app/src/plugins/client/settings";
import { pomodoro, pomodoroState, setPomodoroDeps } from "../src/timer/store";
import { mountPomodoroClient } from "./app";

let now = Date.parse("2026-12-17T09:00:00Z");
const opened: string[] = [];
const app = {
  openSettings: (id?: string) => void opened.push(`settings ${id ?? ""}`),
  expandSidebar: () => void opened.push("expand"),
  // SpecDriven 0.1.334 and later ask the shell for the selected folder too; older ones pass it over.
  selectedFolder: () => null,
};

const g = globalThis as { localStorage?: Storage };
let saved: Storage | undefined;
let dispose: (() => Promise<void>) | null = null;

beforeEach(() => {
  saved = g.localStorage;
  const m = new Map<string, string>();
  g.localStorage = {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
  setPomodoroDeps({
    now: () => now,
    sounds: { play() {}, tick() {}, unlock() {} },
    schedule: () => () => {},
    notify: () => {},
  });
});

afterEach(async () => {
  await dispose?.();
  dispose = null;
  opened.length = 0;
  setPomodoroDeps(null);
  if (saved === undefined) delete g.localStorage;
  else g.localStorage = saved;
});

const command = (id: string) => commands.list().find((c) => c.id === id);

test("mounted, it puts its parts in the shell, its commands, its clock and its Settings section", async () => {
  dispose = await mountPomodoroClient();
  const widget = shellWidgets.get("pomodoro")!;
  expect([!!widget.SidebarHeader, !!widget.SidebarPanel, !!widget.Rail]).toEqual([true, true, true]);
  expect(commands.list().map((c) => [c.id, c.keys])).toEqual([
    ["pomodoro", "p"],
    ["pomodoro-stop", []],
    ["pomodoro-settings", []],
  ]);
  expect(settingsSections.get("pomodoro")?.title).toBe("Pomodoro");
  expect(titlePrefixText(titlePrefixes.list())).toBeNull();
});

test("p starts a pomodoro, the title carries its clock, and Stop is offered in its place", async () => {
  dispose = await mountPomodoroClient();
  expect([command("pomodoro")!.when!(), command("pomodoro-stop")!.when!()]).toEqual([true, false]);
  command("pomodoro")!.run(app);
  expect(pomodoroState().timer).not.toBeNull();
  expect([command("pomodoro")!.when!(), command("pomodoro-stop")!.when!()]).toEqual([false, true]);
  expect(titlePrefixText(titlePrefixes.list())).toBe("25:00 · Focus");
  now += 61_000;
  pomodoro.tick();
  expect(titlePrefixText(titlePrefixes.list())).toBe("23:59 · Focus");
  command("pomodoro-stop")!.run(app);
  expect(pomodoroState().timer).toBeNull();
  expect(titlePrefixText(titlePrefixes.list())).toBeNull();
});

test("Pomodoro settings… opens Settings at the Pomodoro's section", async () => {
  dispose = await mountPomodoroClient();
  command("pomodoro-settings")!.run(app);
  expect(opened).toEqual(["settings pomodoro"]);
});

test("switched off, all of it goes, and a running timer stops", async () => {
  dispose = await mountPomodoroClient();
  command("pomodoro")!.run(app);
  await dispose();
  dispose = null;
  expect(pomodoroState().timer).toBeNull();
  expect(shellWidgets.get("pomodoro")).toBeUndefined();
  expect(commands.list()).toEqual([]);
  expect(titlePrefixes.list()).toEqual([]);
  expect(settingsSections.get("pomodoro")).toBeUndefined();
});
