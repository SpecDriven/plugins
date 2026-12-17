// Whether the Pomodoro's bar is out or folded into its icon (src/timer/shown.ts),
// a preference of this device. Whether the Pomodoro is here at all is the
// plugin's own switch.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { applyPomodoroShown, readPomodoroShown } from "../src/timer/shown";

// The preferences live in localStorage, which bun's test runtime lacks.
function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const g = globalThis as { localStorage?: Storage };
let saved: Storage | undefined;

beforeEach(() => {
  saved = g.localStorage;
  g.localStorage = fakeStorage();
});

afterEach(() => {
  if (saved === undefined) delete g.localStorage;
  else g.localStorage = saved;
});

const brokenStorage = () => {
  g.localStorage = {
    ...fakeStorage(),
    getItem: () => {
      throw new Error("private mode");
    },
  };
};

describe("whether the bar is out", () => {
  test("starts out, so installing the plugin shows what arrived", () => {
    expect(readPomodoroShown()).toBe(true);
  });

  test("closes and stays closed", () => {
    applyPomodoroShown(false);
    expect(readPomodoroShown()).toBe(false);
    expect(g.localStorage!.getItem("sd-pomodoro-shown")).toBe("off");
    applyPomodoroShown(true);
    expect(readPomodoroShown()).toBe(true);
  });

  test("reads out when storage is unavailable", () => {
    brokenStorage();
    expect(readPomodoroShown()).toBe(true);
  });
});
