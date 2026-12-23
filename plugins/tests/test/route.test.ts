// The plugin's urls (src/route.ts): the plan list, the case library, and one
// case, plan or run by id.

import { expect, test } from "bun:test";
import { parseTestsRoute, testsPath } from "../src/route";

test("a url names a view, and anything else under /tests is the plan list", () => {
  expect(parseTestsRoute("/tests")).toEqual({ kind: "plans" });
  expect(parseTestsRoute("/tests/")).toEqual({ kind: "plans" });
  expect(parseTestsRoute("/tests/cases")).toEqual({ kind: "cases" });
  expect(parseTestsRoute("/tests/plans/p1")).toEqual({ kind: "plan", id: "p1" });
  expect(parseTestsRoute("/tests/cases/a%20b")).toEqual({ kind: "case", id: "a b" });
  expect(parseTestsRoute("/tests/runs/r1/extra")).toEqual({ kind: "run", id: "r1" });
  expect(parseTestsRoute("/tests/plans")).toEqual({ kind: "plans" });
  expect(parseTestsRoute("/tests/nope/x")).toEqual({ kind: "plans" });
  expect(parseTestsRoute("/testsy")).toBeNull();
  expect(parseTestsRoute("/features/x")).toBeNull();
});

test("every view's url leads back to it", () => {
  for (const view of [
    { kind: "plans" as const },
    { kind: "cases" as const },
    { kind: "case" as const, id: "a b" },
    { kind: "plan" as const, id: "p1" },
    { kind: "run" as const, id: "r/1" },
  ]) {
    expect(parseTestsRoute(testsPath(view))).toEqual(view);
  }
  expect(testsPath({ kind: "run", id: "r/1" })).toBe("/tests/runs/r%2F1");
});
