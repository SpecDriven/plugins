// The pure parts under a change to an issue (specs/jira-integration/jira-pane
// .feature.md "An issue is changed only when confirmed"): what a server's
// tool that changes an issue takes, a change read against it as a card
// holds it, what the tool is called with — for MCP servers that take an
// issue's fields their own way — and the fields a server finds by name.

import { describe, expect, test } from "bun:test";
import { changeTools } from "../src/server/assistant";
import { changeArguments, changePlaces, changeWords, placeParameter, readChanges, takesChanges } from "../src/server/mcpChange";
import { canWith, fieldLines, fieldsArguments, pickHoursTool, pickHoursTools } from "../src/server/mcpHours";
import type { McpTool } from "../src/server/mcpIssue";
import { ALL_TOOLS, STUB_FIELDS, UPDATE_ISSUE_TOOLS } from "./paneStub";

const SITE = "https://jira.acme.com";
const issue = { base: SITE, key: "ABC-1" };
const update = UPDATE_ISSUE_TOOLS.find((t) => t.name === "jira_update_issue")!;
/** Atlassian's own server: the site under `cloudId`, and the fields as an object. */
const cloud: McpTool = {
  name: "editJiraIssue",
  inputSchema: { properties: { cloudId: { type: "string" }, issueIdOrKey: { type: "string" }, fields: { type: "object", description: "The fields to set." } }, required: ["cloudId", "issueIdOrKey", "fields"] },
};
const values = (read: ReturnType<typeof readChanges>) => (read.ok ? Object.fromEntries(read.value.map((c) => [c.name, c.value])) : read.error);

describe("An issue is changed only when confirmed", () => {
  test("the tool that changes an issue is found by its name, and the one that finds a field", () => {
    expect(pickHoursTool(UPDATE_ISSUE_TOOLS, "update")?.name).toBe("jira_update_issue");
    expect(pickHoursTool(UPDATE_ISSUE_TOOLS, "fields")?.name).toBe("jira_search_fields");
    expect(pickHoursTool([cloud], "update")?.name).toBe("editJiraIssue");
    // A tool that changes a worklog is none that changes an issue.
    expect(pickHoursTool(ALL_TOOLS, "update")).toBeNull();
    expect(pickHoursTools(UPDATE_ISSUE_TOOLS, { tools: { update: "gone" } }).update).toBeNull();
    expect(canWith(pickHoursTools(UPDATE_ISSUE_TOOLS)).change).toBe(true);
    expect(canWith(pickHoursTools(ALL_TOOLS)).change).toBe(false);
  });

  test("every argument of the tool is a change that can be made, but the issue, the site, a worklog's and what is none", () => {
    expect(changePlaces(update).map((p) => [p.name, p.kind])).toEqual([
      ["fields", "json"],
      ["additional_fields", "json"],
      ["transition", "text"],
      ["comment", "text"],
      ["comment_visibility", "text"],
    ]);
    // Fields this make takes as JSON written in text; Atlassian's as the object they are.
    expect(changePlaces(update)[0]).toMatchObject({ shape: "object", asText: true, description: "JSON string of fields to update." });
    expect(changePlaces(cloud)).toEqual([{ name: "fields", description: "The fields to set.", kind: "json", shape: "object", asText: false }]);
    // Files are a path on the server's own machine: nothing the card could attach.
    const upstream: McpTool = { name: "jira_update_issue", inputSchema: { properties: { issue_key: {}, fields: { type: "string" }, components: { anyOf: [{ type: "string" }, { type: "null" }] }, attachments: { type: "string" } } } };
    expect(changePlaces(upstream).map((p) => p.name)).toEqual(["fields", "components"]);
    // A tool that names no issue, or takes nothing beside it, changes none.
    expect(takesChanges({ name: "update_issue", inputSchema: { properties: { fields: { type: "object" }, notify: { type: "boolean" } } } })).toBe(false);
    expect(takesChanges({ name: "update_issue", inputSchema: { properties: { issue_key: {}, worklog: {}, return_fields: {} } } })).toBe(false);
  });

  test("a change is read against what the tool takes: fields as an object or as JSON in text, in the tool's order", () => {
    const places = changePlaces(update);
    expect(values(readChanges(places, { transition: " In Progress ", fields: { customfield_10100: "ABC-9" } }))).toEqual({
      fields: '{\n  "customfield_10100": "ABC-9"\n}',
      transition: "In Progress",
    });
    const read = readChanges(places, { transition: "Done", fields: '{"labels":["a","b"]}' });
    expect(read.ok && read.value.map((c) => c.name)).toEqual(["fields", "transition"]);
    expect(values(read)).toMatchObject({ fields: '{\n  "labels": [\n    "a",\n    "b"\n  ]\n}' });
    // A name spelt another way is the tool's own; nothing given is left out.
    expect(values(readChanges(places, { additionalFields: { priority: { name: "High" } }, comment: "", transition: null }))).toEqual({
      additional_fields: '{\n  "priority": {\n    "name": "High"\n  }\n}',
    });
  });

  test("what the tool has no place for, fields that are no object, and nothing at all are refused", () => {
    const places = changePlaces(update);
    expect(values(readChanges(places, { worklog: "2h" }))).toBe(
      "worklog is nothing the tool that changes an issue takes on this site — it takes fields, additional_fields, transition, comment, comment_visibility.",
    );
    expect(values(readChanges(places, { fields: "set the epic to ABC-9" }))).toContain("fields must be a JSON object");
    expect(values(readChanges(places, { fields: ["labels"] }))).toContain("fields must be a JSON object");
    expect(values(readChanges(places, { fields: {}, comment: " " }))).toStartWith("Nothing to change was given");
    expect(values(readChanges(places, {}))).toStartWith("Nothing to change was given");
    expect(values(readChanges(places, { comment: "x".repeat(20_001) }))).toContain("too long");
  });

  test("the tool is called with the issue's key and each change as it takes it, and with nothing of a worklog", () => {
    const changes = [
      { name: "fields", value: '{\n  "customfield_10100": "ABC-9"\n}' },
      { name: "transition", value: "In Progress" },
      { name: "comment", value: "" },
    ];
    expect(changeArguments(update, issue, changes)).toEqual({
      ok: true,
      value: { issue_key: "ABC-1", fields: '{"customfield_10100":"ABC-9"}', transition: "In Progress", return_fields: "summary" },
    });
    expect(changeArguments(cloud, issue, [changes[0]!])).toEqual({ ok: true, value: { issueIdOrKey: "ABC-1", cloudId: SITE, fields: { customfield_10100: "ABC-9" } } });
    // What was typed on the card is read again: JSON that is none, a worklog, and a card emptied are refused.
    expect(changeArguments(update, issue, [{ name: "fields", value: '{"labels": [' }])).toMatchObject({ ok: false });
    expect(changeArguments(update, issue, [{ name: "worklog", value: "2h" }])).toMatchObject({ ok: false });
    expect(changeArguments(update, issue, [{ name: "comment", value: " " }])).toEqual({ ok: false, error: "Nothing is left to change — dismiss the card instead." });
  });

  test("numbers, a yes or no and a list are handed over as what they are", () => {
    const tool: McpTool = {
      name: "update_issue",
      inputSchema: { properties: { key: { type: "string" }, labels: { type: "array" }, notify: { type: "boolean" }, points: { type: ["number", "null"] }, priority: { type: "string", enum: ["High", "Low"] } } },
    };
    const places = changePlaces(tool);
    expect(places.map((p) => [p.name, p.kind])).toEqual([["labels", "json"], ["notify", "flag"], ["points", "number"], ["priority", "text"]]);
    const read = readChanges(places, { labels: ["a"], notify: false, points: "5", priority: "High" });
    expect(read.ok && changeArguments(tool, issue, read.value)).toEqual({ ok: true, value: { key: "ABC-1", labels: ["a"], notify: false, points: 5, priority: "High" } });
    expect(values(readChanges(places, { labels: { a: 1 } }))).toContain("labels must be a JSON list");
    expect(values(readChanges(places, { points: "many" }))).toBe("points must be a number.");
    expect(values(readChanges(places, { notify: "maybe" }))).toBe("notify must be true or false.");
    expect(places.map(placeParameter)).toEqual([
      { type: "array", description: "The labels of the tool that changes an issue.", items: {} },
      { type: "boolean", description: "The notify of the tool that changes an issue." },
      { type: "number", description: "The points of the tool that changes an issue." },
      { type: "string", description: "The priority of the tool that changes an issue.", enum: ["High", "Low"] },
    ]);
  });

  test("what a change touches is said in a few words", () => {
    expect(changeWords([{ name: "fields", value: '{"labels":["a"],"customfield_10100":"ABC-9"}' }, { name: "transition", value: "Done" }, { name: "comment", value: " " }])).toBe(
      "fields (labels, customfield_10100), transition",
    );
  });

  test("the model is offered the tool's own arguments, fields as an object, and a field search only where a server has one", () => {
    const tools = changeTools([...changePlaces(update), ...changePlaces(cloud)], true);
    expect(tools.map((t) => t.name)).toEqual(["read_issue", "find_fields", "propose_issue_change"]);
    const propose = tools[2]!.parameters as { properties: Record<string, { type: string; description: string }>; required: string[] };
    expect(Object.keys(propose.properties)).toEqual(["key", "fields", "additional_fields", "transition", "comment", "comment_visibility", "site"]);
    expect(propose.properties.fields).toEqual({ type: "object", description: "JSON string of fields to update." });
    expect(propose.required).toEqual(["key"]);
    expect(changeTools(changePlaces(cloud), false).map((t) => t.name)).toEqual(["read_issue", "propose_issue_change"]);
    expect(changeTools([], true)).toEqual([]);
  });

  test("a field is found by its name: asked of a tool that searches, or picked from one that lists them all", () => {
    const search = UPDATE_ISSUE_TOOLS.find((t) => t.name === "jira_search_fields")!;
    expect(fieldsArguments(search, SITE, "epic")).toEqual({ args: { keyword: "epic", limit: 30 }, searched: true });
    const all: McpTool = { name: "jira_get_fields", inputSchema: { properties: { cloudId: { type: "string" } } } };
    expect(fieldsArguments(all, SITE, "epic")).toEqual({ args: { cloudId: SITE }, searched: false });
    expect(fieldLines(STUB_FIELDS, "epic")).toEqual(["customfield_10100 | Epic Link | any (gh-epic-link)", "customfield_10101 | Epic Name | string (gh-epic-label)"]);
    expect(fieldLines({ fields: STUB_FIELDS.slice(0, 2) })).toEqual(["summary | Summary | string", "labels | Labels | array"]);
    expect(fieldLines([{ id: "customfield_10200", name: "Story Points", type: "number" }, { name: "no id" }, "x"])).toEqual(["customfield_10200 | Story Points | number"]);
    expect(fieldLines("No fields found")).toBeNull();
  });
});
