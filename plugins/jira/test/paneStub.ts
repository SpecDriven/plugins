// A Jira MCP server for the Jira pane's tests: a loopback stub that speaks
// streamable HTTP, asks for no sign-in, and keeps a few issues with their
// worklogs behind tools named as a common Jira MCP server names them. Every
// tool call is noted, so a test can say what reached "Jira" — a write above
// all — and what did not.
//
// It can also stand in for a server of another make (`wrapped`): one built
// on FastMCP that hands every answer over as text wrapped in one field,
// trims an issue to a few fields of its own naming, gives an issue's time
// only in words and in its worklogs, and has no tool that only adds a
// worklog — work is logged through the tool that updates an issue. That
// tool also changes the issue: its fields, handed over as JSON in text, its
// status and a comment; and a tool of this make finds a field by its name.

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
  /** What else the issue holds, by Jira's field ids — set by the tool that updates an issue. */
  fields?: Record<string, unknown>;
}

/** The fields the server of the other make knows, as Jira lists them. */
export const STUB_FIELDS = [
  { id: "summary", name: "Summary", custom: false, schema: { type: "string" } },
  { id: "labels", name: "Labels", custom: false, schema: { type: "array" } },
  { id: "customfield_10100", name: "Epic Link", custom: true, schema: { type: "any", custom: "com.pyxis.greenhopper.jira:gh-epic-link" } },
  { id: "customfield_10101", name: "Epic Name", custom: true, schema: { type: "string", custom: "com.pyxis.greenhopper.jira:gh-epic-label" } },
  { id: "customfield_10200", name: "Story Points", custom: true, schema: { type: "number" } },
];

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

/**
 * The tools of a server that logs work through the tool that updates an
 * issue: that tool's `comment` is a comment on the issue, and no tool says
 * who is signed in — the one about users must be told whom to look up.
 */
export const UPDATE_ISSUE_TOOLS: McpTool[] = [
  { name: "jira_get_user_profile", inputSchema: { properties: { user_identifier: s() }, required: ["user_identifier"] } },
  { name: "jira_get_issue", inputSchema: { properties: { issue_key: s(), fields: s(), expand: s(), comment_limit: { type: "integer" }, include: s() }, required: ["issue_key"] } },
  { name: "jira_search", inputSchema: { properties: { jql: s(), fields: s(), limit: { type: "integer" }, start_at: { type: "integer" }, expand: s() }, required: ["jql"] } },
  { name: "jira_search_fields", inputSchema: { properties: { keyword: s(), limit: { type: "integer" } } } },
  { name: "jira_get_worklog", inputSchema: { properties: { issue_key: s() }, required: ["issue_key"] } },
  {
    name: "jira_update_issue",
    description: "Update an issue and optionally transition, comment, and log work.",
    inputSchema: {
      properties: {
        issue_key: s(),
        fields: s("JSON string of fields to update."),
        additional_fields: s(),
        transition: s(),
        comment: s("(Optional) Comment text in Markdown format."),
        comment_visibility: s(),
        worklog: s("(Optional) Time spent to log, such as '1h 30m'."),
        worklog_started: s("(Optional) ISO datetime when the worklog started."),
        return_fields: s(),
      },
      required: ["issue_key"],
    },
  },
  { name: "jira_add_comment", inputSchema: { properties: { issue_key: s(), body: s() }, required: ["issue_key", "body"] } },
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
  /** Answer as a server of the other make does: see the head of this file. Set together with `tools = UPDATE_ISSUE_TOOLS`. */
  wrapped: boolean;
  /** Comments put on issues — never a worklog's. */
  comments: { key: string; body: string }[];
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
    wrapped: false,
    comments: [],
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
  // --- The other make ------------------------------------------------------------
  /** Every answer as text, and the same text wrapped in one field as its structured content. */
  const wrap = (value: unknown) => {
    const result = JSON.stringify(value, null, 2);
    return { content: [{ type: "text", text: result }], structuredContent: { result } };
  };
  /** A time as Jira says it where a day is eight hours: "1d 2h". */
  const jiraWords = (total: number) => {
    const d = Math.floor(total / 28800);
    const h = Math.floor((total % 28800) / 3600);
    const m = Math.floor((total % 3600) / 60);
    return [d && `${d}d`, h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ") || "0h";
  };
  /** An issue as this make trims it: only what was asked for, under its own names. */
  const trimmed = (issue: StubIssue, fields: string) => {
    const asked = fields.split(",").map((f) => f.trim());
    const own = spent(issue);
    return {
      id: `9${issue.key.replace(/\D/g, "")}`,
      key: issue.key,
      summary: issue.summary,
      browse_url: `https://jira.acme.com/browse/${issue.key}`,
      status: { name: issue.status, category: issue.status, color: "default" },
      issue_type: { name: issue.parent ? "Sub-Task" : "Story" },
      ...(issue.parent && asked.includes("parent") ? { parent: { id: "1", key: issue.parent, self: "https://jira.acme.com/rest/api/2/issue/1" } } : {}),
      // Jira hands over the first twenty worklogs of an issue, with how many there are.
      ...(asked.includes("worklog") ? { worklog: { startAt: 0, maxResults: 20, total: issue.worklogs.length, worklogs: issue.worklogs.slice(0, 20) } } : {}),
      ...(asked.includes("timetracking") && own ? { timetracking: { original_estimate: "0h", remaining_estimate: "0h", time_spent: jiraWords(own) } } : {}),
      // What the update tool set, where it was asked for by its id — or all of it.
      ...Object.fromEntries(Object.entries(issue.fields ?? {}).filter(([id]) => asked.includes("*all") || asked.includes(id))),
    };
  };
  const answerWrapped = (call: { name: string; arguments: Record<string, unknown> }): unknown => {
    const a = call.arguments;
    const issue = stub.issues.find((i) => i.key === a.issue_key);
    const missing = () => ({ ...refuse(`Issue ${String(a.issue_key)} does not exist`), structuredContent: undefined });
    switch (call.name) {
      case "jira_search": {
        const jql = String(a.jql);
        const one = /^key = "([A-Z]+-\d+)" OR parent = "\1"$/.exec(jql)?.[1];
        const found = one ? stub.issues.filter((i) => i.key === one || i.parent === one) : stub.issues.filter((i) => !i.parent);
        return wrap({ total: found.length, start_at: 0, max_results: Number(a.limit ?? 10), issues: found.map((i) => trimmed(i, String(a.fields ?? "summary,status,issuetype"))) });
      }
      case "jira_get_issue":
        return issue ? wrap(trimmed(issue, String(a.fields ?? "summary,status,issuetype"))) : missing();
      case "jira_get_worklog":
        if (!issue) return missing();
        return wrap({
          worklogs: issue.worklogs.map((w) => ({
            id: w.id,
            comment: w.comment,
            // A date as Python writes one.
            started: w.started.replace("T", " ").replace(/\.000([+-]\d{2})(\d{2})$/, "$1:$2"),
            time_spent: jiraWords(w.timeSpentSeconds),
            time_spent_seconds: w.timeSpentSeconds,
            author: w.author.displayName,
          })),
        });
      case "jira_update_issue": {
        if (!issue) return missing();
        // Fields come as JSON written in text; an object is refused, as this make's validation does.
        for (const given of [a.fields, a.additional_fields]) {
          if (given === undefined) continue;
          if (typeof given !== "string") return refuse("1 validation error for call[update_issue]\nfields\n  Input should be a valid string");
          const { summary, ...rest } = JSON.parse(given) as Record<string, unknown>;
          if (typeof summary === "string") issue.summary = summary;
          issue.fields = { ...issue.fields, ...rest };
        }
        if (a.transition !== undefined) {
          if (!["Open", "In Progress", "Done"].includes(String(a.transition))) return refuse(`Transition '${String(a.transition)}' is not available for ${issue.key}`);
          issue.status = String(a.transition);
        }
        if (a.comment !== undefined) stub.comments.push({ key: issue.key, body: String(a.comment) });
        if (a.worklog !== undefined) {
          issue.worklogs.push({ id: String(nextId++), author: ME, started: String(a.worklog_started ?? "2026-12-12T09:00:00.000+0000"), timeSpentSeconds: seconds(String(a.worklog)), comment: "" });
        }
        return wrap({ message: "Issue updated successfully", issue: { key: issue.key, summary: issue.summary } });
      }
      case "jira_search_fields": {
        const keyword = String(a.keyword ?? "").toLowerCase();
        return wrap(STUB_FIELDS.filter((f) => f.name.toLowerCase().includes(keyword)).slice(0, Number(a.limit ?? 10)));
      }
      case "jira_get_user_profile":
        return typeof a.user_identifier === "string" ? wrap({ success: true, user: { name: a.user_identifier } }) : refuse("1 validation error for call[get_user_profile]\nuser_identifier\n  Missing required argument");
      default:
        return refuse(`No tool ${call.name}`);
    }
  };
  const answer = (call: { name: string; arguments: Record<string, unknown> }): unknown => {
    const over = stub.override?.(call);
    if (over !== undefined) return over;
    if (stub.wrapped) return answerWrapped(call);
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
