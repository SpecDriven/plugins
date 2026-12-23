// Both halves mounted as the app's loaders mount an installed plugin: the
// routes answer over the open data folder and leave with the plugin, the
// sync tick makes the folder, and the tab comes and goes with the plugin.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { ROADMAP } from "@specdriven/app/src/server/pageFolders";
import { syncDataDir } from "@specdriven/app/src/server/reload";
import { writeState } from "@specdriven/app/src/server/state";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { Registry, type TabPlugin } from "@specdriven/app/src/plugins/client/tabs";
import { Context, type Plugin } from "@specdriven/app/src/plugins/kernel";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import roadmapClient from "../src/client";
import roadmapHost from "../src/host";
import { ROADMAP_TAB } from "../src/tab";

const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;
const { SPECDRIVEN_ROOT, SPECDRIVEN_HOME } = process.env;

let root: string;
let data: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-roadmap-plugin-"));
  data = join(root, "data");
  await mkdir(join(data, "specs"), { recursive: true });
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
const call = async (method: string, path: string, body?: unknown) => {
  const res = (await ask(method, path, body))!;
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
};
const files = (listing: Record<string, unknown>) => (listing.pages as { fileName: string }[]).map((p) => p.fileName);
const page = (stem: string) => encodeURIComponent(`roadmap/${stem}.md`);

async function mounted(run: () => Promise<void>): Promise<void> {
  const scope = host.plugin(roadmapHost, hostConfigFor(manifest, ""));
  await scope.ready;
  try {
    await run();
  } finally {
    await scope.dispose();
  }
}

test("the routes make, save, order and archive pages, and leave with the plugin", async () => {
  expect(await ask("GET", "/api/roadmap")).toBeNull();
  await mounted(async () => {
    expect(await call("POST", "/api/roadmap", { name: "Alpha" })).toEqual({
      status: 201,
      body: { fileName: "roadmap/alpha.md" },
    });
    await call("POST", "/api/roadmap", { name: "Bravo" });
    expect((await call("PUT", `/api/roadmap/${page("alpha")}`, { content: "# Alpha\n\nShip it.\n" })).status).toBe(200);
    expect(await Bun.file(join(data, "roadmap/alpha.md")).text()).toContain("Ship it.");

    // No `before`: last in its folder.
    expect((await call("POST", `/api/roadmap/${page("alpha")}/move`, { folder: "roadmap" })).status).toBe(200);
    expect(files((await call("GET", "/api/roadmap")).body)).toEqual(["roadmap/bravo.md", "roadmap/alpha.md"]);
    expect((await call("POST", "/api/roadmap-folders", { path: "Later" })).status).toBe(201);
    expect((await call("GET", "/api/roadmap")).body.folders).toEqual(["roadmap/later"]);

    expect((await call("POST", `/api/roadmap/${page("alpha")}/archive`)).status).toBe(200);
    expect(files((await call("GET", "/api/roadmap")).body)).toEqual(["roadmap/bravo.md"]);
    expect(files((await call("GET", "/api/roadmap-archive")).body)).toEqual(["roadmap/alpha.md"]);
    expect((await call("POST", `/api/roadmap-archive/${page("alpha")}/restore`)).status).toBe(200);
    expect(files((await call("GET", "/api/roadmap")).body)).toEqual(["roadmap/bravo.md", "roadmap/alpha.md"]);

    expect((await call("POST", "/api/roadmap", {})).status).toBe(400);
    expect((await call("GET", `/api/roadmap/${page("missing")}`)).status).toBe(404);
  });
  expect(await ask("GET", "/api/roadmap")).toBeNull();
});

test("the sync tick makes the roadmap folder while the plugin is mounted", async () => {
  await syncDataDir(data);
  expect(await readdir(data)).not.toContain("roadmap");
  await mounted(async () => void (await syncDataDir(data)));
  expect(await readdir(data)).toContain("roadmap");
});

test("the tab claims /roadmap while the plugin is mounted, and goes with it", async () => {
  const tabs = new Registry<TabPlugin>((t) => t.order);
  const client = new Context();
  client.provide("tabs", tabs);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string) =>
    Response.json({ pages: url.endsWith("-archive") ? [] : [{ fileName: "roadmap/alpha.md", name: "Alpha" }] })) as unknown as typeof fetch;
  try {
    const scope = client.plugin(roadmapClient as unknown as Plugin<Context>, { settings: {}, demo: false });
    await scope.ready;
    const tab = tabs.get("roadmap")!;
    expect([tab.title, tab.shortcut, tab.create?.label]).toEqual(["Roadmap", "g r", "New page"]);
    expect(tab.route.match("/roadmap/q3/pricing")).toEqual({ fileName: "roadmap/q3/pricing.md" });
    expect(tab.route.match("/tasks/ship")).toBeNull();
    // The bare tab opens its first page.
    expect(tab.route.resolve?.({ fileName: null })).toEqual({ fileName: "roadmap/alpha.md" });
    await scope.dispose();
    expect(tabs.list()).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("the tab and the app's folder agree on what its pages can do", () => {
  expect([ROADMAP_TAB.folder, ROADMAP_TAB.ordered, ROADMAP_TAB.archivable]).toEqual([
    ROADMAP.folder,
    ROADMAP.ordered,
    ROADMAP.archivable,
  ]);
});
