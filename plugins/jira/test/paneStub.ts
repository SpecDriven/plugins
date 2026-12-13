// A Jira MCP server for the Jira pane's tests: a loopback stub that speaks
// streamable HTTP, asks for no sign-in, and keeps a few issues with their
// worklogs behind tools named as a common Jira MCP server names them. Every
// tool call is noted, so a test can say what reached "Jira" — a write above
// all — and what did not.

import type { McpTool } from "../src/server/mcpIssue";

export interface StubWorklog {
  id: string;
  author: { name: string; displayName: string };
  started: string;
  timeSpentSeconds: number;
  comment: string;
}

export interface StubIssue {
  key: string;
  summary: string;
  status: string;
  parent?: string;
  worklogs: StubWorklog[];
}

const s = (description = "") => ({ type: "string", description });

/** The tools of a server that does everything the pane asks. */
export const ALL_TOOLS: McpTool[] = [
  { name: "jira_search", inputSchema: { properties: { jql: s(), fields: s(), limit: { type: "number" } }, required: ["jql"] } },
  { name: "jira_get_issue", inputSchema: { properties: { issue_key: s() }, required: ["issue_key"] } },
  { name: "jira_get_worklog", inputSchema: { properties: { issue_key: s() }, required: ["issue_key"] } },
  { name: "jira_add_worklog", inputSchema: { properties: { issue_key: s(), time_spent: s(), comment: s(), started: s() }, required: ["issue_key", "time_spent"] } },
  {
    name: "jira_update_worklog",
    inputSchema: { properties: { issue_key: s(), worklog_id: s(), time_spent: s(), comment: s(), started: s() }, required: ["issue_key", "worklog_id"] },
  },
  { name: "jira_delete_worklog", inputSchema: { properties: { issue_key: s(), worklog_id: s() }, required: ["issue_key", "worklog_id"] } },
  { name: "jira_get_myself", inputSchema: { properties: {} } },
];

export const ME = { name: "dvydra", displayName: "David V" };
export const PAT = { name: "pat", displayName: "Pat Example" };

/** "1h 30m" as seconds, the way Jira reads what a tool hands it. */
const seconds = (text: string) => {
  const parts = /^(?:(\d+)h)?\s*(?:(\d+)m)?$/.exec(text.trim());
  return Number(parts?.[1] ?? 0) * 3600 + Number(parts?.[2] ?? 0) * 60;
};

export interface PaneStub {
  url: string;
  tools: McpTool[];
  issues: StubIssue[];
  /** Every tool call, in order. */
  calls: { name: string; arguments: Record<string, unknown> }[];
  /** The calls that write. */
  writes(): { name: string; arguments: Record<string, unknown> }[];
  /** What a tool answers in the place of the stub's own answer, when set. */
  override: ((call: { name: string; arguments: Record<string, unknown> }) => unknown | undefined) | null;
  stop(): void;
}

const text = (value: unknown) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] });
const refuse = (message: string) => ({ content: [{ type: "text", text: message }], isError: true });

export function paneStub(): PaneStub {
  let nextId = 500;
  const stub: PaneStub = {
    url: "",
    tools: [...ALL_TOOLS],
    issues: [
      {
        key: "ABC-1",
        summary: "Quote a policy",
        status: "In Progress",
        worklogs: [
          { id: "101", author: ME, started: "2026-12-10T09:00:00.000+0000", timeSpentSeconds: 7200, comment: "Pricing rules" },
          { id: "102", author: PAT, started: "2026-12-09T09:00:00.000+0000", timeSpentSeconds: 3600, comment: "Review" },
        ],
      },
      { key: "ABC-2", summary: "Quote sub-task", status: "Open", parent: "ABC-1", worklogs: [{ id: "201", author: ME, started: "2026-12-08T09:00:00.000+0000", timeSpentSeconds: 5400, comment: "" }] },
      { key: "ABC-3", summary: "Nothing logged yet", status: "Open", worklogs: [] },
    ],
    calls: [],
    writes: () => stub.calls.filter((c) => /add|update|delete/.test(c.name)),
    override: null,
    stop: () => server.stop(true),
  };
  const spent = (issue: StubIssue) => issue.worklogs.reduce((sum, w) => sum + w.timeSpentSeconds, 0);
  const raw = (issue: StubIssue) => {
    const own = spent(issue);
    const all = own + stub.issues.filter((i) => i.parent === issue.key).reduce((sum, i) => sum + spent(i), 0);
    return {
      key: issue.key,
      fields: {
        summary: issue.summary,
        status: { name: issue.status },
        issuetype: { name: issue.parent ? "Sub-task" : "Story" },
        // Jira gives null, not 0, where nothing is logged.
        timespent: own || null,
        aggregatetimespent: all || null,
        ...(issue.parent ? { parent: { key: issue.parent } } : {}),
      },
    };
  };
  const answer = (call: { name: string; arguments: Record<string, unknown> }): unknown => {
    const over = stub.override?.(call);
    if (over !== undefined) return over;
    const a = call.arguments;
    const issue = stub.issues.find((i) => i.key === a.issue_key);
    switch (call.name) {
      case "jira_search": {
        const jql = String(a.jql);
        const one = /^key = "([A-Z]+-\d+)" OR parent = "\1"$/.exec(jql)?.[1];
        const found = one ? stub.issues.filter((i) => i.key === one || i.parent === one) : stub.issues.filter((i) => !i.parent);
        return text({ total: found.length, issues: found.map(raw) });
      }
      case "jira_get_myself":
        return text(ME);
      case "jira_get_issue":
        return issue ? text(raw(issue)) : refuse(`Issue ${String(a.issue_key)} does not exist`);
      case "jira_get_worklog":
        return issue ? text({ worklogs: issue.worklogs }) : refuse(`Issue ${String(a.issue_key)} does not exist`);
      case "jira_add_worklog": {
        if (!issue) return refuse(`Issue ${String(a.issue_key)} does not exist`);
        const worklog = { id: String(nextId++), author: ME, started: String(a.started ?? ""), timeSpentSeconds: seconds(String(a.time_spent)), comment: String(a.comment ?? "") };
        issue.worklogs.push(worklog);
        return text(worklog);
      }
      case "jira_update_worklog": {
        const worklog = issue?.worklogs.find((w) => w.id === a.worklog_id);
        if (!worklog) return refuse("Worklog not found");
        if (a.time_spent !== undefined) worklog.timeSpentSeconds = seconds(String(a.time_spent));
        if (a.started !== undefined) worklog.started = String(a.started);
        if (a.comment !== undefined) worklog.comment = String(a.comment);
        return text(worklog);
      }
      case "jira_delete_worklog": {
        if (!issue?.worklogs.some((w) => w.id === a.worklog_id)) return refuse("Worklog not found");
        issue.worklogs = issue.worklogs.filter((w) => w.id !== a.worklog_id);
        return text("Deleted");
      }
      default:
        return refuse(`No tool ${call.name}`);
    }
  };
  const rpc = (id: unknown, result: unknown) => Response.json({ jsonrpc: "2.0", id, result });
  const server = Bun.serve({
    port: 0,
    async fetch(req) {
      if (new URL(req.url).pathname !== "/mcp") return new Response("Not found", { status: 404 });
      if (req.method !== "POST") return new Response(null, { status: 405 });
      const message = (await req.json()) as { id?: unknown; method: string; params?: Record<string, unknown> };
      if (message.id === undefined) return new Response(null, { status: 202 });
      if (message.method === "initialize") {
        return rpc(message.id, { protocolVersion: message.params!.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: "jira-pane-stub", version: "1" } });
      }
      if (message.method === "tools/list") return rpc(message.id, { tools: stub.tools.map((t) => ({ ...t, inputSchema: { type: "object", ...t.inputSchema } })) });
      if (message.method === "tools/call") {
        const call = message.params as { name: string; arguments: Record<string, unknown> };
        stub.calls.push(call);
        return rpc(message.id, answer(call));
      }
      return Response.json({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Method not found" } });
    },
  });
  stub.url = `http://127.0.0.1:${server.port}/mcp`;
  return stub;
}
