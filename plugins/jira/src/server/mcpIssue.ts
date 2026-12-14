// An issue read through a Jira MCP server
// (specs/jira-integration/jira-plugin.feature.md "An issue is read through
// the site's MCP server"): which of the server's tools reads an issue by
// its key, what it is called with, and what it answered as the text the
// import's agent reads. Pure — no call is made here. Servers differ in what
// they name the tool and its argument (`jira_get_issue` with `issue_key`,
// `getJiraIssue` with `issueIdOrKey`, …) and in what they answer (markdown,
// a trimmed JSON object, Jira's own REST JSON — some wrapped in one field:
// "An answer a server wraps is read as what is inside"), so each is
// recognised by shape rather than by one server's names.

/** A tool as the server lists it: its name and the arguments it takes. */
export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: { properties?: Record<string, unknown>; required?: string[] };
}

/** What a tool call answered. */
export interface McpToolResult {
  /** The answer's parts: text, or a resource that carries its text along. */
  content?: { type: string; text?: string; resource?: { text?: string } }[];
  structuredContent?: unknown;
  isError?: boolean;
}

export const squash = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** A tool's name without the product's: `jira_get_issue` and `getJiraIssue` are both "getissue". */
export const bare = (name: string) =>
  squash(name)
    .replace(/jira|atlassian/g, "")
    .replace(/ticket/g, "issue");

/** What a tool that reads one issue is called, most likely first. */
const ISSUE_TOOLS = [
  "getissue",
  "readissue",
  "fetchissue",
  "viewissue",
  "issueget",
  "issueread",
  "getissuebykey",
  "getissuedetails",
  "issuedetails",
  "issue",
];

/**
 * The tool that reads an issue: the one chosen in Settings when the server
 * still has it, else the first whose name says so. Null when none does.
 */
export function pickIssueTool(tools: McpTool[], chosen?: string): McpTool | null {
  if (chosen) return tools.find((t) => t.name === chosen) ?? null;
  for (const name of ISSUE_TOOLS) {
    const found = tools.find((t) => bare(t.name) === name);
    if (found) return found;
  }
  return null;
}

/** What the argument naming the issue is called, most likely first. */
const KEY_ARGUMENTS = ["issuekey", "issueidorkey", "key", "issue", "issueid", "ticketkey", "ticketid", "ticket", "id"];

/**
 * What the tool is called with for one issue: its key under the argument
 * the tool's schema names for it, and the site under `cloudId` for a server
 * that reads more than one site (Atlassian's takes the site's url there).
 * Null when the schema names no argument an issue key could go in.
 */
export function issueArguments(tool: McpTool, issue: { base: string; key: string }): Record<string, unknown> | null {
  const names = Object.keys(tool.inputSchema?.properties ?? {});
  const required = tool.inputSchema?.required ?? [];
  const site = names.find((n) => squash(n) === "cloudid");
  let key: string | undefined;
  for (const want of KEY_ARGUMENTS) {
    key = names.find((n) => squash(n) === want);
    if (key) break;
  }
  // A tool whose one required argument has a name of its own: that is the issue.
  if (!key) {
    const rest = required.filter((n) => n !== site);
    if (rest.length === 1) key = rest[0];
  }
  if (!key) return null;
  return { [key]: issue.key, ...(site ? { [site]: new URL(issue.base).origin } : {}) };
}

/** The words a tool answered with, its text parts joined. */
export function resultWords(result: McpToolResult): string {
  return (result.content ?? [])
    .map((part) => (part.type === "text" ? part.text : part.type === "resource" ? part.resource?.text : undefined))
    .filter((words): words is string => typeof words === "string" && words.trim() !== "")
    .map((words) => words.trim())
    .join("\n\n");
}

/** Text that is JSON — an object or a list — as what it says; anything else as the words it is. */
function parsed(words: string): unknown {
  if (/^\s*[[{]/.test(words)) {
    try {
      return JSON.parse(words) as unknown;
    } catch {
      // Not JSON after all: the words as they are.
    }
  }
  return words;
}

/**
 * What a tool answered, as a value: its structured content, else its words
 * — read as JSON where they are JSON. A server built on FastMCP hands a
 * tool's text over wrapped in one field, `{"result": "…"}`: that is read as
 * what is inside it.
 */
export function resultValue(result: McpToolResult): unknown {
  const structured = result.structuredContent;
  if (structured && typeof structured === "object") {
    const keys = Object.keys(structured);
    if (!Array.isArray(structured) && keys.length === 1 && keys[0] === "result") {
      const inner = (structured as { result: unknown }).result;
      return typeof inner === "string" ? parsed(inner.trim()) : inner;
    }
    return structured;
  }
  return parsed(resultWords(result));
}

/**
 * What a tool answered, as the text the import reads: JSON — the answer's
 * structured content, or text that parses as an object or a list — as an
 * outline, anything else as the words it is. Empty when it answered nothing.
 */
export function resultText(result: McpToolResult): string {
  const value = resultValue(result);
  if (value && typeof value === "object") return outline(value);
  return typeof value === "string" ? value : value === null || value === undefined ? "" : String(value);
}

// --- JSON as an outline ------------------------------------------------------------

/** What Jira's JSON carries for a program, not a reader. */
const NOISE = new Set([
  "self",
  "expand",
  "avatarurls",
  "avatarurl",
  "iconurl",
  "accountid",
  "accounttype",
  "timezone",
  "emailaddress",
  "email",
]);

/** What a reader wants first, and last: an import cuts a long source at its end. */
const FIRST = ["key", "summary", "title", "issuetype", "type", "status", "priority", "labels", "description"];
const LAST = ["subtasks", "comment", "comments", "changelog", "worklog"];

function rank(key: string): number {
  const name = squash(key);
  const first = FIRST.indexOf(name);
  if (first !== -1) return first;
  return LAST.includes(name) ? FIRST.length + 1 + LAST.indexOf(name) : FIRST.length;
}

const isScalar = (v: unknown): v is string | number | boolean => ["string", "number", "boolean"].includes(typeof v);

/** A value with nothing to say: null, blank, or holding only such. */
function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.every(isEmpty);
  if (typeof value === "object") return entries(value as Record<string, unknown>).length === 0;
  return false;
}

/** An object's fields worth reading, the telling ones first. Sorting keeps the given order among equals. */
function entries(object: Record<string, unknown>): [string, unknown][] {
  return Object.entries(object)
    .filter(([key, value]) => !NOISE.has(squash(key)) && !isEmpty(value))
    .sort(([a], [b]) => rank(a) - rank(b));
}

/** Fields that hold a text of their own: an object with one is more than its name. */
const TEXTS = new Set(["value", "body", "text", "content", "description"]);

/**
 * A person, a status, a type — an object Jira names — as its name, when
 * what is left beside the name says nothing a spec needs: ids, a flag, a
 * category that is itself only a name. Null for any other object.
 */
function named(object: Record<string, unknown>): string | null {
  const key = ["displayName", "display_name", "name", "value"].find((k) => typeof object[k] === "string" && object[k]);
  if (!key) return null;
  const beside = entries(object).filter(([k]) => k !== key);
  const slight = ([k, v]: [string, unknown]) =>
    isScalar(v)
      ? String(v).length <= 80 && !TEXTS.has(squash(k))
      : !Array.isArray(v) && named(v as Record<string, unknown>) !== null;
  return beside.every(slight) ? (object[key] as string).trim() : null;
}

/** JSON as indented `name: value` lines, without what is empty or only for a program. */
export function outline(value: unknown): string {
  return lines(value, "").join("\n");
}

function lines(value: unknown, indent: string): string[] {
  if (isScalar(value)) return String(value).trim().split("\n").map((line) => `${indent}${line.trimEnd()}`);
  if (Array.isArray(value)) {
    return value.filter((item) => !isEmpty(item)).flatMap((item) => {
      const [head = "", ...rest] = lines(short(item) ?? item, `${indent}  `);
      return [`${indent}- ${head.trimStart()}`, ...rest];
    });
  }
  if (!value || typeof value !== "object") return [];
  return entries(value as Record<string, unknown>).flatMap(([key, field]) => {
    const brief = short(field);
    if (brief !== null && !brief.includes("\n")) return [`${indent}${key}: ${brief}`];
    return [`${indent}${key}:`, ...lines(brief ?? field, `${indent}  `)];
  });
}

/** A value said in a few words — a scalar, a named object, a list of such — or null when it takes lines of its own. */
function short(value: unknown): string | null {
  if (isScalar(value)) return String(value).trim();
  if (Array.isArray(value)) {
    const items = value.filter((item) => !isEmpty(item)).map(short);
    return items.every((item): item is string => item !== null && !item.includes("\n") && item.length <= 60)
      ? items.join(", ")
      : null;
  }
  if (value && typeof value === "object") return named(value as Record<string, unknown>);
  return null;
}
