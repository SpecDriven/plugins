// Both halves mounted as the app's loaders mount an installed plugin: the
// routes answer over the open data folder and leave with the plugin, and the
// tab, its styles and its palette come and go with it.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { writeState } from "@specdriven/app/src/server/state";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { Registry, type TabPlugin } from "@specdriven/app/src/plugins/client/tabs";
import { Context, type Plugin } from "@specdriven/app/src/plugins/kernel";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import testsClient from "../src/client";
import testsHost from "../src/host";

const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;
const { SPECDRIVEN_ROOT, SPECDRIVEN_HOME } = process.env;

let root: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-tests-plugin-"));
  const data = join(root, "data");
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
const call = async (method: string, path: string, body?: unknown) => (await ask(method, path, body))!;

test("the routes take a case into a plan and a run, and leave with the plugin", async () => {
  expect(await ask("GET", "/api/tests")).toBeNull();
  const scope = host.plugin(testsHost, hostConfigFor(manifest, ""));
  await scope.ready;
  try {
    const made = await call("POST", "/api/tests/cases", { title: "Quote totals", priority: "high" });
    expect(made.status).toBe(201);
    const { case: testCase } = (await made.json()) as { case: { id: string } };
    const { plan } = (await (await call("POST", "/api/tests/plans", { name: "Release 1", caseIds: [testCase.id] })).json()) as {
      plan: { id: string };
    };
    const { execution } = (await (await call("POST", `/api/tests/plans/${plan.id}/executions`, {})).json()) as {
      execution: { id: string };
    };
    const recorded = await call("PUT", `/api/tests/executions/${execution.id}/results/${testCase.id}`, { status: "passed" });
    // Who recorded it is the app's current user, not the request's word.
    expect(await recorded.json()).toMatchObject({
      execution: { results: { [testCase.id]: { status: "passed", by: expect.any(String) } } },
    });
    expect(await (await call("GET", "/api/tests")).json()).toMatchObject({
      cases: [{ title: "Quote totals", priority: "high" }],
      plans: [{ name: "Release 1", caseIds: [testCase.id] }],
      executions: [{ id: execution.id }],
    });

    expect((await call("POST", "/api/tests/cases", {})).status).toBe(400);
    expect((await call("PUT", "/api/tests/cases/missing", { title: "x" })).status).toBe(404);
    expect((await call("DELETE", `/api/tests/cases/${testCase.id}`)).status).toBe(200);
  } finally {
    await scope.dispose();
  }
  expect(await ask("GET", "/api/tests")).toBeNull();
});

test("the tab claims /tests while the plugin is mounted, and goes with it", async () => {
  const tabs = new Registry<TabPlugin>((t) => t.order);
  const client = new Context();
  client.provide("tabs", tabs);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => Response.json({ cases: [], plans: [], executions: [] })) as unknown as typeof fetch;
  try {
    const scope = client.plugin(testsClient as unknown as Plugin<Context>, { settings: {}, demo: false });
    await scope.ready;
    const tab = tabs.get("tests")!;
    expect(tab.title).toBe("Tests");
    expect(tab.route.match("/tests/cases/c1")).toEqual({ kind: "case", id: "c1" });
    expect(tab.route.match("/features/x")).toBeNull();
    expect(tab.create?.label).toBe("New case");
    await scope.dispose();
    expect(tabs.list()).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
  }
});
