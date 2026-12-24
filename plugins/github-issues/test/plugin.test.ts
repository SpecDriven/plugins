// Both halves mounted as the app's loaders mount an installed plugin: the
// routes answer for the open folder's code repo, against a stand-in for
// GitHub on loopback, and leave with the plugin; the tab is there while the
// folder has a GitHub code repo, and goes with the plugin.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { writeState } from "@specdriven/app/src/server/state";
import { createFileBackend, saveToken, setTokenBackend } from "@specdriven/app/src/server/tokenStore";
import { signOut } from "@specdriven/app/src/server/auth";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { Registry, type TabPlugin } from "@specdriven/app/src/plugins/client/tabs";
import { Context, type Plugin } from "@specdriven/app/src/plugins/kernel";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import issuesClient from "../src/client";
import issuesHost from "../src/host";

const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;
const REPO = { url: "https://github.com/acme/app", host: "github.com", owner: "acme", name: "app" };
const saved = { ...process.env };

let root: string;
let data: string;
let github: ReturnType<typeof Bun.serve>;
let seen: string[];

const raw = (number: number, extra: Record<string, unknown> = {}) => ({
  number, title: `Issue ${number}`, body: "", state: "open", html_url: `${REPO.url}/issues/${number}`,
  user: { login: "octo" }, labels: [], assignees: [], comments: 0,
  created_at: "2026-12-20T10:00:00Z", updated_at: "2026-12-20T10:00:00Z", ...extra,
});

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-github-issues-plugin-"));
  data = join(root, "data");
  await mkdir(join(data, "specs"), { recursive: true });
  await mkdir(join(root, "app", ".git"), { recursive: true });
  await writeFile(join(root, "app", ".git", "config"), '[remote "origin"]\n\turl = git@github.com:acme/app.git\n');
  await writeFile(join(data, "project-settings.yaml"), "code-repo: ../app\n");
  seen = [];
  github = Bun.serve({
    port: 0,
    async fetch(req) {
      const { pathname, searchParams } = new URL(req.url);
      seen.push(`${req.method} ${pathname}${searchParams.get("state") ? ` ${searchParams.get("state")}` : ""}`);
      const issue = "/repos/acme/app/issues";
      if (req.method === "POST" && pathname === issue) {
        if (!req.headers.get("authorization")) return Response.json({ message: "Requires authentication" }, { status: 401 });
        return Response.json(raw(2, (await req.json()) as object as Record<string, unknown>), { status: 201 });
      }
      if (pathname === issue) return Response.json([raw(1), raw(5, { pull_request: {} })]);
      if (pathname === `${issue}/1/comments` && req.method === "GET") return Response.json([]);
      if (pathname === `${issue}/1/comments`) {
        return Response.json({ id: 3, body: "ok", html_url: "u", user: null, created_at: "t", updated_at: "t" }, { status: 201 });
      }
      if (pathname === `${issue}/1`) return Response.json(raw(1, req.method === "PATCH" ? { state: "closed" } : {}));
      return Response.json({ message: "Not Found" }, { status: 404 });
    },
  });
  process.env.SPECDRIVEN_GITHUB_API_URL = `http://127.0.0.1:${github.port}`;
  // An empty PATH keeps the machine's gh (and its token) out of the test.
  process.env.PATH = "";
  process.env.SPECDRIVEN_HOME = join(root, "home");
  process.env.SPECDRIVEN_ROOT = root;
  setTokenBackend(createFileBackend(join(root, "token.json")));
  await writeState({ dataRepo: data }, root);
});
afterEach(async () => {
  reloader.stop();
  await signOut();
  setTokenBackend(createFileBackend());
  github.stop(true);
  for (const key of ["SPECDRIVEN_GITHUB_API_URL", "PATH", "SPECDRIVEN_HOME", "SPECDRIVEN_ROOT"]) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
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
  return { status: res.status, body: (await res.json()) as Record<string, any> };
};

async function mounted(run: () => Promise<void>) {
  const scope = host.plugin(issuesHost as unknown as Plugin<Context, any>, hostConfigFor(manifest, ""));
  await scope.ready;
  try {
    await run();
  } finally {
    await scope.dispose();
  }
}

test("the routes read and write the code repo's issues, and leave with the plugin", async () => {
  expect(await ask("GET", "/api/issues")).toBeNull();
  await mounted(async () => {
    const list = await call("GET", "/api/issues?state=closed");
    expect(list).toMatchObject({ status: 200, body: { repo: REPO, state: "closed", issues: [{ number: 1 }] } });
    // A pull request is no issue.
    expect(list.body.issues).toHaveLength(1);
    // An unknown filter is the default, open.
    await call("GET", "/api/issues?state=weird");
    expect(seen).toEqual(["GET /repos/acme/app/issues closed", "GET /repos/acme/app/issues open"]);

    // GitHub's refusal keeps its status, and the app's wording.
    expect(await call("POST", "/api/issues", { title: "New" })).toEqual({
      status: 401,
      body: { error: "Sign in to GitHub in Settings to work with issues." },
    });
    await saveToken({ token: "tok-123", login: "octo", name: null, email: null, id: 1 });
    expect(await call("POST", "/api/issues", { title: "New" })).toMatchObject({ status: 201, body: { issue: { number: 2, title: "New" } } });
    expect(await call("PUT", "/api/issues/1", { state: "closed" })).toMatchObject({ status: 200, body: { issue: { state: "closed" } } });
    expect(await call("GET", "/api/issues/1")).toMatchObject({ status: 200, body: { issue: { number: 1 }, comments: [] } });
    expect(await call("POST", "/api/issues/1/comments", { body: "ok" })).toMatchObject({ status: 201, body: { comment: { author: null } } });
    expect((await call("GET", "/api/issues/nope")).status).toBe(400);
  });
  expect(await ask("GET", "/api/issues")).toBeNull();
});

test("a folder without a GitHub code repo has no issues", async () => {
  await rm(join(data, "project-settings.yaml"));
  await mounted(async () => {
    const res = await call("GET", "/api/issues");
    expect(res.status).toBe(404);
    expect(res.body.error).toContain("Project settings");
    expect(seen).toEqual([]);
  });
});

test("the demo reads issues and changes none", async () => {
  process.env.DEMO_MODE = "1";
  try {
    await mounted(async () => {
      expect((await call("POST", "/api/issues", { title: "x" })).status).toBe(403);
      expect((await call("PUT", "/api/issues/1", { state: "closed" })).status).toBe(403);
      expect((await call("POST", "/api/issues/1/comments", { body: "x" })).status).toBe(403);
      expect(seen).toEqual([]);
    });
  } finally {
    delete process.env.DEMO_MODE;
  }
});

test("the tab is there while the folder has a GitHub code repo, and goes with the plugin", async () => {
  const tabs = new Registry<TabPlugin>((t) => t.order);
  const client = new Context();
  client.provide("tabs", tabs);
  const realFetch = globalThis.fetch;
  const quiet = console.error;
  let answer: () => Response = () => Response.json({ error: "No GitHub code repo" }, { status: 404 });
  globalThis.fetch = (async () => answer()) as unknown as typeof fetch;
  console.error = () => {};
  try {
    const scope = client.plugin(issuesClient as unknown as Plugin<Context, any>, { settings: {}, demo: false });
    await scope.ready;
    expect(tabs.list()).toEqual([]);
    answer = () => Response.json({ repo: REPO, state: "open", issues: [] });
    await client.serial("data/changed");
    const tab = tabs.get("github-issues")!;
    expect(tab.title).toBe("Issues");
    expect(tab.route.match("/issues/12")).toEqual({ kind: "issue", number: 12 });
    expect(tab.route.match("/features/x")).toBeNull();
    expect(tab.create?.label).toBe("New issue");
    await scope.dispose();
    expect(tabs.list()).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
    console.error = quiet;
  }
});
