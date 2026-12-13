// The links as they are kept (src/server/store.ts): one file on this
// computer, outside every data folder, by data folder and by day.

import { beforeEach, expect, test } from "bun:test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { dayLinks, linkedDays, putLinks, removeLinks, timeTrackingHome } from "../src/server/store";
import { freshHome } from "./fakes";

const FOLDER = "/data/specs";
const DAY = "2026-12-12";
const file = () => join(timeTrackingHome(), "links.json");

beforeEach(freshHome);

test("the links live under the app's home, never in a data folder", () => {
  expect(timeTrackingHome()).toBe(join(process.env.SPECDRIVEN_HOME!, "time-tracking"));
});

test("links are kept by data folder and day, and read back", async () => {
  expect(await dayLinks(FOLDER, DAY)).toEqual({});
  expect(existsSync(file())).toBe(false);
  await putLinks(FOLDER, DAY, {
    a: { task: "tasks/ship.md", source: "inferred", reason: "The title names it", model: "m" },
    b: { task: null, source: "inferred" },
  });
  expect(await dayLinks(FOLDER, DAY)).toEqual({
    a: { task: "tasks/ship.md", source: "inferred", reason: "The title names it", model: "m" },
    b: { task: null, source: "inferred" },
  });
  expect(await dayLinks("/data/other", DAY)).toEqual({});
  expect(await dayLinks(FOLDER, "2026-12-11")).toEqual({});
  expect(JSON.parse(readFileSync(file(), "utf8"))).toMatchObject({ version: 1, folders: { [FOLDER]: { [DAY]: { b: { task: null } } } } });
});

test("the model never replaces a link the person made", async () => {
  await putLinks(FOLDER, DAY, { a: { task: "tasks/mine.md", source: "manual" }, b: { task: null, source: "inferred" } });
  const kept = await putLinks(
    FOLDER,
    DAY,
    { a: { task: "tasks/models.md", source: "inferred" }, b: { task: "tasks/models.md", source: "inferred" } },
    { keepManual: true },
  );
  expect(kept.a).toEqual({ task: "tasks/mine.md", source: "manual" });
  expect(kept.b).toEqual({ task: "tasks/models.md", source: "inferred" });
  // The person's own change replaces either.
  expect((await putLinks(FOLDER, DAY, { b: { task: null, source: "manual" } })).b).toEqual({ task: null, source: "manual" });
});

test("one activity's link is forgotten, or everything the model decided, and an emptied day goes", async () => {
  await putLinks(FOLDER, DAY, {
    a: { task: "tasks/x.md", source: "manual" },
    b: { task: "tasks/x.md", source: "inferred" },
    c: { task: null, source: "inferred" },
  });
  expect(Object.keys(await removeLinks(FOLDER, DAY, { key: "c" }))).toEqual(["a", "b"]);
  expect(await removeLinks(FOLDER, DAY, { source: "inferred" })).toEqual({ a: { task: "tasks/x.md", source: "manual" } });
  expect(await removeLinks(FOLDER, DAY, { key: "a" })).toEqual({});
  expect(await removeLinks(FOLDER, "2026-01-01", { key: "a" })).toEqual({});
  expect(JSON.parse(readFileSync(file(), "utf8"))).toEqual({ version: 1, folders: {} });
});

test("the days that hold links are listed newest first, with how many activities have a task", async () => {
  await putLinks(FOLDER, "2026-12-10", { a: { task: "tasks/x.md", source: "manual" } });
  await putLinks(FOLDER, DAY, {
    a: { task: "tasks/x.md", source: "inferred" },
    b: { task: "tasks/y.md", source: "inferred" },
    c: { task: null, source: "inferred" },
  });
  await putLinks("/data/other", "2026-12-11", { a: { task: "tasks/z.md", source: "manual" } });
  expect(await linkedDays(FOLDER)).toEqual([
    { day: DAY, linked: 2 },
    { day: "2026-12-10", linked: 1 },
  ]);
  expect(await linkedDays("/nowhere")).toEqual([]);
});

test("changes made at once are all kept", async () => {
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => putLinks(FOLDER, DAY, { [`k${i}`]: { task: `tasks/t${i}.md`, source: "manual" } })),
  );
  expect(Object.keys(await dayLinks(FOLDER, DAY))).toHaveLength(20);
});

test("a file that does not parse, or holds something else, reads as no links", async () => {
  writeFileSync(file(), "{ not json");
  expect(await dayLinks(FOLDER, DAY)).toEqual({});
  writeFileSync(
    file(),
    JSON.stringify({ folders: { [FOLDER]: { [DAY]: { good: { task: null, source: "manual" }, bad: { task: 7, source: "manual" }, worse: "x" }, junk: 3 } } }),
  );
  expect(await dayLinks(FOLDER, DAY)).toEqual({ good: { task: null, source: "manual" } });
  // The next change writes the file whole again.
  await putLinks(FOLDER, DAY, { more: { task: "tasks/x.md", source: "manual" } });
  expect(Object.keys(JSON.parse(readFileSync(file(), "utf8")).folders[FOLDER][DAY])).toEqual(["good", "more"]);
});
