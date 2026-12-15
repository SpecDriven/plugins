// Hours through a Jira MCP server
// (specs/jira-integration/jira-pane.feature.md "Hours through a site's MCP
// server", "The tools for hours can be chosen", "Work is logged through a
// tool that updates an issue", "An issue's time is read where the server
// gives it"): which of the server's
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
import { takesChanges } from "./mcpChange";
import { bare, issueArguments, pickIssueTool, squash, type McpTool } from "./mcpIssue";

import { ACTION_LABELS, HOURS_ACTIONS, type HoursAction } from "../pane/actions";

export { ACTION_LABELS, HOURS_ACTIONS, type HoursAction };

/** What a tool that changes an issue is called: some log work too, where the server has no tool for that alone. */
const ISSUE_UPDATE_TOOLS = ["updateissue", "editissue", "issueupdate", "issueedit", "modifyissue", "changeissue"];

/** What a tool for each action is called, without the product's name, most likely first. */
const NAMES: Record<HoursAction, string[]> = {
  search: ["search", "searchissues", "searchissuesusingjql", "searchusingjql", "jqlsearch", "searchjql", "searchbyjql", "issuesearch", "findissues", "queryissues"],
  worklogs: ["getworklog", "getworklogs", "getissueworklog", "getissueworklogs", "listworklogs", "listissueworklogs", "issueworklogs", "worklogs", "readworklogs"],
  add: ["addworklog", "addworklogtoissue", "addissueworklog", "createworklog", "createissueworklog", "logwork", "worklogadd"],
  edit: ["updateworklog", "editworklog", "updateissueworklog", "worklogupdate"],
  remove: ["deleteworklog", "removeworklog", "deleteissueworklog", "worklogdelete"],
  whoami: ["myself", "getmyself", "whoami", "getcurrentuser", "currentuser", "userinfo", "getuserinfo", "getme", "me"],
  update: ISSUE_UPDATE_TOOLS,
  fields: ["searchfields", "findfields", "getfields", "listfields", "fieldsearch", "getallfields", "fields"],
};

/**
 * The tool for an action: the one chosen in Settings when the server still
 * has it, else the first whose name says so. Where no tool is named for
 * adding a worklog, the one that changes an issue is, when it takes a
 * worklog's time among its arguments.
 */
export function pickHoursTool(tools: McpTool[], action: HoursAction, chosen?: string): McpTool | null {
  if (chosen) return tools.find((t) => t.name === chosen) ?? null;
  for (const name of NAMES[action]) {
    const found = tools.find((t) => bare(t.name) === name);
    if (found) return found;
  }
  if (action === "add") {
    for (const name of ISSUE_UPDATE_TOOLS) {
      const found = tools.find((t) => bare(t.name) === name && argument(t, WORKLOG_TIME) !== undefined);
      if (found) return found;
    }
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

/** An issue and a worklog that stand for any, to see whether a tool's schema has a place for each. */
const ANY_ISSUE = { base: "https://jira.invalid", key: "ANY-1" };
const ANY_ENTRY: WorklogEntry = { seconds: 60, day: "2000-01-01", comment: "" };

/**
 * What a server's tools let the pane do. A worklog is changed or deleted
 * only when the plugin can tell it is the user's own, which takes a tool
 * that lists worklogs and one that says who is signed in. A tool counts
 * for a write only when its schema has a place for what is written: the
 * issue and the time, and for a change or a deletion the worklog's id — so
 * a tool chosen in Settings that cannot do it offers no button. An issue
 * is changed where the tool that does it names the issue and takes
 * something to change (./mcpChange.ts).
 */
export function canWith(tools: HoursTools): Can {
  const own = tools.worklogs !== null && tools.whoami !== null;
  const add = tools.add !== null && worklogArguments(tools.add, ANY_ISSUE, ANY_ENTRY) !== null;
  return {
    list: tools.search !== null,
    read: tools.search !== null || tools.issue !== null,
    add,
    edit: tools.edit !== null && own && worklogArguments(tools.edit, ANY_ISSUE, ANY_ENTRY, "1") !== null,
    remove: tools.remove !== null && own && removeArguments(tools.remove, ANY_ISSUE, "1") !== null,
    comment: add && takesComment(tools.add!),
    change: tools.update !== null && takesChanges(tools.update),
  };
}

// --- What a tool is called with ----------------------------------------------------

type Properties = Record<string, { type?: unknown } | undefined>;
const properties = (tool: McpTool): Properties => (tool.inputSchema?.properties ?? {}) as Properties;

/** The argument of a tool's schema named one of these, most likely first. */
export function argument(tool: McpTool, wanted: string[]): string | undefined {
  const names = Object.keys(properties(tool));
  for (const want of wanted) {
    const found = names.find((n) => squash(n) === want);
    if (found) return found;
  }
  return undefined;
}

/** Whether a schema's argument takes a list. */
export const takesList = (tool: McpTool, name: string) => {
  const type = properties(tool)[name]?.type;
  return type === "array" || (Array.isArray(type) && type.includes("array"));
};

/** The site under `cloudId`, for a server that reads more than one. */
function siteArgument(tool: McpTool, base: string): Record<string, unknown> {
  const site = argument(tool, ["cloudid"]);
  return site ? { [site]: new URL(base).origin } : {};
}

/**
 * The fields the pane reads of an issue. Its time is asked for every way a
 * server may give it: Jira's own seconds, its time tracking, and — for a
 * server that passes neither on — the worklogs themselves.
 */
export const HOURS_FIELDS = ["summary", "status", "issuetype", "timespent", "aggregatetimespent", "parent", "timetracking", "worklog"];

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
 * What a worklog's parts are called by a tool that does more than log work
 * — one that changes an issue, and logs work beside: each says in its name
 * that it is the worklog's. Such a tool's plain `comment` is a comment on
 * the issue, and its `description` the issue's own.
 */
const WORKLOG_TIME = ["worklog", "worklogtime", "worklogtimespent", "worklogduration", "logwork"];
const WORKLOG_STARTED = ["worklogstarted", "worklogstartedat", "worklogstart", "worklogstarttime", "worklogdate"];
const WORKLOG_COMMENT = ["worklogcomment", "worklogdescription", "worklognote"];

/** What they are called by a tool that only logs work. */
const TIME_SECONDS = ["timespentseconds", "seconds", "durationseconds"];
const TIME = ["timespent", "time", "duration", "timelogged"];
const STARTED = ["started", "startedat", "starttime", "startdate", "datestarted", "start", "date"];
const COMMENT = ["comment", "commentbody", "worklogcomment", "description", "note"];
const WORKLOG_ID = ["worklogid", "worklog", "id"];

/** Where a tool's schema puts a worklog's parts; null when it has no place for its time. */
function worklogPlaces(tool: McpTool) {
  const seconds = argument(tool, TIME_SECONDS);
  const time = argument(tool, TIME);
  if (seconds || time) {
    return { seconds, time, started: argument(tool, STARTED), comment: argument(tool, COMMENT), beside: false };
  }
  // No time of its own: a tool that logs work beside what else it does.
  const beside = argument(tool, WORKLOG_TIME);
  if (!beside) return null;
  return { seconds: undefined, time: beside, started: argument(tool, WORKLOG_STARTED), comment: argument(tool, WORKLOG_COMMENT), beside: true };
}

/**
 * The argument a worklog's id goes in. On a tool that is not about worklogs
 * and logs work beside what else it does, `worklog` is the time to log: an
 * id put there would be logged as that many minutes.
 */
function worklogIdArgument(tool: McpTool): string | undefined {
  const places = worklogPlaces(tool);
  const time = places?.beside && !/worklog/.test(bare(tool.name)) ? squash(places.time!) : "";
  return argument(
    tool,
    WORKLOG_ID.filter((name) => name !== time),
  );
}

/** Whether the tool that adds a worklog has a place for the worklog's comment. */
export const takesComment = (tool: McpTool): boolean => worklogPlaces(tool)?.comment !== undefined;

/** An argument that says which of the changed issue's fields the tool answers with. */
const RETURN_FIELDS = ["returnfields"];

/**
 * What a tool that adds or changes a worklog is called with: the issue's
 * key, the time — in seconds where the schema takes a number of them, else
 * as Jira writes it, "1h 30m" — when it started and the comment, each under
 * the argument the schema names for it, and for a change the worklog's id.
 * A tool that changes an issue and logs work beside is handed the worklog
 * under its worklog arguments and nothing else — its comment is the
 * issue's — and is asked for the issue's summary alone in its answer.
 * Null when the schema has no place for the issue, the time, or the id.
 */
export function worklogArguments(
  tool: McpTool,
  issue: { base: string; key: string },
  entry: WorklogEntry,
  worklogId?: string,
): Record<string, unknown> | null {
  const args = issueArguments(tool, issue);
  const places = worklogPlaces(tool);
  if (!args || !places) return null;
  if (places.seconds) args[places.seconds] = entry.seconds;
  else args[places.time!] = sayDuration(entry.seconds);
  if (places.started) args[places.started] = startedOn(entry.day);
  if (places.comment && entry.comment) args[places.comment] = entry.comment;
  if (places.beside) {
    const answered = argument(tool, RETURN_FIELDS);
    if (answered) args[answered] = "summary";
  }
  if (worklogId !== undefined) {
    const id = worklogIdArgument(tool);
    if (!id || id in args) return null;
    args[id] = worklogId;
  }
  return args;
}

/** What a tool that deletes a worklog is called with; null when its schema names no place for the issue or the id. */
export function removeArguments(tool: McpTool, issue: { base: string; key: string }, worklogId: string): Record<string, unknown> | null {
  const args = issueArguments(tool, issue);
  const id = worklogIdArgument(tool);
  if (!args || !id || id in args) return null;
  return { ...args, [id]: worklogId };
}

/**
 * What a tool that says who is signed in is called with: nothing but the
 * site. Null for a tool that must be told whom to look up — it says who
 * somebody is, not who is asking.
 */
export function whoamiArguments(tool: McpTool, base: string): Record<string, unknown> | null {
  const args = siteArgument(tool, base);
  return (tool.inputSchema?.required ?? []).every((name) => name in args) ? args : null;
}

/** The most fields a search for one answers the model with. */
export const MOST_FIELDS = 30;

/**
 * What a tool that finds fields is called with for a few words of a field's
 * name: the words under the argument its schema names for them, and a
 * limit. A tool with no such argument lists every field: it is called with
 * nothing but the site, and its answer is searched here (`fieldLines`).
 */
export function fieldsArguments(tool: McpTool, base: string, keyword: string): { args: Record<string, unknown>; searched: boolean } {
  const query = argument(tool, ["keyword", "keywords", "query", "q", "search", "searchstring", "name", "term", "text"]);
  const limit = argument(tool, ["limit", "maxresults", "pagesize"]);
  return {
    args: { ...(query ? { [query]: keyword } : {}), ...(query && limit ? { [limit]: MOST_FIELDS } : {}), ...siteArgument(tool, base) },
    searched: query !== undefined,
  };
}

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

/**
 * The time of an issue's worklogs, added up, where the answer carries them
 * all: Jira hands over the first few with how many there are. Null when
 * some are missing, one has no time, or there are none — nothing logged is
 * no time, not zero.
 */
function worklogsTotal(value: unknown): number | null {
  const list = Array.isArray(value) ? value : isObject(value) ? field(value, "worklogs") : undefined;
  if (!Array.isArray(list) || list.length === 0) return null;
  const count = isObject(value) ? field(value, "total") : undefined;
  if (typeof count === "number" && count > list.length) return null;
  let sum = 0;
  for (const raw of list) {
    const seconds = isObject(raw) ? timeOf(raw, "timespentseconds", "timespent") : null;
    if (seconds === null) return null;
    sum += seconds;
  }
  return sum;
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
  // Seconds first; then the worklogs added up, which is exact; then the time in words, which is none in days.
  const spent =
    timeOf(fields, "timespent", "timespentseconds") ??
    timeOf(tracked, "timespentseconds") ??
    worklogsTotal(field(fields, "worklog", "worklogs")) ??
    timeOf(tracked, "timespent");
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

/**
 * The fields a tool answered, each as `id | name | type` — what a change
 * names a field by, what it is called, and what it holds. Where the tool did not search
 * (`keyword` given), only the fields whose name or id holds the words.
 * Null when the answer is no list of fields.
 */
export function fieldLines(answer: unknown, keyword?: string): string[] | null {
  const list = listIn(answer, "fields", "results", "items", "values", "data");
  if (!list) return null;
  const wanted = keyword?.trim().toLowerCase();
  const out: string[] = [];
  for (const raw of list) {
    if (!isObject(raw)) continue;
    const id = field(raw, "id", "key", "fieldid");
    if (typeof id !== "string" || !id.trim()) continue;
    const name = field(raw, "name", "displayname");
    const schema = field(raw, "schema");
    const type = (isObject(schema) ? field(schema, "type") : undefined) ?? field(raw, "type");
    // What a custom field is, as Jira says it: "…:gh-epic-link".
    const custom = isObject(schema) ? field(schema, "custom") : undefined;
    const kind = [typeof type === "string" ? type : "", typeof custom === "string" ? `(${custom.split(":").pop()})` : ""].filter(Boolean).join(" ");
    const called = typeof name === "string" ? name.trim() : "";
    if (wanted && !`${id} ${called}`.toLowerCase().includes(wanted)) continue;
    out.push(`${id.trim()} | ${called || "?"} | ${kind || "?"}`);
    if (out.length === MOST_FIELDS) break;
  }
  return out;
}
