// Automates specs/jira-integration/jira-pane.feature.md through the Jira
// plugin's host half (src/host.ts): the routes behind the Jira tab — the
// sites, the user's open issues with their logged hours, an issue with its
// sub-tasks and worklogs, the writes of a worklog — and behind its chat:
// the model the app's AI service settles it on, the models an earlier
// version saved handed to that service once, and the conversation, in which
// a model only ever gets a view shown or a card proposed. Jira is a
// loopback MCP server (./paneStub.ts) and the model's server a loopback
// stub answering a script (./llmStub.ts), kept as a server of the AI
// service's; nothing leaves this machine.

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { createFeature } from "@specdriven/app/src/server/features";
import { secretStore, setSecretBackend } from "@specdriven/app/src/server/secrets";
import { readState, writeState } from "@specdriven/app/src/server/state";
import { ai } from "@specdriven/host";
import { CHAT_USE, type ChangeBlock, type ChatEvent, type IssueBlock, type IssuesBlock, type PaneState, type ProposalBlock, type ThreadItem } from "../src/pane/protocol";
import { MOST_ROUNDS } from "../src/server/assistant";
import { HANDED_OVER_KEY, OLD_MODELS_KEY, OLD_PICKED_KEY, handOverModels } from "../src/server/chatModel";
import { mountJira } from "./app";
import { llmStub, type LlmStub } from "./llmStub";
import { UPDATE_ISSUE_TOOLS, paneStub, type PaneStub } from "./paneStub";

const SITE = "https://jira.acme.com";
const KEY = "sk-test-key-never-shown";

let root: string;
let home: string;
let jira: PaneStub;
let llm: LlmStub | null = null;
const real = { root: process.env.SPECDRIVEN_ROOT, home: process.env.SPECDRIVEN_HOME, hosted: process.env.SPECDRIVEN_HOSTED, demo: process.env.DEMO_MODE };

let unmount: (() => Promise<void>) | null = null;
const jiraOn = async (on: boolean) => {
  await unmount?.();
  unmount = on ? await mountJira() : null;
};

const request = (method: string, path: string, body?: unknown) =>
  handleApi(
    new Request(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );

async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T & { error?: string }; raw: string }> {
  const res = (await request(method, path, body))!;
  const raw = await res.text();
  return { status: res.status, body: JSON.parse(raw) as T & { error?: string }, raw };
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-jira-pane-"));
  home = await mkdtemp(join(tmpdir(), "specdriven-jira-pane-home-"));
  process.env.SPECDRIVEN_ROOT = root;
  process.env.SPECDRIVEN_HOME = home;
  delete process.env.SPECDRIVEN_HOSTED;
  delete process.env.DEMO_MODE;
  // The plugin's secret stores read this test's home, not what the last test left in memory.
  for (const name of ["jira.mcp", "jira.chat", "jira.llm", "ai.keys"]) setSecretBackend(name, null);
  const data = join(root, "data");
  await createFeature(data, "Seed");
  await writeState({ dataRepo: data }, root);
  await jiraOn(true);
  jira = paneStub();
  expect((await call("POST", "/api/jira/mcp", { site: SITE, url: jira.url })).status).toBe(200);
  jira.calls.length = 0;
});

afterEach(async () => {
  reloader.stop();
  jira.stop();
  llm?.stop();
  llm = null;
  await jiraOn(false);
  await rm(root, { recursive: true, force: true });
  await rm(home, { recursive: true, force: true });
  for (const [name, value] of [
    ["SPECDRIVEN_ROOT", real.root],
    ["SPECDRIVEN_HOME", real.home],
    ["SPECDRIVEN_HOSTED", real.hosted],
    ["DEMO_MODE", real.demo],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

const pane = async () => (await call<PaneState>("GET", "/api/jira/pane")).body;
const openIssue = async (key: string) => (await call<{ block: IssueBlock }>("POST", "/api/jira/pane/thread/issue", { site: SITE, key })).body.block;
const thread = async () => (await call<{ items: ThreadItem[] }>("GET", "/api/jira/pane/thread")).body.items;
const HOUR = 3600;

describe("The Jira tab lists my open issues with their logged hours", () => {
  test("a site says who is signed in and what its server's tools let the pane do", async () => {
    const { sites } = await pane();
    expect(sites).toEqual([{ base: SITE, user: "David V", can: { list: true, read: true, add: true, edit: true, remove: true, comment: true, change: false } }]);
  });

  test("the issues assigned to me, each with the time logged on it and its sub-tasks; none where nothing is logged", async () => {
    const { status, body } = await call<{ block: IssuesBlock }>("GET", `/api/jira/pane/issues?site=${encodeURIComponent(SITE)}`);
    expect(status).toBe(200);
    expect(body.block.kind).toBe("issues");
    expect(body.block.issues.map((i) => [i.key, i.summary, i.status, i.spentSeconds, i.totalSeconds, i.url])).toEqual([
      ["ABC-1", "Quote a policy", "In Progress", 3 * HOUR, 4.5 * HOUR, `${SITE}/browse/ABC-1`],
      ["ABC-3", "Nothing logged yet", "Open", null, null, `${SITE}/browse/ABC-3`],
    ]);
    const search = jira.calls.find((c) => c.name === "jira_search")!;
    expect(search.arguments.jql).toBe("assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC");
    expect(jira.writes()).toEqual([]);
  });
});

describe("An issue shows its hours, its sub-tasks' and its worklogs", () => {
  test("the issue's own time, the time with its sub-tasks, each sub-task, and every worklog with whether it is mine", async () => {
    const block = await openIssue("abc-1");
    expect(block.kind).toBe("issue");
    expect(block.issue).toMatchObject({ key: "ABC-1", spentSeconds: 3 * HOUR, totalSeconds: 4.5 * HOUR });
    expect(block.issue.subtasks.map((s) => [s.key, s.spentSeconds])).toEqual([["ABC-2", 1.5 * HOUR]]);
    expect(block.worklogs!.map((w) => [w.id, w.author, w.mine, w.seconds, w.comment])).toEqual([
      ["101", "David V", true, 2 * HOUR, "Pricing rules"],
      ["102", "Pat Example", false, HOUR, "Review"],
    ]);
    // The issue joined the thread, which is kept.
    expect((await thread()).map((i) => i.kind === "block" && i.block.kind)).toEqual(["issue"]);
  });

  test("an issue that is not there is said, and what is no issue key is refused before Jira is asked", async () => {
    const missing = await call("POST", "/api/jira/pane/thread/issue", { site: SITE, key: "ABC-99" });
    expect(missing.status).toBeGreaterThanOrEqual(400);
    expect(missing.body.error).toBeTruthy();
    jira.calls.length = 0;
    const bad = await call("POST", "/api/jira/pane/thread/issue", { site: SITE, key: "drop table" });
    expect(bad.status).toBe(400);
    expect(jira.calls).toEqual([]);
  });
});

describe("Hours are logged from an issue's form", () => {
  test("a time, a day and a comment become a worklog on that issue, and the issue is read again", async () => {
    const { status, body } = await call<{ block: IssueBlock }>("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time: "1h 30m", date: "2026-12-11", comment: "Wrote the spec" });
    expect(status).toBe(200);
    const [write] = jira.writes();
    expect(jira.writes()).toHaveLength(1);
    expect(write!.name).toBe("jira_add_worklog");
    expect(write!.arguments).toMatchObject({ issue_key: "ABC-3", time_spent: "1h 30m", comment: "Wrote the spec" });
    // A day with no time starts at nine, in this device's time zone.
    expect(String(write!.arguments.started)).toMatch(/^2026-12-11T09:00:00\.000[+-]\d{4}$/);
    expect(body.block.issue).toMatchObject({ key: "ABC-3", spentSeconds: 1.5 * HOUR });
    expect(body.block.worklogs).toHaveLength(1);
  });

  test("Time is typed as hours and minutes: days, weeks and nothing are refused, and Jira is not written to", async () => {
    for (const time of ["2d", "1w", "", "0", "soon", "25h"]) {
      const { status, body } = await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time, date: "2026-12-11", comment: "" });
      expect([time, status]).toEqual([time, 400]);
      expect(body.error).toBeTruthy();
    }
    expect((await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time: "1h", date: "2026-02-31", comment: "" })).status).toBe(400);
    expect(jira.writes()).toEqual([]);
  });
});

describe("Only my own worklogs are edited or deleted", () => {
  test("my worklog is changed, and deleted", async () => {
    const changed = await call<{ block: IssueBlock }>("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "101", time: "45m", date: "2026-12-10", comment: "Less" });
    expect(changed.status).toBe(200);
    expect(jira.writes().at(-1)).toMatchObject({ name: "jira_update_worklog", arguments: { issue_key: "ABC-1", worklog_id: "101", time_spent: "45m", comment: "Less" } });
    expect(changed.body.block.worklogs!.find((w) => w.id === "101")!.seconds).toBe(45 * 60);
    const gone = await call<{ block: IssueBlock }>("DELETE", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "101" });
    expect(gone.status).toBe(200);
    expect(jira.writes().at(-1)).toMatchObject({ name: "jira_delete_worklog", arguments: { issue_key: "ABC-1", worklog_id: "101" } });
    expect(gone.body.block.worklogs!.map((w) => w.id)).toEqual(["102"]);
  });

  test("another person's worklog is refused by the plugin, and Jira is never asked to write", async () => {
    const edit = await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "102", time: "5h", date: "2026-12-09", comment: "" });
    expect(edit.status).toBe(403);
    const remove = await call("DELETE", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "102" });
    expect(remove.status).toBe(403);
    expect((await call("DELETE", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "999" })).status).toBeGreaterThanOrEqual(400);
    expect(jira.writes()).toEqual([]);
  });
});

describe("Hours through a site's MCP server", () => {
  test("a server with no tool for an action leaves that action unavailable, and the pane says so", async () => {
    jira.tools = jira.tools.filter((t) => ["jira_search", "jira_get_issue"].includes(t.name));
    await jiraOn(false);
    await jiraOn(true);
    expect((await pane()).sites[0]!.can).toEqual({ list: true, read: true, add: false, edit: false, remove: false, comment: false, change: false });
    const block = await openIssue("ABC-1");
    expect(block.worklogs).toBeNull();
    expect(block.issue.totalSeconds).toBe(4.5 * HOUR);
    const { status, body } = await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", time: "1h", date: "2026-12-11", comment: "" });
    expect(status).toBe(501);
    expect(body.error).toContain("Settings → Jira");
  });

  test("without a tool that says who is signed in, a worklog is logged but none is edited or deleted", async () => {
    jira.tools = jira.tools.filter((t) => t.name !== "jira_get_myself");
    await jiraOn(false);
    await jiraOn(true);
    expect((await pane()).sites[0]!.can).toEqual({ list: true, read: true, add: true, edit: false, remove: false, comment: true, change: false });
    expect((await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-1", worklogId: "101", time: "1h", date: "2026-12-10", comment: "" })).status).toBe(501);
    expect(jira.writes()).toEqual([]);
  });

  test("an answer the pane cannot read is said with its shape, and the call and the answer are in the error's details", async () => {
    jira.override = (c) => (c.name === "jira_search" ? { content: [{ type: "text", text: JSON.stringify({ total: 1, nodes: [{ id: "x" }] }) }] } : undefined);
    const { status, body } = await call<{ details?: { method: string; url: string; requestBody?: string; body?: string } }>(
      "GET",
      `/api/jira/pane/issues?site=${encodeURIComponent(SITE)}`,
    );
    expect(status).toBe(502);
    expect(body.error).toBe("The MCP server's tool jira_search answered in a form issues cannot be read from: an object with the fields total, nodes.");
    expect(body.details).toMatchObject({ method: "tools/call", url: jira.url });
    expect(JSON.parse(body.details!.requestBody!)).toMatchObject({ name: "jira_search", arguments: { jql: expect.stringContaining("currentUser()") } });
    expect(JSON.parse(body.details!.body!)).toEqual({ total: 1, nodes: [{ id: "x" }] });
  });

  test("a tool's refusal carries the call and what it said", async () => {
    jira.override = (c) => (c.name === "jira_search" ? { content: [{ type: "text", text: "JQL is invalid" }], isError: true } : undefined);
    const { status, body } = await call<{ details?: { requestBody?: string; body?: string } }>("GET", `/api/jira/pane/issues?site=${encodeURIComponent(SITE)}`);
    expect(status).toBe(502);
    expect(body.details?.body).toBe("JQL is invalid");
    expect(body.details?.requestBody).toContain('"jira_search"');
  });

  test("The tools for hours can be chosen: a tool named otherwise works once it is picked in Settings", async () => {
    jira.tools = jira.tools.map((t) => (t.name === "jira_add_worklog" ? { ...t, name: "tempo_book" } : t));
    const real = jira.override;
    jira.override = (c) => (c.name === "tempo_book" ? undefined : real?.(c));
    await jiraOn(false);
    await jiraOn(true);
    expect((await pane()).sites[0]!.can.add).toBe(false);
    const listed = await call<{ servers: { hours: Record<string, string | null> }[] }>("GET", "/api/jira/mcp");
    expect(listed.body.servers[0]!.hours).toMatchObject({ search: "jira_search", add: null, whoami: "jira_get_myself" });
    const chosen = await call<{ servers: { hours: Record<string, string | null>; chosen: Record<string, string> }[] }>("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "tempo_book", action: "add" });
    expect(chosen.status).toBe(200);
    expect(chosen.body.servers[0]).toMatchObject({ chosen: { add: "tempo_book" }, hours: { add: "tempo_book" } });
    expect((await pane()).sites[0]!.can.add).toBe(true);
    expect((await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "x", action: "transition" })).status).toBe(400);
    // Blank goes back to the tool found by its name: none here.
    await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "", action: "add" });
    expect((await pane()).sites[0]!.can.add).toBe(false);
  });
});

describe("Work is logged through a tool that updates an issue", () => {
  // A server of the other make (./paneStub.ts): answers wrapped in one field, no tool that only adds a worklog.
  beforeEach(async () => {
    jira.tools = [...UPDATE_ISSUE_TOOLS];
    jira.wrapped = true;
    await jiraOn(false);
    await jiraOn(true);
  });

  test("the site logs work and reads hours, offers no edit or delete, and takes no comment", async () => {
    const { sites } = await pane();
    expect(sites).toEqual([{ base: SITE, user: "", can: { list: true, read: true, add: true, edit: false, remove: false, comment: false, change: true } }]);
    // The tool about users was not asked who is signed in: it cannot say.
    expect(jira.calls.map((c) => c.name)).not.toContain("jira_get_user_profile");
    // What Settings lists is what the pane uses, on a later look too.
    const listed = await call<{ servers: { hours: Record<string, string | null> }[] }>("GET", "/api/jira/mcp");
    expect(listed.body.servers[0]!.hours).toEqual({ search: "jira_search", worklogs: "jira_get_worklog", add: "jira_update_issue", edit: null, remove: null, whoami: null, update: "jira_update_issue", fields: "jira_search_fields" });
    expect((await pane()).sites[0]!.can.add).toBe(true);
  });

  test("the wrapped answers are read into the list of issues and an issue with its worklogs", async () => {
    const { status, body } = await call<{ block: IssuesBlock }>("GET", `/api/jira/pane/issues?site=${encodeURIComponent(SITE)}`);
    expect(status).toBe(200);
    expect(jira.calls.at(-1)!.arguments).toMatchObject({ fields: "summary,status,issuetype,timespent,aggregatetimespent,parent,timetracking,worklog", limit: 50 });
    expect(body.block.issues.map((i) => [i.key, i.summary, i.status, i.type, i.spentSeconds])).toEqual([
      ["ABC-1", "Quote a policy", "In Progress", "Story", 3 * HOUR],
      ["ABC-3", "Nothing logged yet", "Open", "Story", null],
    ]);
    const block = await openIssue("ABC-1");
    expect([block.issue.spentSeconds, block.issue.totalSeconds, block.issue.subtasks.map((s) => [s.key, s.spentSeconds])]).toEqual([3 * HOUR, 4.5 * HOUR, [["ABC-2", 1.5 * HOUR]]]);
    expect(block.worklogs!.map((w) => [w.id, w.author, w.seconds, w.started, w.comment])).toEqual([
      ["101", "David V", 2 * HOUR, "2026-12-10T09:00:00.000Z", "Pricing rules"],
      ["102", "Pat Example", HOUR, "2026-12-09T09:00:00.000Z", "Review"],
    ]);
    expect(block.can).toMatchObject({ add: true, edit: false, remove: false, comment: false });
  });

  test("a time and a day are logged through the update tool's worklog arguments, and the issue is read again with the hours added", async () => {
    const { status, body } = await call<{ block: IssueBlock }>("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time: "1h 30m", date: "2026-12-11", comment: "" });
    expect(status).toBe(200);
    expect(jira.writes()).toHaveLength(1);
    const [write] = jira.writes();
    expect(write!.name).toBe("jira_update_issue");
    expect(Object.keys(write!.arguments).sort()).toEqual(["issue_key", "return_fields", "worklog", "worklog_started"]);
    expect(write!.arguments).toMatchObject({ issue_key: "ABC-3", worklog: "1h 30m", return_fields: "summary" });
    expect(String(write!.arguments.worklog_started)).toMatch(/^2026-12-11T09:00:00\.000[+-]\d{4}$/);
    expect(body.block.issue).toMatchObject({ key: "ABC-3", spentSeconds: 1.5 * HOUR, totalSeconds: 1.5 * HOUR });
    expect(body.block.worklogs!.map((w) => w.seconds)).toEqual([1.5 * HOUR]);
  });

  test("a comment the server has no place for is refused before Jira is asked, and never becomes a comment on the issue", async () => {
    const { status, body } = await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time: "1h", date: "2026-12-11", comment: "Wrote the spec" });
    expect(status).toBe(400);
    expect(body.error).toBe("The MCP server's tool jira_update_issue has no place for a worklog's comment — log the time without one.");
    expect(jira.writes()).toEqual([]);
    expect(jira.comments).toEqual([]);
  });

  test("the tools Settings had chosen for it, the update tool for every write, leave logging working and offer no edit or delete", async () => {
    for (const [action, tool] of [["add", "jira_update_issue"], ["edit", "jira_update_issue"], ["remove", "jira_update_issue"], ["whoami", "jira_get_user_profile"]] as const) {
      expect((await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool, action })).status).toBe(200);
    }
    expect((await pane()).sites[0]!.can).toEqual({ list: true, read: true, add: true, edit: false, remove: false, comment: false, change: true });
    jira.calls.length = 0;
    expect((await call("POST", "/api/jira/pane/worklog", { site: SITE, key: "ABC-3", time: "45m", date: "2026-12-11", comment: "" })).status).toBe(200);
    expect(jira.writes().map((w) => [w.name, w.arguments.worklog])).toEqual([["jira_update_issue", "45m"]]);
    expect(jira.calls.map((c) => c.name)).not.toContain("jira_get_user_profile");
  });
});

describe("Not in the demo or the hosted app", () => {
  const ROUTES: [string, string][] = [
    ["GET", "/api/jira/pane"],
    ["GET", "/api/jira/pane/issues"],
    ["GET", "/api/jira/pane/thread"],
    ["POST", "/api/jira/pane/worklog"],
    ["POST", "/api/jira/pane/chat"],
  ];
  for (const [name, env] of [
    ["the hosted app", "SPECDRIVEN_HOSTED"],
    ["the demo", "DEMO_MODE"],
  ] as const) {
    test(`${name} refuses every route of the pane, and Jira is not reached`, async () => {
      process.env[env] = "1";
      for (const [method, path] of ROUTES) {
        const res = (await request(method, path, method === "GET" ? undefined : {}))!;
        expect([method, path, res.status]).toEqual([method, path, 403]);
      }
      expect(jira.calls).toEqual([]);
    });
  }

  test("the routes are gone with the plugin", async () => {
    await jiraOn(false);
    const res = await request("GET", "/api/jira/pane");
    expect(res === null || res === undefined || res.status === 404).toBe(true);
  });
});

// --- The chat ----------------------------------------------------------------------------

/** Keep the stub as a server of the AI service's and the chat's own pick, as the chat field's picker would; the connection it is. */
async function saveModel(stub: LlmStub, kind: "openai" | "anthropic" = "openai", key = KEY): Promise<string> {
  const connection = await ai.endpoints.save({ kind, baseUrl: stub.url, model: "local-model", key });
  await ai.configure({ uses: { [CHAT_USE]: { connection } } });
  return connection;
}

/** Say something in the chat field, and read the whole answer. */
async function say(text: string): Promise<{ events: ChatEvent[]; items: ThreadItem[]; raw: string }> {
  const res = (await request("POST", "/api/jira/pane/chat", { text }))!;
  expect(res.headers.get("content-type")).toContain("application/x-ndjson");
  const raw = await res.text();
  const events = raw
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as ChatEvent);
  const items: ThreadItem[] = [];
  for (const e of events) {
    if (e.type === "item") items.push(structuredClone(e.item));
    if (e.type === "text") {
      const item = items.find((i) => i.id === e.id);
      if (item?.kind === "text") item.text += e.delta;
    }
  }
  return { events, items, raw };
}

const blocks = (items: ThreadItem[]) => items.flatMap((i) => (i.kind === "block" ? [i.block] : []));
const proposalIn = (items: ThreadItem[]) => blocks(items).find((b): b is ProposalBlock => b.kind === "proposal")!;

const chatUse = async () => (await ai.describe()).uses.find((u) => u.id === CHAT_USE);
const jiraSettings = async () => ((await readState(root)) as { pluginSettings?: Record<string, Record<string, unknown>> }).pluginSettings?.jira ?? {};

describe("The chat asks the app's AI service", () => {
  test("the chat is a use of the service that needs tools, listed while the plugin is on", async () => {
    expect(await chatUse()).toMatchObject({ id: "jira.chat", label: "Jira chat", needs: ["tools"], override: null, resolved: null });
    // With no pick of its own it is answered by the first server that takes tools.
    llm = llmStub("openai");
    const connection = await ai.endpoints.save({ kind: "openai", baseUrl: llm.url, model: "local-model" });
    expect(await chatUse()).toMatchObject({ override: null, resolved: { connection } });
    await jiraOn(false);
    expect(await chatUse()).toBeUndefined();
  });

  test("a message is answered by the server the service keeps, its key sent to that server alone", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ text: "Hello." }];
    const { items, raw } = await say("hello");
    expect(items).toMatchObject([{ kind: "user", text: "hello" }, { kind: "text", text: "Hello." }]);
    expect(llm.requests).toHaveLength(1);
    expect(llm.requests[0]!.key).toBe(KEY);
    expect(llm.requests[0]!.body).toMatchObject({ model: "local-model", stream: true });
    // Never the key: not in the answer, the pane, or the plugin's settings.
    for (const text of [raw, (await call("GET", "/api/jira/pane")).raw, JSON.stringify(await readState(root))]) expect(text).not.toContain(KEY);
  });

  test("the pick kept for the chat is the one asked, whatever else the service keeps", async () => {
    llm = llmStub("openai");
    const other = llmStub("openai");
    try {
      const picked = await saveModel(llm);
      await ai.endpoints.save({ kind: "openai", baseUrl: other.url, model: "local-model" });
      expect((await chatUse())!.override).toEqual({ connection: picked });
      await say("hello");
      expect(llm.requests).toHaveLength(1);
      expect(other.requests).toEqual([]);
    } finally {
      other.stop();
    }
  });

  test("The chat is off until a model that takes tools answers it: the reason is the answer, and nothing is asked", async () => {
    const { items, events } = await say("hello");
    expect(items.map((i) => i.kind)).toEqual(["user", "error"]);
    expect(items[1]!.kind === "error" && items[1]!.text).toContain("Settings → AI");
    expect(events.at(-1)).toEqual({ type: "done" });
    expect(jira.calls).toEqual([]);
  });

  test("the plugin keeps no model of its own: its model routes are gone", async () => {
    for (const [method, path] of [
      ["GET", "/api/jira/models"],
      ["POST", "/api/jira/models"],
      ["POST", "/api/jira/models/available"],
      ["POST", "/api/jira/models/check"],
    ] as const) {
      const res = await request(method, path, method === "GET" ? undefined : {});
      expect([path, res === null || res === undefined || res.status === 404]).toEqual([path, true]);
    }
    expect(await pane()).toEqual({ sites: [expect.objectContaining({ base: SITE })] });
  });

  test("What a model or its server refuses is said in the pane", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.refuse = { status: 401, body: { error: { message: "Invalid API key" } } };
    const { items, raw } = await say("hello");
    expect(items.map((i) => i.kind)).toEqual(["user", "error"]);
    expect(items[1]!.kind === "error" && items[1]!.text).toBeTruthy();
    expect(raw).not.toContain(KEY);
  });
});

describe("Models saved before are handed to the AI service once", () => {
  /** What a version before 3.0.0 left: two models in the plugin's settings, one picked, one with a key in the plugin's own store. */
  const leaveOldModels = async (stub: LlmStub, more: Record<string, unknown>[] = []) => {
    const state = (await readState(root)) as { pluginSettings?: Record<string, Record<string, unknown>> };
    state.pluginSettings = {
      ...state.pluginSettings,
      jira: {
        ...state.pluginSettings?.jira,
        [OLD_MODELS_KEY]: [{ id: "m1", kind: "openai", baseUrl: "http://localhost:1234/v1", model: "qwen-coder" }, { id: "m2", kind: "openai", baseUrl: stub.url, model: "local-model" }, ...more],
        [OLD_PICKED_KEY]: "m2",
      },
    };
    await writeState(state as Parameters<typeof writeState>[0], root);
    await secretStore("jira.llm").save({ m2: KEY });
  };
  const restart = async () => {
    await jiraOn(false);
    await jiraOn(true);
  };

  test("each saved model becomes a server of the service with its key, and the one picked last answers the chat", async () => {
    llm = llmStub("openai");
    await leaveOldModels(llm);
    await restart();
    const now = await ai.describe();
    expect(now.endpoints.map((e) => [e.kind, e.baseUrl, e.model, e.hasKey])).toEqual([
      ["openai", "http://localhost:1234/v1", "qwen-coder", false],
      ["openai", llm.url, "local-model", true],
    ]);
    const picked = now.endpoints[1]!.id;
    expect((await chatUse())!.override).toEqual({ connection: picked });
    // The key went with it: the chat reaches the server as it did before.
    llm.script = [{ text: "Still here." }];
    const { items } = await say("hello");
    expect(items.at(-1)).toMatchObject({ kind: "text", text: "Still here." });
    expect(llm.requests[0]!.key).toBe(KEY);
    // Never in a settings file, and what was saved stays for a version put back.
    const file = JSON.stringify(await readState(root));
    expect(file).not.toContain(KEY);
    expect(await jiraSettings()).toMatchObject({ [HANDED_OVER_KEY]: true, [OLD_PICKED_KEY]: "m2" });
    expect((await jiraSettings())[OLD_MODELS_KEY]).toHaveLength(2);
    expect(await secretStore("jira.llm").load()).toEqual({ m2: KEY });
  });

  test("once: a later start adds nothing, and a server removed since stays removed", async () => {
    llm = llmStub("openai");
    await leaveOldModels(llm);
    await restart();
    const [first, second] = (await ai.describe()).endpoints;
    await ai.endpoints.remove(first!.id);
    await restart();
    expect((await ai.describe()).endpoints.map((e) => e.id)).toEqual([second!.id]);
    expect((await chatUse())!.override).toEqual({ connection: second!.id });
  });

  test("a pick the chat already has is kept, a model the service refuses is passed over, and with none picked the first answers", async () => {
    llm = llmStub("openai");
    await leaveOldModels(llm, [{ id: "m3", kind: "openai", baseUrl: "http://localhost:1234/v1", model: "not a model's name" }]);
    const settings = { read: jiraSettings, write: async () => {}, adopt: async () => {} };
    const section = await jiraSettings();
    // None picked: the first saved.
    const unpicked = { ...settings, read: async () => ({ ...section, [OLD_PICKED_KEY]: undefined }) };
    expect(await handOverModels(unpicked, secretStore("jira.llm"), ai)).toBe(2);
    const [first, second] = (await ai.describe()).endpoints;
    expect((await chatUse())!.override).toEqual({ connection: first!.id });
    // Handed over again with another picked: the chat's own pick stays.
    expect(await handOverModels(settings, secretStore("jira.llm"), ai)).toBe(2);
    expect((await ai.describe()).endpoints).toHaveLength(2);
    expect((await chatUse())!.override).toEqual({ connection: first!.id });
    expect(second!.model).toBe("local-model");
  });

  test("nothing saved, nothing handed over or noted; and nothing where the service keeps nothing", async () => {
    await restart();
    expect((await ai.describe()).endpoints).toEqual([]);
    expect(await jiraSettings()).not.toHaveProperty(HANDED_OVER_KEY);
    llm = llmStub("openai");
    await leaveOldModels(llm);
    process.env.DEMO_MODE = "1";
    let wrote = false;
    const settings = { read: jiraSettings, write: async () => void (wrote = true), adopt: async () => {} };
    expect(await handOverModels(settings, secretStore("jira.llm"), ai)).toBe(0);
    expect(wrote).toBe(false);
    delete process.env.DEMO_MODE;
    expect((await ai.describe()).endpoints).toEqual([]);
  });
});

describe("The chat shows views, never writes", () => {
  test("asked for an issue, the model names the view and the plugin fills it from Jira", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "show_issue", args: { key: "ABC-1" } }] }, { text: "ABC-1 has 4h 30m logged in all." }];
    const { events, items } = await say("how much is logged on ABC-1?");
    expect(items.map((i) => i.kind)).toEqual(["user", "block", "text"]);
    expect(events.at(-1)).toEqual({ type: "done" });
    expect(events.some((e) => e.type === "working" && e.tool === "show_issue")).toBe(true);
    // The words arrived in pieces.
    expect(events.filter((e) => e.type === "text").length).toBeGreaterThan(1);
    expect(items[2]).toMatchObject({ kind: "text", text: "ABC-1 has 4h 30m logged in all." });
    const [issue] = blocks(items) as IssueBlock[];
    expect(issue!.issue).toMatchObject({ key: "ABC-1", totalSeconds: 4.5 * HOUR, spentSeconds: 3 * HOUR });
    // The model was offered the pane's tools, and none that writes.
    const offered = (llm.requests[0]!.body.tools as { function: { name: string } }[]).map((t) => t.function.name);
    expect(offered).toEqual(["show_my_issues", "find_issues", "show_issue", "propose_worklog", "propose_worklog_edit", "propose_worklog_delete"]);
    // What it was told of the view: the numbers Jira gave, as text.
    const told = (llm.requests[1]!.body.messages as { role: string; content: string }[]).find((m) => m.role === "tool")!;
    expect(told.content).toContain("4h 30m");
    expect(told.content).toContain("101 |");
    expect(jira.writes()).toEqual([]);
    expect(JSON.stringify(llm.requests)).not.toContain("access-");
  });

  test("a list of issues, and what Jira refuses is told to the model, not thrown", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "show_my_issues", args: {} }, { name: "show_issue", args: { key: "ABC-99" } }] }, { text: "ABC-99 does not exist." }];
    const { items } = await say("show my issues and ABC-99");
    expect(items.map((i) => i.kind)).toEqual(["user", "block", "text"]);
    expect(blocks(items)[0]).toMatchObject({ kind: "issues", title: "My open issues" });
    const told = (llm.requests[1]!.body.messages as { role: string; content: string }[]).filter((m) => m.role === "tool");
    expect(told).toHaveLength(2);
    expect(told[1]!.content).toStartWith("Not done:");
  });

  test(`a model that keeps asking for views is stopped after ${MOST_ROUNDS} rounds`, async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.loop = { calls: [{ name: "show_issue", args: { key: "ABC-3" } }] };
    const { items } = await say("loop");
    expect(llm.requests).toHaveLength(MOST_ROUNDS + 1);
    expect(blocks(items)).toHaveLength(MOST_ROUNDS);
    const last = items.at(-1)!;
    expect(last.kind === "error" && last.text).toContain(`${MOST_ROUNDS} rounds`);
  });

  test("Anthropic's API drives the pane the same way", async () => {
    llm = llmStub("anthropic");
    await saveModel(llm, "anthropic");
    llm.script = [{ text: "Looking.", calls: [{ name: "show_issue", args: { key: "ABC-1" } }] }, { text: "There it is." }];
    const { items } = await say("show ABC-1");
    expect(items.map((i) => i.kind)).toEqual(["user", "text", "block", "text"]);
    expect(items[3]).toMatchObject({ text: "There it is." });
    expect(llm.requests).toHaveLength(2);
    expect(llm.requests[0]!.key).toBe(KEY);
    expect(llm.requests[0]!.body).toMatchObject({ model: "local-model", stream: true });
    expect((llm.requests[0]!.body.tools as { name: string }[]).map((t) => t.name)).toContain("propose_worklog");
    // The tool's answer went back as a tool_result, after the turn that asked for it.
    const second = llm.requests[1]!.body.messages as { role: string; content: { type: string; tool_use_id?: string }[] }[];
    expect(second.at(-2)!.role).toBe("assistant");
    expect(second.at(-1)!.content[0]).toMatchObject({ type: "tool_result", tool_use_id: "toolu_1_1" });
    expect(jira.writes()).toEqual([]);
  });
});

describe("A proposed worklog is written only when confirmed", () => {
  const propose = async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "propose_worklog", args: { key: "ABC-3", time: "2h", date: "2026-12-11", comment: "Pairing" } }] }, { text: "The card is ready." }];
    const { items } = await say("log 2h on ABC-3 for the 11th, pairing");
    return { card: proposalIn(items) };
  };

  test("the model's ask becomes a card, and nothing reaches Jira until its button is pressed", async () => {
    const { card } = await propose();
    expect(card).toMatchObject({ action: "add", state: "open", summary: "Nothing logged yet", draft: { site: SITE, key: "ABC-3", time: "2h", date: "2026-12-11", comment: "Pairing" } });
    expect(jira.writes()).toEqual([]);
    const done = await call<{ proposal: ProposalBlock; issue: IssueBlock }>("POST", `/api/jira/pane/proposals/${card.id}`, {});
    expect(done.status).toBe(200);
    expect(jira.writes()).toHaveLength(1);
    expect(jira.writes()[0]).toMatchObject({ name: "jira_add_worklog", arguments: { issue_key: "ABC-3", time_spent: "2h", comment: "Pairing" } });
    expect(done.body.proposal).toMatchObject({ state: "done", result: "Logged 2h on ABC-3 for 2026-12-11 — 2h in all" });
    expect(done.body.issue.issue.spentSeconds).toBe(2 * HOUR);
    // Pressed twice, written once.
    expect((await call("POST", `/api/jira/pane/proposals/${card.id}`, {})).status).toBe(409);
    expect(jira.writes()).toHaveLength(1);
    expect(proposalIn(await thread()).state).toBe("done");
  });

  test("what the user changed on the card is what is written", async () => {
    const { card } = await propose();
    const done = await call<{ proposal: ProposalBlock }>("POST", `/api/jira/pane/proposals/${card.id}`, { time: "90m", date: "2026-12-10", comment: "Pairing, shorter" });
    expect(jira.writes()[0]!.arguments).toMatchObject({ time_spent: "1h 30m", comment: "Pairing, shorter" });
    expect(String(jira.writes()[0]!.arguments.started)).toStartWith("2026-12-10T09:00");
    expect(done.body.proposal.draft).toMatchObject({ time: "1h 30m", date: "2026-12-10" });
    // A time that is none is refused, and the card stays open.
    const { card: second } = await propose();
    expect((await call("POST", `/api/jira/pane/proposals/${second.id}`, { time: "3d" })).status).toBe(400);
    expect(jira.writes()).toHaveLength(1);
  });

  test("a dismissed card writes nothing, then or later", async () => {
    const { card } = await propose();
    const dismissed = await call<{ proposal: ProposalBlock }>("DELETE", `/api/jira/pane/proposals/${card.id}`);
    expect(dismissed.body.proposal.state).toBe("dismissed");
    expect((await call("POST", `/api/jira/pane/proposals/${card.id}`, {})).status).toBe(409);
    expect(jira.writes()).toEqual([]);
  });

  test("a change or a deletion of another person's worklog is never proposed", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [
      { calls: [{ name: "propose_worklog_delete", args: { key: "ABC-1", worklog_id: "102" } }, { name: "propose_worklog_edit", args: { key: "ABC-1", worklog_id: "101", time: "3h" } }] },
      { text: "One card." },
    ];
    const { items } = await say("delete Pat's worklog and make mine 3h");
    const cards = blocks(items) as ProposalBlock[];
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ action: "edit", draft: { worklogId: "101", time: "3h", date: "2026-12-10", comment: "Pricing rules" }, was: { time: "2h" } });
    const told = (llm.requests[1]!.body.messages as { role: string; content: string }[]).filter((m) => m.role === "tool");
    expect(told[0]!.content).toStartWith("Not done:");
    expect(jira.writes()).toEqual([]);
    await call("POST", `/api/jira/pane/proposals/${cards[0]!.id}`, {});
    expect(jira.writes()).toHaveLength(1);
    expect(jira.writes()[0]).toMatchObject({ name: "jira_update_worklog", arguments: { worklog_id: "101", time_spent: "3h" } });
  });
});

describe("The chat is off until a model that takes tools answers it", () => {
  test("a message of no words is refused, and the pane itself works with no model", async () => {
    expect((await call("POST", "/api/jira/pane/chat", { text: "" })).status).toBe(400);
    expect((await call("POST", "/api/jira/pane/chat", { text: "x".repeat(8001) })).status).toBe(400);
    const { items } = await say("hello");
    expect(items.map((i) => i.kind)).toEqual(["user", "error"]);
    // The pane itself works all the while.
    expect((await openIssue("ABC-1")).issue.key).toBe("ABC-1");
  });
});

describe("The conversation stays on this device", () => {
  test("the thread is there after a restart, with what the model reads next; a card left open has expired", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "propose_worklog", args: { key: "ABC-3", time: "2h" } }] }, { text: "The card is ready." }];
    const { items } = await say("log 2h on ABC-3");
    const card = proposalIn(items);
    await jiraOn(false);
    await jiraOn(true);
    const kept = await thread();
    expect(kept.map((i) => i.kind)).toEqual(["user", "block", "text"]);
    expect(proposalIn(kept).state).toBe("expired");
    expect((await call("POST", `/api/jira/pane/proposals/${card.id}`, {})).status).toBe(409);
    expect(jira.writes()).toEqual([]);
    // The model reads the earlier turns with the next message.
    llm.script = [{ text: "Yes." }];
    await say("did you propose it?");
    const sent = llm.requests.at(-1)!.body.messages as { role: string; content: unknown }[];
    expect(sent.filter((m) => m.role === "user").map((m) => m.content)).toEqual(["log 2h on ABC-3", "did you propose it?"]);
    expect(sent.some((m) => m.role === "tool")).toBe(true);
  });

  test("New chat forgets it", async () => {
    await openIssue("ABC-1");
    expect(await thread()).toHaveLength(1);
    expect((await call<{ items: ThreadItem[] }>("DELETE", "/api/jira/pane/thread")).body.items).toEqual([]);
    await jiraOn(false);
    await jiraOn(true);
    expect(await thread()).toEqual([]);
  });
});

describe("An issue is changed only when confirmed", () => {
  // A server whose tool that updates an issue takes its fields as JSON in text, a transition and a comment (./paneStub.ts).
  beforeEach(async () => {
    jira.tools = [...UPDATE_ISSUE_TOOLS];
    jira.wrapped = true;
    await jiraOn(false);
    await jiraOn(true);
  });

  const changeIn = (items: ThreadItem[]) => blocks(items).find((b): b is ChangeBlock => b.kind === "change")!;
  const told = (request: number) => (llm!.requests[request]!.body.messages as { role: string; content: string }[]).filter((m) => m.role === "tool").map((m) => m.content);
  const confirm = (id: string, body: unknown = {}) => call<{ proposal: ChangeBlock; issue: IssueBlock }>("POST", `/api/jira/pane/proposals/${id}`, body);
  /** Ask the chat to set an issue's epic: the model looks the field up, then proposes. */
  const proposeEpic = async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [
      { calls: [{ name: "find_fields", args: { keyword: "epic" } }] },
      { calls: [{ name: "propose_issue_change", args: { key: "ABC-3", fields: { customfield_10100: "ABC-1" } } }] },
      { text: "The card is ready." },
    ];
    const { items } = await say("set the epic of ABC-3 to ABC-1");
    return { items, card: changeIn(items) };
  };

  test("the model is offered the site's own ways to change an issue, and none where a site's server has no such tool", async () => {
    const { items } = await proposeEpic();
    const offered = llm!.requests[0]!.body.tools as { function: { name: string; parameters: { properties: Record<string, unknown> } } }[];
    expect(offered.map((t) => t.function.name)).toEqual([
      "show_my_issues", "find_issues", "show_issue", "propose_worklog", "propose_worklog_edit", "propose_worklog_delete", "read_issue", "find_fields", "propose_issue_change",
    ]);
    // Every argument of the server's tool but the issue, a worklog's and what it answers with.
    expect(Object.keys(offered.at(-1)!.function.parameters.properties)).toEqual(["key", "fields", "additional_fields", "transition", "comment", "comment_visibility", "site"]);
    expect(String((llm!.requests[0]!.body.messages as { role: string; content: string }[])[0]!.content)).toContain("propose_issue_change");
    // What it looked up is said in the pane, and told to the model as ids.
    expect(items.map((i) => (i.kind === "block" ? i.block.kind : i.kind))).toEqual(["user", "note", "change", "text"]);
    expect(told(1)[0]).toBe(`Fields of ${SITE} (id | name | type):\ncustomfield_10100 | Epic Link | any (gh-epic-link)\ncustomfield_10101 | Epic Name | string (gh-epic-label)`);
  });

  test("a field is set from a card: nothing reaches Jira until its button is pressed, and then the fields go as the tool takes them", async () => {
    const { card } = await proposeEpic();
    expect(card).toMatchObject({ site: SITE, key: "ABC-3", summary: "Nothing logged yet", state: "open", changes: [{ name: "fields", value: '{\n  "customfield_10100": "ABC-1"\n}', json: true }] });
    expect(told(2).at(-1)).toContain("A card is shown to the user: change ABC-3 — fields (customfield_10100).");
    expect(jira.writes()).toEqual([]);
    const done = await confirm(card.id);
    expect(done.status).toBe(200);
    expect(jira.writes()).toEqual([{ name: "jira_update_issue", arguments: { issue_key: "ABC-3", fields: '{"customfield_10100":"ABC-1"}', return_fields: "summary" } }]);
    expect(jira.issues.find((i) => i.key === "ABC-3")!.fields).toEqual({ customfield_10100: "ABC-1" });
    expect(done.body.proposal).toMatchObject({ state: "done", result: "Changed ABC-3: fields (customfield_10100)" });
    expect(done.body.issue.issue.key).toBe("ABC-3");
    // Pressed twice, written once; and the model reads what became of its card.
    expect((await confirm(card.id)).status).toBe(409);
    expect(jira.writes()).toHaveLength(1);
    expect(changeIn(await thread()).state).toBe("done");
    llm!.script = [{ text: "Yes." }];
    await say("did it work?");
    expect(JSON.stringify(llm!.requests.at(-1)!.body.messages)).toContain("The user pressed the card's button. Changed ABC-3: fields (customfield_10100).");
  });

  test("a status, a summary and a comment change in one card, and what the user changed on the card is what is written", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [
      { calls: [{ name: "propose_issue_change", args: { key: "abc-3", fields: '{"summary": "Quote a renewal"}', transition: "In Progress", comment: "Picked up" } }] },
      { text: "The card is ready." },
    ];
    const card = changeIn((await say("start ABC-3, rename it, and say I picked it up")).items);
    expect(card.changes.map((c) => [c.name, c.json ?? false])).toEqual([["fields", true], ["transition", false], ["comment", false]]);
    // The user blanks the comment and rewrites the fields; a name the card did not hold does not join.
    const done = await confirm(card.id, { changes: { fields: '{"summary": "Quote a renewal", "labels": ["renewal"]}', comment: "", worklog: "8h" } });
    expect(done.status).toBe(200);
    expect(jira.writes()[0]!.arguments).toEqual({ issue_key: "ABC-3", fields: '{"summary":"Quote a renewal","labels":["renewal"]}', transition: "In Progress", return_fields: "summary" });
    expect(jira.comments).toEqual([]);
    expect(done.body.proposal.result).toBe("Changed ABC-3: fields (summary, labels), transition");
    expect(done.body.proposal.changes.map((c) => c.name)).toEqual(["fields", "transition"]);
    // The issue is read again, as it is after.
    expect(done.body.issue.issue).toMatchObject({ key: "ABC-3", summary: "Quote a renewal", status: "In Progress" });
  });

  test("the issue is read for the model before a change that depends on what it holds", async () => {
    jira.issues.find((i) => i.key === "ABC-3")!.fields = { labels: ["billing"], customfield_10100: "ABC-1" };
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "read_issue", args: { key: "ABC-3", fields: "labels,customfield_10100" } }] }, { text: "It has one label." }];
    const { items } = await say("which labels does ABC-3 have?");
    expect(jira.calls.find((c) => c.name === "jira_get_issue")!.arguments).toEqual({ issue_key: "ABC-3", fields: "labels,customfield_10100" });
    expect(blocks(items)[0]).toMatchObject({ kind: "note", tone: "info", text: `Read ABC-3 (labels,customfield_10100) on ${SITE} for the model.` });
    expect(told(1)[0]).toStartWith(`ABC-3 on ${SITE}, as Jira holds it:`);
    expect(told(1)[0]).toContain("labels: billing");
    expect(told(1)[0]).toContain("customfield_10100: ABC-1");
    expect(jira.writes()).toEqual([]);
  });

  test("a change the tool has no place for, fields that are no JSON, and an issue Jira does not have are refused, and the model is told why", async () => {
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [
      {
        calls: [
          { name: "propose_issue_change", args: { key: "ABC-3", worklog: "8h" } },
          { name: "propose_issue_change", args: { key: "ABC-3", fields: "the epic is ABC-1" } },
          { name: "propose_issue_change", args: { key: "ABC-99", transition: "Done" } },
          { name: "propose_issue_change", args: { key: "ABC-3" } },
        ],
      },
      { text: "None of these can be proposed." },
    ];
    const { items } = await say("log 8h through the update tool");
    expect(blocks(items)).toEqual([]);
    expect(told(1).map((t) => t.slice(0, 36))).toEqual([
      "Not done: worklog is nothing the too",
      "Not done: fields must be a JSON obje",
      "Not done: Jira has no issue ABC-99, ",
      "Not done: Nothing to change was give",
    ]);
    expect(jira.writes()).toEqual([]);
  });

  test("what is typed on a card is read before Jira is asked, what Jira refuses leaves the card open, and a dismissed or expired card writes nothing", async () => {
    const { card } = await proposeEpic();
    const bad = await confirm(card.id, { changes: { fields: '{"customfield_10100": ' } });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toContain("fields must be a JSON object");
    expect((await confirm(card.id, { changes: { fields: " " } })).body.error).toBe("Nothing is left to change — dismiss the card instead.");
    expect(jira.writes()).toEqual([]);
    // Jira's refusal is said with what it answered; the card can be pressed again.
    jira.override = (c) => (c.name === "jira_update_issue" ? { content: [{ type: "text", text: "Field 'customfield_10100' cannot be set. It is not on the appropriate screen." }], isError: true } : undefined);
    const refused = await confirm(card.id);
    expect(refused.status).toBe(502);
    expect(refused.body.error).toContain("could not change ABC-3: Field 'customfield_10100' cannot be set");
    expect(changeIn(await thread()).state).toBe("open");
    jira.override = null;
    jira.calls.length = 0;
    const dismissed = await call<{ proposal: ChangeBlock }>("DELETE", `/api/jira/pane/proposals/${card.id}`);
    expect(dismissed.body.proposal.state).toBe("dismissed");
    expect((await confirm(card.id)).status).toBe(409);
    // A card left open when the app closes has expired.
    const { card: second } = await proposeEpic();
    await jiraOn(false);
    await jiraOn(true);
    expect(changeIn((await thread()).filter((i) => i.kind === "block" && i.block.id === second.id)).state).toBe("expired");
    expect((await confirm(second.id)).status).toBe(409);
    expect(jira.writes()).toEqual([]);
  });

  test("a site whose server has no tool that changes an issue offers the model none, and proposes no change", async () => {
    jira.tools = jira.tools.filter((t) => t.name !== "jira_update_issue");
    await jiraOn(false);
    await jiraOn(true);
    expect((await pane()).sites[0]!.can).toMatchObject({ change: false, add: false });
    llm = llmStub("openai");
    await saveModel(llm);
    llm.script = [{ calls: [{ name: "propose_issue_change", args: { key: "ABC-3", transition: "Done" } }] }, { text: "This site cannot." }];
    const { items } = await say("close ABC-3");
    expect((llm.requests[0]!.body.tools as { function: { name: string } }[]).map((t) => t.function.name)).not.toContain("propose_issue_change");
    expect(String((llm.requests[0]!.body.messages as { content: string }[])[0]!.content)).not.toContain("propose_issue_change");
    expect(blocks(items)).toEqual([]);
    expect(told(1)[0]).toBe(`Not done: ${SITE} has no way to change an issue through its MCP server.`);
    expect(jira.writes()).toEqual([]);
  });
});
