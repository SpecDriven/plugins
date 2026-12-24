// Both halves mounted as the app's loaders mount an installed plugin: the
// routes answer over the open data folder and leave with the plugin, and the
// tab and the Settings section come and go with it. What the pages
// themselves do — order, projects, documents, sync — is the app's, tested
// there.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { writeState } from "@specdriven/app/src/server/state";
import { Registry, type TabPlugin } from "@specdriven/app/src/plugins/client/tabs";
import type { SettingsSection } from "@specdriven/app/src/plugins/client/settings";
import { Context, type Plugin } from "@specdriven/app/src/plugins/kernel";
import tasksClient from "../src/client";
import { mountTasks } from "./app";

const { SPECDRIVEN_ROOT, SPECDRIVEN_HOME } = process.env;

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-tasks-plugin-"));
  const data = join(root, "data");
  await mkdir(join(data, "tasks", "launch"), { recursive: true });
  await Bun.write(join(data, "tasks", "launch", "project.md"), "# Launch\n");
  await Bun.write(join(data, "tasks", "launch", "ship.md"), "# Ship v2\n\n**Assigned:** Ada\n");
  process.env.SPECDRIVEN_HOME = join(root, "home");
  process.env.SPECDRIVEN_ROOT = root;
  await writeState({ dataRepo: data }, root);
});
afterEach(async () => {
  reloader.stop();
  process.env.SPECDRIVEN_ROOT = SPECDRIVEN_ROOT;
  process.env.SPECDRIVEN_HOME = SPECDRIVEN_HOME;
  await rm(root, { recursive: true, force: true });
});

/** The app's answer; null while nothing claims the route. */
const ask = (method: string, path: string, body?: unknown) =>
  handleApi(
    new Request(`http://localhost${path}`, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } }),
    }),
  );
const SHIP = encodeURIComponent("tasks/launch/ship.md");

test("the routes list the tasks with their projects, save one, and leave with the plugin", async () => {
  expect(await ask("GET", "/api/tasks")).toBeNull();
  const unmount = await mountTasks();
  try {
    expect(await (await ask("GET", "/api/tasks"))!.json()).toMatchObject({
      pages: [{ fileName: "tasks/launch/ship.md", name: "Ship v2", assigned: "Ada" }],
      projects: [{ folder: "tasks/launch", name: "Launch" }],
    });
    const content = "# Ship v2\n\n**Assigned:** Ada\n\n**Status:** Done\n";
    expect(await (await ask("PUT", `/api/tasks/${SHIP}`, { content }))!.json()).toMatchObject({ done: true });
    // Tasks are not archived; the roadmap's pages are.
    expect(await ask("POST", `/api/tasks/${SHIP}/archive`)).toBeNull();
    expect((await ask("GET", "/api/tasks/tasks%2Fnope.md"))!.status).toBe(404);
  } finally {
    await unmount();
  }
  expect(await ask("GET", "/api/tasks")).toBeNull();
  expect(await ask("GET", "/api/tasks-settings")).toBeNull();
});

test("the tab claims /tasks and Settings has its section while the plugin is mounted", async () => {
  const tabs = new Registry<TabPlugin>((t) => t.order);
  const settings = new Registry<SettingsSection>((s) => s.order);
  const client = new Context();
  client.provide("tabs", tabs);
  client.provide("settings", settings);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    Response.json({ pages: [{ fileName: "tasks/ship.md", name: "Ship v2" }] })) as unknown as typeof fetch;
  try {
    const scope = client.plugin(tasksClient as unknown as Plugin<Context>, { settings: {}, demo: false });
    await scope.ready;
    const tab = tabs.get("tasks")!;
    expect([tab.title, tab.shortcut, tab.create?.label]).toEqual(["Tasks", "g t", "New task"]);
    expect(tab.route.match("/tasks/launch/ship")).toEqual({ fileName: "tasks/launch/ship.md" });
    expect(tab.route.match("/roadmap/x")).toBeNull();
    // The bare folder opens the first task.
    expect(tab.route.resolve!({ fileName: null })).toEqual({ fileName: "tasks/ship.md" });
    expect(settings.list().map((s) => s.title)).toEqual(["Tasks"]);
    await scope.dispose();
    expect(tabs.list()).toEqual([]);
    expect(settings.list()).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
  }
});
