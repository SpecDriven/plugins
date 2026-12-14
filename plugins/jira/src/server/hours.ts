// The Jira tab's calls to a site's MCP server
// (specs/jira-integration/jira-pane.feature.md "The Jira tab lists my open
// issues with their logged hours", "An issue shows its hours, its
// sub-tasks' and its worklogs", "Hours are logged from an issue's form",
// "Only my own worklogs are edited or deleted", "Hours through a site's MCP
// server"): one session with the server per thing the pane asks — its tools
// listed, the ones for the job found (./mcpHours.ts), called, and their
// answers read. A worklog is the only thing written, and one is changed or
// deleted only after the server's own list said it is the user's.

import { bodyExcerpt } from "@specdriven/host";
import type { Can, IssueHours, IssueRow, Worklog } from "../pane/protocol";
import { JiraError } from "./errors";
import { logged, mcpFailure, needsSignIn, resultExcerpt, withMcpSession, type McpSession } from "./mcp";
import { mcpAuthProvider, noteMcpReached } from "./mcpAuth";
import {
  MY_OPEN_ISSUES,
  canWith,
  issueAndSubtasks,
  issueRows,
  issueWithSubtasks,
  meFrom,
  pickHoursTools,
  removeArguments,
  searchArguments,
  shapeOf,
  takesComment,
  whoamiArguments,
  worklogArguments,
  worklogsFrom,
  type HoursTools,
  type Me,
  type WorklogEntry,
} from "./mcpHours";
import { issueArguments, resultValue, resultWords, type McpTool } from "./mcpIssue";
import type { McpServer } from "./mcpServers";
import { noteMcpTools } from "./mcpSignIn";

/** Who is signed in to each server, once one of its tools said; null where none could. */
const me = new Map<string, Me | null>();

/** Forget who is signed in: to one server, or to all. */
export function forgetHoursState(url?: string): void {
  if (url === undefined) me.clear();
  else me.delete(url);
}

/** Who the plugin last learnt is signed in to a server; empty when it has not. */
export const signedInAs = (url: string): string => me.get(url)?.name ?? "";

/** What a tool said of something it would not do, as the status the route answers. */
const NOT_FOUND = /\b(not found|does not exist|doesn't exist|no such|404)\b/i;
const FORBIDDEN = /\b(permission|not allowed|forbidden|403)\b/i;

/** One session's worth of a server: its tools for hours, and a call that answers JSON where the tool did. */
interface Asking {
  tools: HoursTools;
  /** A tool's answer: what it structured or wrote as JSON — unwrapped, where the server wrapped it — else its words. A JiraError when the tool refused. */
  call(tool: McpTool, args: Record<string, unknown>, doing: string): Promise<unknown>;
  /** Who is signed in; null when no tool says, or the one that does would not. */
  who(): Promise<Me | null>;
}

function answerOf(session: McpSession, server: McpServer): Asking["call"] {
  return async (tool, args, doing) => {
    const result = await session.call(tool.name, args);
    const words = resultWords(result);
    if (result.isError) {
      const said = bodyExcerpt(words || "no reason given").slice(0, 500);
      const status = NOT_FOUND.test(said) ? 404 : FORBIDDEN.test(said) ? 403 : 502;
      throw new JiraError(`The MCP server at ${server.url} could not ${doing}: ${said}`, status, {
        method: "tools/call",
        url: server.url,
        requestBody: callBody(tool, args),
        body: resultExcerpt(result),
        time: new Date().toISOString(),
      });
    }
    return resultValue(result);
  };
}

/** Open a session with a site's server and ask it; what fails is said as the import's failures are. */
async function asking<T>(server: McpServer, ask: (a: Asking) => Promise<T>): Promise<T> {
  try {
    return await withMcpSession(server.url, await mcpAuthProvider(server.url), async (session) => {
      const all = await session.tools();
      noteMcpTools(server.url, all);
      const tools = pickHoursTools(all, server);
      const call = answerOf(session, server);
      const who = async (): Promise<Me | null> => {
        if (me.has(server.url)) return me.get(server.url)!;
        let found: Me | null = null;
        // A tool that must be told whom to look up cannot say who is asking: it is not called.
        const args = tools.whoami ? whoamiArguments(tools.whoami, server.site) : null;
        if (tools.whoami && args) {
          // A view is not lost to a tool that will not say who is asking.
          found = await call(tools.whoami, args, "say who is signed in").then(meFrom, () => null);
        }
        me.set(server.url, found);
        return found;
      };
      const answer = await ask({ tools, call, who });
      await noteMcpReached(server.url);
      return answer;
    });
  } catch (e) {
    throw logged(mcpFailure(e, server.url), server.url);
  }
}

const missing = (server: McpServer, what: string) =>
  new JiraError(`The MCP server at ${server.url} has no tool that ${what} — choose one under Settings → Jira, if it has one by another name.`, 501);

/** The call as an error's details say it: the tool and what it was called with. */
const callBody = (tool: McpTool, args: Record<string, unknown>) => JSON.stringify({ name: tool.name, arguments: args }, null, 2);

/** An answer as an error's details show it: JSON indented, words as they are. */
const answerExcerpt = (answer: unknown) =>
  typeof answer === "string" ? bodyExcerpt(answer) : bodyExcerpt(JSON.stringify(answer, null, 2) ?? String(answer), "application/json");

/**
 * An answer the pane cannot read: what shape it had in the message, and in
 * the details — the error's box and the log — the call and the answer itself.
 */
const unreadable = (server: McpServer, tool: McpTool, args: Record<string, unknown>, what: string, answer: unknown) =>
  new JiraError(`The MCP server's tool ${tool.name} answered in a form ${what} cannot be read from: ${shapeOf(answer)}.`, 502, {
    method: "tools/call",
    url: server.url,
    requestBody: callBody(tool, args),
    contentType: typeof answer === "string" ? "text/plain" : "application/json",
    body: answerExcerpt(answer),
    time: new Date().toISOString(),
  });

/** What a site's server lets the pane do, and who is signed in to it. Asks the server for its tools. */
export async function siteAbilities(server: McpServer): Promise<{ can: Can; user: string }> {
  return asking(server, async ({ tools, who }) => ({ can: canWith(tools), user: (await who())?.name ?? "" }));
}

/** Whether a failure is the server asking for a sign-in. */
export const asksForSignIn = (e: unknown): boolean => needsSignIn(e) || (e instanceof JiraError && e.status === 401);

async function search(
  { tools, call }: Asking,
  server: McpServer,
  jql: string,
): Promise<{ tool: McpTool; args: Record<string, unknown>; answer: unknown }> {
  const tool = tools.search;
  if (!tool) throw missing(server, "searches issues");
  const args = searchArguments(tool, server.site, jql);
  if (!args) throw new JiraError(`The MCP server's tool ${tool.name} names no argument a search goes in — choose another under Settings → Jira.`, 502);
  return { tool, args, answer: await call(tool, args, "search Jira") };
}

/** The issues a JQL query finds, each with its logged hours. */
export async function findIssues(server: McpServer, jql: string): Promise<IssueRow[]> {
  return asking(server, async (a) => {
    const { tool, args, answer } = await search(a, server, jql);
    const rows = issueRows(server.site, answer);
    if (!rows) throw unreadable(server, tool, args, "issues", answer);
    return rows;
  });
}

/** "The Jira tab lists my open issues with their logged hours". */
export const myOpenIssues = (server: McpServer): Promise<IssueRow[]> => findIssues(server, MY_OPEN_ISSUES);

/** An issue as the pane opens it. */
export interface IssueView {
  issue: IssueHours;
  /** Null where the server has no tool that lists them. */
  worklogs: Worklog[] | null;
  can: Can;
}

async function worklogsOf(a: Asking, server: McpServer, key: string): Promise<Worklog[] | null> {
  const tool = a.tools.worklogs;
  if (!tool) return null;
  const args = issueArguments(tool, { base: server.site, key });
  if (!args) return null;
  const answer = await a.call(tool, args, `list the worklogs of ${key}`);
  const list = worklogsFrom(answer, await a.who());
  if (!list) throw unreadable(server, tool, args, "worklogs", answer);
  return list;
}

async function view(a: Asking, server: McpServer, key: string): Promise<IssueView> {
  let issue: IssueHours | null;
  if (a.tools.search) {
    const { answer } = await search(a, server, issueAndSubtasks(key));
    issue = issueWithSubtasks(server.site, key, answer);
  } else {
    const tool = a.tools.issue;
    if (!tool) throw missing(server, "reads an issue");
    const args = issueArguments(tool, { base: server.site, key });
    if (!args) throw new JiraError(`The MCP server's tool ${tool.name} names no argument an issue's key goes in.`, 502);
    issue = issueWithSubtasks(server.site, key, await a.call(tool, args, `read ${key}`));
  }
  if (!issue) throw new JiraError(`Jira has no issue ${key}, or the sign-in cannot see it.`, 404);
  return { issue, worklogs: await worklogsOf(a, server, key), can: canWith(a.tools) };
}

/** "An issue shows its hours, its sub-tasks' and its worklogs". */
export const readIssue = (server: McpServer, key: string): Promise<IssueView> => asking(server, (a) => view(a, server, key));

/** "Hours are logged from an issue's form": a worklog added to an issue, and the issue as it is after. */
export async function addWorklog(server: McpServer, key: string, entry: WorklogEntry): Promise<IssueView> {
  return asking(server, async (a) => {
    const tool = a.tools.add;
    if (!tool) throw missing(server, "adds a worklog");
    const args = worklogArguments(tool, { base: server.site, key }, entry);
    if (!args) throw new JiraError(`The MCP server's tool ${tool.name} names no argument for the issue or the time — choose another under Settings → Jira.`, 502);
    // A comment the tool has no place for is not dropped unsaid, and never put where it would be a comment on the issue.
    if (entry.comment && !takesComment(tool)) {
      throw new JiraError(`The MCP server's tool ${tool.name} has no place for a worklog's comment — log the time without one.`, 400);
    }
    await a.call(tool, args, `log work on ${key}`);
    return view(a, server, key);
  });
}

/** "Only my own worklogs are edited or deleted": the worklog, when the server's list says it is the user's. */
async function own(a: Asking, server: McpServer, key: string, worklogId: string): Promise<Worklog> {
  // Whose a worklog is cannot be told without who is signed in.
  if (!a.tools.whoami) throw missing(server, "says who is signed in");
  if (!a.tools.worklogs) throw missing(server, "lists an issue's worklogs");
  const list = await worklogsOf(a, server, key);
  const worklog = list?.find((w) => w.id === worklogId);
  if (!worklog) throw new JiraError(`${key} has no worklog ${worklogId}.`, 404);
  if (!worklog.mine) throw new JiraError(`That worklog is ${worklog.author || "another person"}'s — only your own are changed or deleted.`, 403);
  return worklog;
}

export async function changeWorklog(server: McpServer, key: string, worklogId: string, entry: WorklogEntry): Promise<IssueView> {
  return asking(server, async (a) => {
    const tool = a.tools.edit;
    if (!tool) throw missing(server, "changes a worklog");
    await own(a, server, key, worklogId);
    const args = worklogArguments(tool, { base: server.site, key }, entry, worklogId);
    if (!args) throw new JiraError(`The MCP server's tool ${tool.name} names no argument for the issue, the worklog or the time.`, 502);
    await a.call(tool, args, `change the worklog on ${key}`);
    return view(a, server, key);
  });
}

export async function removeWorklog(server: McpServer, key: string, worklogId: string): Promise<IssueView> {
  return asking(server, async (a) => {
    const tool = a.tools.remove;
    if (!tool) throw missing(server, "deletes a worklog");
    await own(a, server, key, worklogId);
    const args = removeArguments(tool, { base: server.site, key }, worklogId);
    if (!args) throw new JiraError(`The MCP server's tool ${tool.name} names no argument for the issue or the worklog.`, 502);
    await a.call(tool, args, `delete the worklog on ${key}`);
    return view(a, server, key);
  });
}
