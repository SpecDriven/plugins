import { expect, test } from "bun:test";
import { SPAN_GAP_MS, WINDOWS_FOR_SOMEBODY, countedEvents, timelineOf, windowEvents, type WindowEvent } from "../src/server/timeline";

const at = (minute: number) => Date.UTC(2026, 11, 12, 9, minute);
const ev = (minute: number, seconds: number, app: string, title = ""): WindowEvent => ({ start: at(minute), seconds, app, title });

test("a query's events are read in the order they began, the shapeless skipped", () => {
  expect(
    windowEvents([
      { timestamp: new Date(at(5)).toISOString(), duration: 60, data: { app: "Code", title: " a  b " } },
      { timestamp: new Date(at(1)).toISOString(), duration: 30, data: { title: "nameless" } },
      { timestamp: "not a time", duration: 10, data: { app: "X" } },
      { timestamp: new Date(at(2)).toISOString(), duration: 0, data: { app: "Zero" } },
      null,
    ]),
  ).toEqual([ev(1, 30, "Unknown", "nameless"), ev(5, 60, "Code", "a b")]);
  expect(windowEvents(undefined)).toEqual([]);
});

test("the AFK watcher counts when it saw somebody, and is left out when it is stuck", () => {
  const window = [ev(0, 60, "Code", "a"), ev(1, 60, "Chrome", "b"), ev(2, 60, "Code", "c")];
  expect(countedEvents(window, null)).toEqual({ events: window, afk: "none" });
  expect(countedEvents(window, window.slice(0, 1))).toEqual({ events: window.slice(0, 1), afk: "used" });
  expect(countedEvents(window, [])).toEqual({ events: window, afk: "stuck" });
  // Fewer different windows than somebody would bring to the front: nobody was there.
  const few = window.slice(0, WINDOWS_FOR_SOMEBODY - 1);
  expect(countedEvents(few, [])).toEqual({ events: [], afk: "used" });
});

test("the timeline joins one app's pieces close together, named by its longest title", () => {
  const gap = SPAN_GAP_MS / 60_000;
  expect(
    timelineOf([
      ev(0, 60, "Code", "short"),
      ev(1, 240, "Code", "long"),
      ev(5 + gap, 60, "Code", "after a gap"), // exactly the gap: still one span
      ev(10, 60, "Chrome", "docs"),
      ev(11, 60, "Code", "back"),
    ]),
  ).toEqual([
    { start: at(0), end: at(6 + gap), app: "Code", title: "long" },
    { start: at(10), end: at(11), app: "Chrome", title: "docs" },
    { start: at(11), end: at(12), app: "Code", title: "back" },
  ]);
  expect(timelineOf([])).toEqual([]);
});
