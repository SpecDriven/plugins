// A row's tags, and which runs build a plugin tagged experimental.
//
//   bun test scripts

import { expect, test } from "bun:test";
import { builtBy, EXPERIMENTAL, rowTags, TAG_MAX_LENGTH, tagProblems } from "./tags";

test("a row with no tags, or with lowercase words joined by dashes, has nothing wrong with it", () => {
  expect(tagProblems(undefined)).toEqual([]);
  expect(tagProblems([])).toEqual([]);
  expect(tagProblems(["experimental", "formerly-built-in", "mcp", "oauth2"])).toEqual([]);
});

test("tags that are not a list of such words are named, one line each", () => {
  expect(tagProblems("experimental")).toEqual(['"tags" is not a list']);
  expect(tagProblems(["Experimental", "two words", "-lead", "trail-", 7, "ai", "ai"])).toEqual([
    'the tag "Experimental" is not lowercase words joined by dashes',
    'the tag "two words" is not lowercase words joined by dashes',
    'the tag "-lead" is not lowercase words joined by dashes',
    'the tag "trail-" is not lowercase words joined by dashes',
    "the tag 7 is not a string",
    'the tag "ai" is listed twice',
  ]);
  const long = "a".repeat(TAG_MAX_LENGTH + 1);
  expect(tagProblems([long])).toEqual([`the tag "${long}" is longer than ${TAG_MAX_LENGTH} characters`]);
});

test("a row's tags are the usable ones, once each, in the index's order", () => {
  expect(rowTags({})).toEqual([]);
  expect(rowTags({ tags: "experimental" })).toEqual([]);
  expect(rowTags({ tags: ["mcp", "Nope", 3, "ai", "mcp"] })).toEqual(["mcp", "ai"]);
});

test("a plugin that is not experimental is built by every run", () => {
  for (const event of ["pull_request", "push", "schedule", "workflow_dispatch", undefined]) {
    expect(builtBy({ event, changed: [] }, ["mcp"], "plugins/jira")).toBe(true);
  }
});

test("an experimental plugin is left out of a pull request or push that does not touch its folder", () => {
  const tags = [EXPERIMENTAL];
  for (const event of ["pull_request", "push"]) {
    expect(builtBy({ event, changed: ["README.md", "plugins/jira/src/index.ts"] }, tags, "plugins/lab")).toBe(false);
    expect(builtBy({ event, changed: [] }, tags, "plugins/lab")).toBe(false);
    // Another plugin whose folder only starts with the same letters.
    expect(builtBy({ event, changed: ["plugins/lab-notes/package.json"] }, tags, "plugins/lab")).toBe(false);
    expect(builtBy({ event, changed: ["plugins/lab/package.json"] }, tags, "plugins/lab")).toBe(true);
    expect(builtBy({ event, changed: ["plugins/lab/package.json"] }, tags, "plugins/lab/")).toBe(true);
  }
});

test("an experimental plugin is built when the change cannot be told, nightly, by hand and on a developer's machine", () => {
  const tags = [EXPERIMENTAL];
  expect(builtBy({ event: "pull_request", changed: null }, tags, "plugins/lab")).toBe(true);
  expect(builtBy({ event: "push" }, tags, "plugins/lab")).toBe(true);
  expect(builtBy({ event: "schedule", changed: [] }, tags, "plugins/lab")).toBe(true);
  expect(builtBy({ event: "workflow_dispatch", changed: [] }, tags, "plugins/lab")).toBe(true);
  expect(builtBy({ changed: [] }, tags, "plugins/lab")).toBe(true);
});
