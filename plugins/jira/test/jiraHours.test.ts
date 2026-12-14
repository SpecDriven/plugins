// The pure parts under the Jira pane (specs/jira-integration/jira-pane
// .feature.md "Time is typed as hours and minutes", "Hours through a
// site's MCP server", "The tools for hours can be chosen"): a time and a
// day as typed, and — for MCP servers that name things their own way — the
// tool found for each action, what it is called with, and the hours and
// worklogs read out of what it answers.

import { describe, expect, test } from "bun:test";
import { dayOf, dayStarted, readDay, readDuration, sayDuration, startedOn } from "../src/pane/duration";
import type { McpTool } from "../src/server/mcpIssue";
import {
  canWith,
  issueRows,
  issueWithSubtasks,
  meFrom,
  pickHoursTool,
  pickHoursTools,
  removeArguments,
  searchArguments,
  secondsOf,
  shapeOf,
  worklogArguments,
  worklogsFrom,
} from "../src/server/mcpHours";
import { ALL_TOOLS } from "./paneStub";

const SITE = "https://jira.acme.com";
const tool = (name: string, properties: string[] = []): McpTool => ({ name, inputSchema: { properties: Object.fromEntries(properties.map((p) => [p, { type: "string" }])) } });
const seconds = (typed: string) => {
  const read = readDuration(typed);
  return read.ok ? read.value : read.error;
};

describe("Time is typed as hours and minutes", () => {
  test("hours, minutes, both, a decimal, and a bare number as hours", () => {
    expect(seconds("1h 30m")).toBe(5400);
    expect(seconds("1h30m")).toBe(5400);
    expect(seconds("90m")).toBe(5400);
    expect(seconds("1.5h")).toBe(5400);
    expect(seconds("1,5")).toBe(5400);
    expect(seconds("2")).toBe(7200);
    expect(seconds(" 45 M ")).toBe(2700);
  });

  test("days and weeks are refused — each Jira sets their length — and so is nothing, zero and more than a day", () => {
    for (const typed of ["1d", "2w", "1d 2h", "", "0", "0m", "abc", "-1h", "25h", "1h 2h"]) expect([typed, typeof seconds(typed)]).toEqual([typed, "string"]);
    expect(seconds("24h")).toBe(86400);
  });

  test("a time is said as Jira says one", () => {
    expect(sayDuration(52200)).toBe("14h 30m");
    expect(sayDuration(2700)).toBe("45m");
    expect(sayDuration(7200)).toBe("2h");
    // What is typed reads back as the same time.
    for (const s of [60, 2700, 3600, 5400, 86400]) expect(seconds(sayDuration(s))).toBe(s);
  });

  test("a day is yyyy-mm-dd, today or yesterday; a day that is none is refused", () => {
    const now = new Date(2026, 11, 12, 15, 0);
    expect(readDay("", now)).toEqual({ ok: true, value: "2026-12-12" });
    expect(readDay("Today", now)).toEqual({ ok: true, value: "2026-12-12" });
    expect(readDay("yesterday", new Date(2026, 0, 1))).toEqual({ ok: true, value: "2025-12-31" });
    expect(readDay("2026-12-01", now)).toEqual({ ok: true, value: "2026-12-01" });
    expect(readDay("2026-02-31", now).ok).toBe(false);
    expect(readDay("12/01/2026", now).ok).toBe(false);
  });

  test("a day with no time starts at nine on this device, written as Jira takes it and read back as that day", () => {
    const started = startedOn("2026-07-03");
    expect(started).toMatch(/^2026-07-03T09:00:00\.000[+-]\d{4}$/);
    expect(dayStarted(started)).toBe("2026-07-03");
    expect(dayStarted("2026-12-10T09:00:00.000+0000")).toBe(dayOf(new Date("2026-12-10T09:00:00.000Z")));
    expect(dayStarted("")).toBe("");
    expect(dayStarted("soon")).toBe("");
  });
});

describe("What a tool answered is said in a few words", () => {
  test("text, lists and objects", () => {
    expect(shapeOf("")).toBe("nothing");
    expect(shapeOf("# ABC-1\nQuote a policy")).toBe("text of 22 characters");
    expect(shapeOf([])).toBe("an empty list");
    expect(shapeOf([{ a: 1 }, { b: 2 }])).toBe("a list of 2 objects");
    expect(shapeOf({ total: 0, startAt: 0, values: [] })).toBe("an object with the fields total, startAt, values");
    const many = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`f${i}`, i]));
    expect(shapeOf(many)).toEndWith("f11 and 2 more");
    expect(shapeOf(null)).toBe("nothing");
  });
});

describe("Hours through a site's MCP server", () => {
  test("each action's tool is found by its name, whatever the product's prefix", () => {
    const picked = pickHoursTools(ALL_TOOLS);
    expect(Object.fromEntries(Object.entries(picked).map(([action, t]) => [action, t?.name ?? null]))).toEqual({
      search: "jira_search",
      worklogs: "jira_get_worklog",
      add: "jira_add_worklog",
      edit: "jira_update_worklog",
      remove: "jira_delete_worklog",
      whoami: "jira_get_myself",
      issue: "jira_get_issue",
    });
    // Atlassian's own server names them otherwise.
    const cloud = [tool("searchJiraIssuesUsingJql"), tool("getJiraIssue"), tool("addWorklogToJiraIssue"), tool("atlassianUserInfo")];
    expect(pickHoursTool(cloud, "search")?.name).toBe("searchJiraIssuesUsingJql");
    expect(pickHoursTool(cloud, "add")?.name).toBe("addWorklogToJiraIssue");
    expect(pickHoursTool(cloud, "whoami")?.name).toBe("atlassianUserInfo");
    expect(pickHoursTool(cloud, "edit")).toBeNull();
    // A tool that only resembles one is not taken for it.
    expect(pickHoursTool([tool("jira_search_fields"), tool("jira_batch_get_changelogs")], "search")).toBeNull();
  });

  test("The tools for hours can be chosen: a chosen tool is used, and one the server no longer has is none", () => {
    const tools = [...ALL_TOOLS, tool("tempo_book")];
    expect(pickHoursTools(tools, { tools: { add: "tempo_book" } }).add?.name).toBe("tempo_book");
    expect(pickHoursTools(tools, { tools: { add: "gone" } }).add).toBeNull();
    expect(pickHoursTools(tools, { tool: "jira_search" }).issue?.name).toBe("jira_search");
  });

  test("what the pane can do follows the tools: edit and delete need the worklog list and who is signed in", () => {
    const can = (names: string[]) => canWith(pickHoursTools(ALL_TOOLS.filter((t) => names.includes(t.name))));
    expect(canWith(pickHoursTools(ALL_TOOLS))).toEqual({ list: true, read: true, add: true, edit: true, remove: true });
    expect(can(["jira_search"])).toEqual({ list: true, read: true, add: false, edit: false, remove: false });
    expect(can(["jira_get_issue"])).toMatchObject({ list: false, add: false });
    expect(can(["jira_search", "jira_add_worklog", "jira_update_worklog", "jira_delete_worklog", "jira_get_worklog"])).toMatchObject({ add: true, edit: false, remove: false });
    expect(can(["jira_search", "jira_update_worklog", "jira_get_myself"])).toMatchObject({ edit: false });
  });

  test("a search is asked with the query, the fields the hours are in and a limit, under the names the tool's schema gives", () => {
    expect(searchArguments(ALL_TOOLS[0]!, SITE, "project = ABC")).toEqual({ jql: "project = ABC", fields: "summary,status,issuetype,timespent,aggregatetimespent,parent", limit: 50 });
    const cloud: McpTool = { name: "searchJiraIssuesUsingJql", inputSchema: { properties: { cloudId: { type: "string" }, jql: { type: "string" }, fields: { type: "array" }, maxResults: { type: "number" } } } };
    expect(searchArguments(cloud, SITE, "x")).toEqual({ cloudId: SITE, jql: "x", fields: ["summary", "status", "issuetype", "timespent", "aggregatetimespent", "parent"], maxResults: 50 });
    expect(searchArguments(tool("search", ["text"]), SITE, "x")).toBeNull();
  });

  test("a worklog is handed over as the tool takes it: the time as text or as seconds, the day as its start", () => {
    const entry = { seconds: 5400, day: "2026-12-11", comment: "Spec" };
    const issue = { base: SITE, key: "ABC-1" };
    const add = ALL_TOOLS.find((t) => t.name === "jira_add_worklog")!;
    expect(worklogArguments(add, issue, entry)).toEqual({ issue_key: "ABC-1", time_spent: "1h 30m", comment: "Spec", started: startedOn("2026-12-11") });
    const bySeconds = tool("addWorklog", ["issueIdOrKey", "timeSpentSeconds", "started"]);
    expect(worklogArguments(bySeconds, issue, entry)).toEqual({ issueIdOrKey: "ABC-1", timeSpentSeconds: 5400, started: startedOn("2026-12-11") });
    const edit = ALL_TOOLS.find((t) => t.name === "jira_update_worklog")!;
    expect(worklogArguments(edit, issue, entry, "101")).toMatchObject({ issue_key: "ABC-1", worklog_id: "101", time_spent: "1h 30m" });
    // A tool with nowhere to put the time, or the worklog, is not called.
    expect(worklogArguments(tool("addWorklog", ["issue_key"]), issue, entry)).toBeNull();
    expect(worklogArguments(tool("updateWorklog", ["issue_key", "time_spent"]), issue, entry, "101")).toBeNull();
    expect(removeArguments(ALL_TOOLS.find((t) => t.name === "jira_delete_worklog")!, issue, "101")).toEqual({ issue_key: "ABC-1", worklog_id: "101" });
    expect(removeArguments(tool("deleteWorklog", ["issue_key"]), issue, "101")).toBeNull();
  });

  test("hours are read where Jira or the server keeps them: seconds, or a time as text", () => {
    expect(secondsOf(5400)).toBe(5400);
    expect(secondsOf("5400")).toBe(5400);
    expect(secondsOf("1h 30m")).toBe(5400);
    expect(secondsOf(null)).toBeNull();
    expect(secondsOf("lots")).toBeNull();
    const jira = { issues: [{ key: "ABC-1", fields: { summary: "A", status: { name: "Open" }, issuetype: { name: "Story" }, timespent: 3600, aggregatetimespent: 7200 } }] };
    expect(issueRows(SITE, jira)).toEqual([{ key: "ABC-1", url: `${SITE}/browse/ABC-1`, summary: "A", status: "Open", type: "Story", spentSeconds: 3600, totalSeconds: 7200 }]);
    // A server that flattens the fields, and one that answers a bare list.
    const flat = [{ key: "ABC-2", summary: "B", status: "Done", issue_type: "Bug", timespent: null }];
    expect(issueRows(SITE, flat)).toEqual([{ key: "ABC-2", url: `${SITE}/browse/ABC-2`, summary: "B", status: "Done", type: "Bug", spentSeconds: null, totalSeconds: null }]);
    expect(issueRows(SITE, { issues: [] })).toEqual([]);
    expect(issueRows(SITE, "No issues were found")).toBeNull();
  });

  test("an issue's time with its sub-tasks is summed when the server gives no Σ of its own", () => {
    const answer = {
      issues: [
        { key: "ABC-1", fields: { summary: "Parent", timespent: 3600 } },
        { key: "ABC-2", fields: { summary: "Child", timespent: 1800, parent: { key: "ABC-1" } } },
        { key: "ABC-3", fields: { summary: "Child, nothing logged", timespent: null, parent: { key: "ABC-1" } } },
      ],
    };
    const issue = issueWithSubtasks(SITE, "ABC-1", answer)!;
    expect([issue.spentSeconds, issue.totalSeconds, issue.subtasks.map((s) => s.key)]).toEqual([3600, 5400, ["ABC-2", "ABC-3"]]);
    expect(issueWithSubtasks(SITE, "ABC-9", answer)).toBeNull();
  });

  test("a worklog is mine when its author is who the server says is signed in", () => {
    const me = meFrom({ name: "dvydra", displayName: "David V", emailAddress: "d@example.com" })!;
    expect(me.name).toBe("David V");
    const answer = {
      worklogs: [
        { id: "1", author: { name: "dvydra", displayName: "David V" }, started: "2026-12-10T09:00:00.000+0000", timeSpentSeconds: 3600, comment: "Mine" },
        { id: 2, author: { displayName: "Pat Example", accountId: "abc" }, started: "2026-12-10T09:00:00.000+0000", timeSpent: "30m", comment: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Rich" }] }] } },
      ],
    };
    expect(worklogsFrom(answer, me)!.map((w) => [w.id, w.author, w.mine, w.seconds, w.comment])).toEqual([
      ["1", "David V", true, 3600, "Mine"],
      ["2", "Pat Example", false, 1800, "Rich"],
    ]);
    // Without knowing who is signed in, none is mine.
    expect(worklogsFrom(answer, null)!.every((w) => !w.mine)).toBe(true);
    // Two people of one name are told apart by their account.
    const cloud = meFrom({ account_id: "me-1", name: "Sam" })!;
    const two = [
      { id: "1", author: { accountId: "me-1", displayName: "Sam" }, timeSpentSeconds: 60 },
      { id: "2", author: { accountId: "other", displayName: "Sam" }, timeSpentSeconds: 60 },
    ];
    expect(worklogsFrom(two, cloud)!.map((w) => w.mine)).toEqual([true, false]);
    expect(worklogsFrom("nothing here", me)).toBeNull();
  });
});
