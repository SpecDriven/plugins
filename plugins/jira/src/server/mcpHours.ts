// Hours through a Jira MCP server
// (specs/jira-integration/jira-pane.feature.md "Hours through a site's MCP
// server", "The tools for hours can be chosen"): which of the server's
// tools searches issues, lists an issue's worklogs, adds, changes and
// deletes one, and says who is signed in; what each is called with; and
// what it answered, as the pane's issues and worklogs. Pure — no call is
// made here. As with the tool that reads an issue (./mcpIssue.ts), servers
// differ in what they name things, so each is recognised by shape: a tool
// by its name without the product's, an argument by the name its schema
// gives it, a number by the field Jira or the server keeps it under.

import { jiraIssueUrl } from "@specdriven/host";
import { dayStarted, sayDuration, startedOn } from "../pane/duration";
import type { Can, IssueHours, IssueRow, Worklog } from "../pane/protocol";
import { bare, issueArguments, pickIssueTool, squash, type McpTool } from "./mcpIssue";

import { ACTION_LABELS, HOURS_ACTIONS, type HoursAction } from "../pane/actions";

export { ACTION_LABELS, HOURS_ACTIONS, type HoursAction };

/** What a tool for each action is called, without the product's name, most likely first. */
const NAMES: Record<HoursAction, string[]> = {
  search: ["search", "searchissues", "searchissuesusingjql", "searchusingjql", "jqlsearch", "searchjql", "searchbyjql", "issuesearch", "findissues", "queryissues"],
  worklogs: ["getworklog", "getworklogs", "getissueworklog", "getissueworklogs", "listworklogs", "listissueworklogs", "issueworklogs", "worklogs", "readworklogs"],
  add: ["addworklog", "addworklogtoissue", "addissueworklog", "createworklog", "createissueworklog", "logwork", "worklogadd"],
  edit: ["updateworklog", "editworklog", "updateissueworklog", "worklogupdate"],
  remove: ["deleteworklog", "removeworklog", "deleteissueworklog", "worklogdelete"],
  whoami: ["myself", "getmyself", "whoami", "getcurrentuser", "currentuser", "userinfo", "getuserinfo", "getme", "me"],
};

/** The tool for an action: the one chosen in Settings when the server still has it, else the first whose name says so. */
export function pickHoursTool(tools: McpTool[], action: HoursAction, chosen?: string): McpTool | null {
  if (chosen) return tools.find((t) => t.name === chosen) ?? null;
  for (const name of NAMES[action]) {
    const found = tools.find((t) => bare(t.name) === name);
    if (found) return found;
  }
  return null;
}

/** The tools the pane uses on one server. */
export type HoursTools = Record<HoursAction, McpTool | null> & { issue: McpTool | null };

export interface ChosenTools {
  /** The tool that reads an issue. */
  tool?: string;
  tools?: Partial<Record<HoursAction, string>>;
}

export function pickHoursTools(tools: McpTool[], chosen: ChosenTools = {}): HoursTools {
  const picked = { issue: pickIssueTool(tools, chosen.tool) } as HoursTools;
  for (const action of HOURS_ACTIONS) picked[action] = pickHoursTool(tools, action, chosen.tools?.[action]);
  return picked;
}

/**
 * What a server's tools let the pane do. A worklog is changed or deleted
 * only when the plugin can tell it is the user's own, which takes a tool
 * that lists worklogs and one that says who is signed in.
 */
export function canWith(tools: HoursTools): Can {
  const own = tools.worklogs !== null && tools.whoami !== null;
  return {
    list: tools.search !== null,
    read: tools.search !== null || tools.issue !== null,
    add: tools.add !== null,
    edit: tools.edit !== null && own,
    remove: tools.remove !== null && own,
  };
}

// --- What a tool is called with ----------------------------------------------------

type Properties = Record<string, { type?: unknown } | undefined>;
const properties = (tool: McpTool): Properties => (tool.inputSchema?.properties ?? {}) as Properties;

/** The argument of a tool's schema named one of these, most likely first. */
function argument(tool: McpTool, wanted: string[]): string | undefined {
  const names = Object.keys(properties(tool));
  for (const want of wanted) {
    const found = names.find((n) => squash(n) === want);
    if (found) return found;
  }
  return undefined;
}

/** Whether a schema's argument takes a list. */
const takesList = (tool: McpTool, name: string) => {
  const type = properties(tool)[name]?.type;
  return type === "array" || (Array.isArray(type) && type.includes("array"));
};

/** The site under `cloudId`, for a server that reads more than one. */
function siteArgument(tool: McpTool, base: string): Record<string, unknown> {
  const site = argument(tool, ["cloudid"]);
  return site ? { [site]: new URL(base).origin } : {};
}

/** The fields the pane reads of an issue. */
export const HOURS_FIELDS = ["summary", "status", "issuetype", "timespent", "aggregatetimespent", "parent"];

/** The most issues a list holds. */
export const MOST_ISSUES = 50;

/** What a search tool is called with for a JQL query; null when its schema names no argument a query goes in. */
export function searchArguments(tool: McpTool, base: string, jql: string): Record<string, unknown> | null {
  const query = argument(tool, ["jql", "jqlquery", "query", "q", "searchstring"]);
  if (!query) return null;
  const fields = argument(tool, ["fields"]);
  const limit = argument(tool, ["limit", "maxresults", "pagesize"]);
  return {
    [query]: jql,
    ...(fields ? { [fields]: takesList(tool, fields) ? HOURS_FIELDS : HOURS_FIELDS.join(",") } : {}),
    ...(limit ? { [limit]: MOST_ISSUES } : {}),
    ...siteArgument(tool, base),
  };
}

/** A worklog as it is written: how long, the day it started, and what was done. */
export interface WorklogEntry {
  seconds: number;
  /** `yyyy-mm-dd`. */
  day: string;
  comment: string;
}

/**
 * What a tool that adds or changes a worklog is called with: the issue's
 * key, the time — in seconds where the schema takes a number of them, else
 * as Jira writes it, "1h 30m" — when it started and the comment, each under
 * the argument the schema names for it, and for a change the worklog's id.
 * Null when the schema has no place for the issue, the time, or the id.
 */
export function worklogArguments(
  tool: McpTool,
  issue: { base: string; key: string },
  entry: WorklogEntry,
  worklogId?: string,
): Record<string, unknown> | null {
  const args = issueArguments(tool, issue);
  if (!args) return null;
  const seconds = argument(tool, ["timespentseconds", "seconds", "durationseconds"]);
  const time = argument(tool, ["timespent", "time", "duration", "timelogged"]);
  if (!seconds && !time) return null;
  if (seconds) args[seconds] = entry.seconds;
  else args[time!] = sayDuration(entry.seconds);
  const started = argument(tool, ["started", "startedat", "starttime", "startdate", "datestarted", "start", "date"]);
  if (started) args[started] = startedOn(entry.day);
  const comment = argument(tool, ["comment", "commentbody", "worklogcomment", "description", "note"]);
  if (comment && entry.comment) args[comment] = entry.comment;
  if (worklogId !== undefined) {
    const id = argument(tool, ["worklogid", "worklog", "id"]);
    if (!id) return null;
    args[id] = worklogId;
  }
  return args;
}

/** What a tool that deletes a worklog is called with; null when its schema names no place for the issue or the id. */
export function removeArguments(tool: McpTool, issue: { base: string; key: string }, worklogId: string): Record<string, unknown> | null {
  const args = issueArguments(tool, issue);
  const id = argument(tool, ["worklogid", "worklog", "id"]);
  if (!args || !id || id in args) return null;
  return { ...args, [id]: worklogId };
}

/** What a tool with no argument but the site is called with: who is signed in. */
export const whoamiArguments = (tool: McpTool, base: string): Record<string, unknown> => siteArgument(tool, base);

// --- What a tool answered ----------------------------------------------------------

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** A field of an object by any of its spellings: `timeSpentSeconds`, `time_spent_seconds`. */
function field(object: Json, ...wanted: string[]): unknown {
  for (const want of wanted) {
    for (const [key, value] of Object.entries(object)) {
      if (squash(key) === want && value !== null && value !== undefined) return value;
    }
  }
  return undefined;
}

/** A person, a status, a type: its name, whether Jira answered an object or the server a string. */
function nameOf(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!isObject(value)) return "";
  const name = field(value, "displayname", "name", "value", "emailaddress", "email");
  return typeof name === "string" ? name.trim() : "";
}

/**
 * A time as seconds: a number is seconds, and words are read as Jira writes
 * hours and minutes ("2h 30m"). Null for anything else — a time in days or
 * weeks above all, whose length only that Jira knows.
 */
export function secondsOf(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) return Math.round(value);
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (/^\d+$/.test(text)) return Number(text);
  const parts = /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?$/.exec(text);
  if (!parts || parts.slice(1).every((p) => p === undefined)) return null;
  return Math.round(Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0));
}

/** The first of an object's fields that is a time, as seconds. */
function timeOf(object: Json, ...wanted: string[]): number | null {
  for (const want of wanted) {
    const seconds = secondsOf(field(object, want));
    if (seconds !== null) return seconds;
  }
  return null;
}

/** An issue's row from what a tool answered of it: Jira's own JSON, with its `fields`, or a server's trimmed one. */
export function issueRow(base: string, raw: unknown): IssueRow | null {
  if (!isObject(raw)) return null;
  const key = field(raw, "key", "issuekey");
  if (typeof key !== "string" || !key.trim()) return null;
  const nested = field(raw, "fields");
  const fields = isObject(nested) ? { ...raw, ...nested } : raw;
  const tracking = field(fields, "timetracking");
  const tracked = isObject(tracking) ? tracking : {};
  const spent = timeOf(fields, "timespent", "timespentseconds") ?? timeOf(tracked, "timespentseconds", "timespent");
  const total = timeOf(fields, "aggregatetimespent", "aggregatetimespentseconds", "totaltimespent");
  const summary = field(fields, "summary", "title");
  return {
    key: key.trim(),
    url: jiraIssueUrl(base, key.trim()),
    summary: typeof summary === "string" ? summary : "",
    status: nameOf(field(fields, "status")),
    type: nameOf(field(fields, "issuetype", "type")),
    spentSeconds: spent,
    totalSeconds: total,
  };
}

/** The key of the issue a row is a sub-task of, when its answer says. */
function parentOf(raw: unknown): string | null {
  if (!isObject(raw)) return null;
  const nested = field(raw, "fields");
  const parent = field(isObject(nested) ? { ...raw, ...nested } : raw, "parent");
  const key = isObject(parent) ? field(parent, "key") : parent;
  return typeof key === "string" && key ? key : null;
}

/** The list a tool answered with: the answer itself, or the first of these fields that holds one. */
function listIn(answer: unknown, ...wanted: string[]): unknown[] | null {
  if (Array.isArray(answer)) return answer;
  if (!isObject(answer)) return null;
  for (const want of wanted) {
    const value = field(answer, want);
    if (Array.isArray(value)) return value;
    // Jira nests an issue's worklogs: `worklog.worklogs`.
    if (isObject(value)) {
      const inner = listIn(value, ...wanted);
      if (inner) return inner;
    }
  }
  return null;
}

/**
 * What a tool answered, said in a few words — for an error that cannot read
 * it: "text of 312 characters", "a list of 3 objects", "an object with the
 * fields total, startAt, values".
 */
export function shapeOf(answer: unknown): string {
  if (typeof answer === "string") return answer.trim() ? `text of ${answer.trim().length} characters` : "nothing";
  if (Array.isArray(answer)) {
    const kinds = [...new Set(answer.map((v) => (v === null ? "null" : Array.isArray(v) ? "list" : typeof v === "object" ? "object" : typeof v)))];
    return answer.length === 0 ? "an empty list" : `a list of ${answer.length} ${kinds.join(" and ")}${answer.length === 1 ? "" : "s"}`;
  }
  if (isObject(answer)) {
    const keys = Object.keys(answer);
    if (keys.length === 0) return "an empty object";
    const shown = keys.slice(0, 12).join(", ");
    return `an object with the fields ${shown}${keys.length > 12 ? ` and ${keys.length - 12} more` : ""}`;
  }
  return answer === null || answer === undefined ? "nothing" : `the ${typeof answer} ${String(answer)}`;
}

/** The issues a search answered; null when the answer is no list of issues. */
export function issueRows(base: string, answer: unknown): IssueRow[] | null {
  const list = listIn(answer, "issues", "results", "items", "data");
  if (!list) return null;
  return list.map((raw) => issueRow(base, raw)).filter((row): row is IssueRow => row !== null);
}

/**
 * An issue with its sub-tasks, from a search for the issue and whatever has
 * it as its parent. Where Jira gave no Σ for the issue, it is the issue's
 * own time and its sub-tasks'.
 */
export function issueWithSubtasks(base: string, key: string, answer: unknown): IssueHours | null {
  const list = listIn(answer, "issues", "results", "items", "data") ?? (isObject(answer) ? [answer] : []);
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const own = list.map((raw) => issueRow(base, raw)).find((row) => row !== null && same(row.key, key));
  if (!own) return null;
  const subtasks = list
    .filter((raw) => {
      const parent = parentOf(raw);
      return parent !== null && same(parent, key);
    })
    .map((raw) => issueRow(base, raw))
    .filter((row): row is IssueRow => row !== null)
    // A sub-task has none of its own: its total is what is logged on it.
    .map((row) => ({ ...row, totalSeconds: row.spentSeconds }));
  // Jira gives no time where nothing is logged: among times it did give, such a one counts as none.
  let total = own.totalSeconds;
  const times = [own.spentSeconds, ...subtasks.map((s) => s.spentSeconds)];
  if (total === null && times.some((t) => t !== null)) total = times.reduce<number>((sum, t) => sum + (t ?? 0), 0);
  return { ...own, totalSeconds: total, subtasks };
}

/** Who is signed in, by every name a worklog might carry for its author. */
export interface Me {
  name: string;
  ids: string[];
}

const ID_FIELDS = ["accountid", "key", "name", "username", "emailaddress", "email", "id"];

function idsOf(person: Json): string[] {
  return ID_FIELDS.map((f) => field(person, f)).filter((v): v is string => typeof v === "string" && v.trim() !== "").map((v) => v.trim().toLowerCase());
}

/** Who a tool said is signed in; null when its answer names nobody. */
export function meFrom(answer: unknown): Me | null {
  if (!isObject(answer)) return null;
  const nested = field(answer, "user", "data");
  const person = isObject(nested) ? nested : answer;
  const ids = idsOf(person);
  const name = nameOf(person);
  return ids.length > 0 || name ? { name: name || ids[0]!, ids } : null;
}

/** Whether a worklog's author is who is signed in: by an id both carry, else by the name shown. */
function isMine(author: unknown, me: Me | null): boolean {
  if (!me) return false;
  if (isObject(author)) {
    const ids = idsOf(author);
    if (ids.length > 0 && me.ids.length > 0) return ids.some((id) => me.ids.includes(id));
  }
  const name = nameOf(author);
  return name !== "" && name.toLowerCase() === me.name.toLowerCase();
}

/** The words in a comment: a string as it is, Atlassian's document format as its text. */
function commentText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(commentText).filter(Boolean).join(" ");
  if (!isObject(value)) return "";
  if (typeof value.text === "string") return value.text;
  return commentText(value.content);
}

/** When a worklog started, as ISO 8601; empty when the answer gives no date. */
function startedOf(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  const at = new Date(value.trim().replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(at.getTime()) ? "" : at.toISOString();
}

/** The worklogs a tool answered, newest first; null when the answer is no list of worklogs. */
export function worklogsFrom(answer: unknown, me: Me | null): Worklog[] | null {
  const list = listIn(answer, "worklogs", "worklog", "results", "items", "data");
  if (!list) return null;
  const out: Worklog[] = [];
  for (const raw of list) {
    if (!isObject(raw)) continue;
    const id = field(raw, "id", "worklogid");
    const seconds = timeOf(raw, "timespentseconds", "timespent", "seconds", "duration");
    if ((typeof id !== "string" && typeof id !== "number") || seconds === null) continue;
    const author = field(raw, "author", "updateauthor", "user");
    out.push({
      id: String(id),
      author: nameOf(author),
      mine: isMine(author, me),
      started: startedOf(field(raw, "started", "startdate", "start", "created")),
      seconds,
      comment: commentText(field(raw, "comment", "description")),
    });
  }
  return out.sort((a, b) => b.started.localeCompare(a.started));
}

/** The day a worklog started, in the device's time zone; empty when it has no date. */
export const worklogDay = (worklog: Worklog): string => (worklog.started ? dayStarted(worklog.started) : "");

/** JQL for a quoted value: a key, a name. */
export const jqlString = (value: string) => `"${value.replace(/["\\]/g, "\\$&")}"`;

/** The issues assigned to whoever is signed in that are not resolved, most recently updated first. */
export const MY_OPEN_ISSUES = "assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC";

/** An issue and what has it as its parent. */
export const issueAndSubtasks = (key: string) => `key = ${jqlString(key)} OR parent = ${jqlString(key)}`;
