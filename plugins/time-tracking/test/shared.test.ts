// What both halves agree on (src/shared.ts): how a day is named, and how a
// length of time reads.

import { expect, test } from "bun:test";
import { dayLabel, dayOf, dayStart, formatDuration, isDay, recentDays, shiftDay } from "../src/shared";

test("a day is a real date written yyyy-mm-dd", () => {
  expect(isDay("2026-12-12")).toBe(true);
  expect(isDay("2028-02-29")).toBe(true);
  expect(isDay("2026-02-30")).toBe(false);
  expect(isDay("2026-13-01")).toBe(false);
  expect(isDay("2026-1-5")).toBe(false);
  expect(isDay("today")).toBe(false);
  expect(isDay("2026-12-12T00:00")).toBe(false);
});

test("a day starts at this computer's midnight, and the days step by the calendar", () => {
  expect(dayOf(dayStart("2026-12-12"))).toBe("2026-12-12");
  expect(dayOf(new Date(2026, 11, 12, 23, 59))).toBe("2026-12-12");
  expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  // Across a clock change the day after is still the next date.
  expect(shiftDay("2026-03-08", 1)).toBe("2026-03-09");
  expect(shiftDay("2026-11-01", 1)).toBe("2026-11-02");
  expect(recentDays("2026-12-02", 4)).toEqual(["2026-12-02", "2026-12-01", "2026-11-30", "2026-11-29"]);
});

test("a length of time reads as an estimate does, to the minute", () => {
  expect(formatDuration(0)).toBe("0m");
  expect(formatDuration(-5)).toBe("0m");
  expect(formatDuration(Number.NaN)).toBe("0m");
  expect(formatDuration(0.4)).toBe("1s");
  expect(formatDuration(45)).toBe("45s");
  expect(formatDuration(60)).toBe("1m");
  expect(formatDuration(89)).toBe("1m");
  expect(formatDuration(90)).toBe("2m");
  expect(formatDuration(3600)).toBe("1h");
  expect(formatDuration(3900)).toBe("1h 05m");
  expect(formatDuration(3599)).toBe("1h");
  expect(formatDuration(9 * 3600 + 30 * 60)).toBe("9h 30m");
});

test("the list names today and yesterday, and other days by their date", () => {
  expect(dayLabel("2026-12-12", "2026-12-12")).toBe("Today");
  expect(dayLabel("2026-12-11", "2026-12-12")).toBe("Yesterday");
  expect(dayLabel("2026-12-09", "2026-12-12")).toBe("Wed 9 Dec");
  expect(dayLabel("2025-12-31", "2026-01-02")).toBe("Wed 31 Dec 2025");
});
