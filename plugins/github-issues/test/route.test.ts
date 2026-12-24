// The tab's urls: the list, the new-issue form, and one issue by number.

import { expect, test } from "bun:test";
import { issuesPath, parseIssuesRoute } from "../src/route";

test("the tab's urls name their views, and back", () => {
  expect(parseIssuesRoute("/issues")).toEqual({ kind: "list" });
  expect(parseIssuesRoute("/issues/")).toEqual({ kind: "list" });
  expect(parseIssuesRoute("/issues/new")).toEqual({ kind: "new" });
  expect(parseIssuesRoute("/issues/12")).toEqual({ kind: "issue", number: 12 });
  // Anything else under /issues is the list, not home.
  expect(parseIssuesRoute("/issues/0")).toEqual({ kind: "list" });
  expect(parseIssuesRoute("/issues/abc")).toEqual({ kind: "list" });
  expect(parseIssuesRoute("/issues/12/extra")).toEqual({ kind: "list" });
  expect(parseIssuesRoute("/issuesx")).toBeNull();
  for (const view of [{ kind: "list" as const }, { kind: "new" as const }, { kind: "issue" as const, number: 7 }]) {
    expect(parseIssuesRoute(issuesPath(view))).toEqual(view);
  }
  expect(issuesPath({ kind: "issue", number: 7 })).toBe("/issues/7");
});
