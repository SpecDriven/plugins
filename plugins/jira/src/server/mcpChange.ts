// An issue changed through a Jira MCP server
// (specs/jira-integration/jira-pane.feature.md "An issue is changed only
// when confirmed"): what the server's tool that changes an issue takes
// beside the issue itself — its fields, a transition, a comment, whatever
// the tool's schema names — what a change is as a card shows it, and what
// the tool is called with once the card's button was pressed. Pure — no
// call is made here. Servers differ in what the tool takes
// (`jira_update_issue` with `fields` as JSON in text, `editJiraIssue` with
// `fields` as an object), so nothing is known by one server's names: every
// argument of the tool is a change that can be made, but the few below.

import { issueArguments, squash, type McpTool } from "./mcpIssue";

/** One thing the tool that changes an issue takes. */
export interface ChangePlace {
  /** The argument's name, as the tool's schema has it. */
  name: string;
  /** What the server says of it; empty when it says nothing. */
  description: string;
  /**
   * What it holds: JSON — an object of fields, a list — words, a number, or
   * a yes or no.
   */
  kind: "json" | "text" | "number" | "flag";
  /** For JSON: what it must be. */
  shape: "object" | "list" | "either";
  /** For JSON: the tool takes it written as text, not as the object it is. */
  asText: boolean;
  /** The values the schema allows, when it lists them. */
  options?: string[];
}

/** A change as a card holds it: an argument's name, and its value as text — JSON indented. */
export interface Change {
  name: string;
  value: string;
}

export type Read<T> = { ok: true; value: T } | { ok: false; error: string };

/** The most one value of a change holds, as text. */
export const MOST_CHANGE = 20_000;

/** An issue that stands for any, to see which of a tool's arguments names the issue. */
const ANY_ISSUE = { base: "https://jira.invalid", key: "ANY-1" };

/**
 * Arguments that are no change the card could show for what it is: what
 * the tool answers with, and files — a path on the server's own machine,
 * which is nothing this plugin can attach.
 */
const NOT_A_CHANGE = ["returnfields", "expand", "responseformat", "responsecontentformat", "attachments", "attachment", "files"];

/** A worklog is written by its own form and card, with what they check: never as part of a change. */
const isWorklogs = (name: string) => /^worklog|^logwork$/.test(name);

/** Arguments that hold fields by their names, whatever the schema says they are. */
const FIELD_MAPS = ["fields", "additionalfields", "update", "customfields", "properties"];

type Schema = { type?: unknown; description?: unknown; anyOf?: unknown; oneOf?: unknown; enum?: unknown };

/** The types a schema allows, through `anyOf` and `oneOf`, without null. */
function typesOf(schema: Schema | undefined): Set<string> {
  const out = new Set<string>();
  const add = (s: Schema | undefined) => {
    if (!s || typeof s !== "object") return;
    for (const t of Array.isArray(s.type) ? s.type : [s.type]) if (typeof t === "string" && t !== "null") out.add(t);
    for (const inner of [s.anyOf, s.oneOf]) if (Array.isArray(inner)) inner.forEach((i) => add(i as Schema));
  };
  add(schema);
  return out;
}

function placeOf(name: string, schema: Schema | undefined): ChangePlace {
  const types = typesOf(schema);
  const description = typeof schema?.description === "string" ? schema.description.trim() : "";
  const options = Array.isArray(schema?.enum) ? schema.enum.filter((v): v is string => typeof v === "string") : [];
  const base = { name, description, ...(options.length > 0 ? { options } : {}) };
  const object = types.has("object");
  const list = types.has("array");
  if (object || list) return { ...base, kind: "json", shape: object && list ? "either" : object ? "object" : "list", asText: false };
  // Fields by their names, handed over as JSON written in text — or with no type said at all.
  if (FIELD_MAPS.includes(squash(name))) return { ...base, kind: "json", shape: "object", asText: types.has("string") };
  const only = (...wanted: string[]) => types.size > 0 && [...types].every((t) => wanted.includes(t));
  if (only("integer", "number")) return { ...base, kind: "number", shape: "either", asText: false };
  if (only("boolean")) return { ...base, kind: "flag", shape: "either", asText: false };
  return { ...base, kind: "text", shape: "either", asText: false };
}

/**
 * What a tool that changes an issue takes beside the issue: every argument
 * of its schema but the one that names the issue, the site, a worklog's —
 * which has a form and a card of its own — and what is no change. None
 * when the schema has no place for the issue's key.
 */
export function changePlaces(tool: McpTool): ChangePlace[] {
  const naming = issueArguments(tool, ANY_ISSUE);
  if (!naming) return [];
  const properties = (tool.inputSchema?.properties ?? {}) as Record<string, Schema | undefined>;
  return Object.keys(properties)
    .filter((name) => !(name in naming) && !isWorklogs(squash(name)) && !NOT_A_CHANGE.includes(squash(name)))
    .map((name) => placeOf(name, properties[name]));
}

/** Whether a tool can change an issue: it names the issue, and takes something to change. */
export const takesChanges = (tool: McpTool): boolean => changePlaces(tool).length > 0;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const LIKE = { object: 'a JSON object, like {"summary": "New summary"}', list: 'a JSON list, like ["one", "two"]', either: "JSON: an object or a list" };

/** A value as given — by a model, or typed on a card — read as what its place holds. Null for nothing given. */
function readValue(place: ChangePlace, given: unknown): Read<unknown | null> {
  if (given === null || given === undefined) return { ok: true, value: null };
  if (typeof given === "string" && !given.trim()) return { ok: true, value: null };
  const { name } = place;
  switch (place.kind) {
    case "json": {
      let value: unknown = given;
      if (typeof given === "string") {
        try {
          value = JSON.parse(given) as unknown;
        } catch {
          return { ok: false, error: `${name} must be ${LIKE[place.shape]} — what was given is not JSON.` };
        }
      }
      const fits = place.shape === "object" ? isObject(value) : place.shape === "list" ? Array.isArray(value) : isObject(value) || Array.isArray(value);
      if (!fits) return { ok: false, error: `${name} must be ${LIKE[place.shape]}.` };
      // An object naming no field changes nothing.
      return { ok: true, value: isObject(value) && Object.keys(value).length === 0 ? null : value };
    }
    case "number": {
      const value = typeof given === "number" ? given : typeof given === "string" ? Number(given.trim()) : Number.NaN;
      return Number.isFinite(value) ? { ok: true, value } : { ok: false, error: `${name} must be a number.` };
    }
    case "flag": {
      const said = typeof given === "boolean" ? String(given) : typeof given === "string" ? given.trim().toLowerCase() : "";
      return said === "true" || said === "false" ? { ok: true, value: said === "true" } : { ok: false, error: `${name} must be true or false.` };
    }
    default: {
      if (typeof given === "string") return { ok: true, value: given.trim() };
      if (typeof given === "number" || typeof given === "boolean") return { ok: true, value: String(given) };
      return { ok: true, value: JSON.stringify(given) };
    }
  }
}

/** A value as the card shows it: JSON indented, anything else as it is said. */
const shown = (place: ChangePlace, value: unknown): string => (place.kind === "json" ? JSON.stringify(value, null, 2) : String(value));

/** A value as the tool takes it. */
const handed = (place: ChangePlace, value: unknown): unknown => (place.kind === "json" && place.asText ? JSON.stringify(value) : value);

const named = (places: ChangePlace[]) => places.map((p) => p.name).join(", ");

/**
 * What was asked to change, read against what the tool takes: each value
 * under the name the tool's schema gives its argument, as the card shows
 * it, in the tool's order. Refused — before Jira is asked — when a name is
 * none of the tool's, a value is not what its place holds, or nothing is
 * left to change.
 */
export function readChanges(places: ChangePlace[], given: Record<string, unknown>): Read<Change[]> {
  const values = new Map<string, string>();
  for (const [name, raw] of Object.entries(given)) {
    const place = places.find((p) => p.name === name) ?? places.find((p) => squash(p.name) === squash(name));
    if (!place) {
      if (raw === null || raw === undefined || raw === "") continue;
      return { ok: false, error: `${name} is nothing the tool that changes an issue takes on this site — it takes ${named(places)}.` };
    }
    const read = readValue(place, raw);
    if (!read.ok) return read;
    if (read.value === null) continue;
    const text = shown(place, read.value);
    if (text.length > MOST_CHANGE) return { ok: false, error: `${place.name} is too long — ${MOST_CHANGE} characters at most.` };
    values.set(place.name, text);
  }
  if (values.size === 0) return { ok: false, error: `Nothing to change was given — give at least one of ${named(places)}.` };
  return { ok: true, value: places.filter((p) => values.has(p.name)).map((p) => ({ name: p.name, value: values.get(p.name)! })) };
}

/** An argument that says which of the changed issue's fields the tool answers with. */
const RETURN_FIELDS = "returnfields";

/**
 * What the tool that changes an issue is called with: the issue's key, and
 * each change under its argument — JSON as an object, or written as text
 * where the tool takes it so. Asked for the issue's summary alone in its
 * answer, where it can be: the issue is read again after.
 */
export function changeArguments(tool: McpTool, issue: { base: string; key: string }, changes: Change[]): Read<Record<string, unknown>> {
  const args = issueArguments(tool, issue);
  const places = changePlaces(tool);
  if (!args || places.length === 0) return { ok: false, error: `The MCP server's tool ${tool.name} names no argument for the issue or for what changes — choose another under Settings → Jira.` };
  let some = false;
  for (const change of changes) {
    const place = places.find((p) => p.name === change.name);
    if (!place) return { ok: false, error: `${change.name} is nothing the tool ${tool.name} takes — it takes ${named(places)}.` };
    const read = readValue(place, change.value);
    if (!read.ok) return read;
    if (read.value === null) continue;
    args[place.name] = handed(place, read.value);
    some = true;
  }
  if (!some) return { ok: false, error: "Nothing is left to change — dismiss the card instead." };
  const answered = Object.keys(tool.inputSchema?.properties ?? {}).find((n) => squash(n) === RETURN_FIELDS);
  if (answered) args[answered] = "summary";
  return { ok: true, value: args };
}

/** Whether a change's value is JSON, as its place holds it. */
export const isJson = (places: ChangePlace[], name: string): boolean => places.find((p) => p.name === name)?.kind === "json";

/**
 * What a change touches, in a few words — for the card's result and for
 * what the model is told: "fields (labels, customfield_10100), transition".
 */
export function changeWords(changes: Change[]): string {
  return changes
    .filter((c) => c.value.trim())
    .map((c) => {
      try {
        const value = JSON.parse(c.value) as unknown;
        if (isObject(value)) return `${c.name} (${Object.keys(value).join(", ")})`;
      } catch {
        // Words, not JSON: the argument's name says it.
      }
      return c.name;
    })
    .join(", ");
}

/**
 * A place as a model is told of it: its type and what the server says it
 * is for. Fields are offered as an object whatever the tool takes — a
 * model writes an object more surely than JSON inside a string.
 */
export function placeParameter(place: ChangePlace): Record<string, unknown> {
  const type = place.kind === "json" ? (place.shape === "list" ? "array" : "object") : place.kind === "number" ? "number" : place.kind === "flag" ? "boolean" : "string";
  const description = place.description.slice(0, 600) || `The ${place.name} of the tool that changes an issue.`;
  // A list says what it holds, for the servers that insist: anything.
  return { type, description, ...(type === "array" ? { items: {} } : {}), ...(place.options && place.kind === "text" ? { enum: place.options } : {}) };
}
