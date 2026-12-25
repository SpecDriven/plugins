// The pane's buttons carry the app's one button style, its text fields a look
// that matches the app's, and the ⋯ menus are anchored by their button. The app has no look for a bare <button>, nor for
// the `secondary` and `primary-action` classes it once had. Every view runs
// under happy-dom against a stubbed /api/tests.
import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TestsPane } from "../src/ui/TestsPane";
import { testing, type TestCase, type TestPlan, type TestPlanExecution } from "../src/ui/store";
import { TESTS_CSS } from "../src/ui/styles";
import type { TestsRoute } from "../src/route";

const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "Element",
  "Node",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "FocusEvent",
  "MutationObserver",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "localStorage",
  "IS_REACT_ACT_ENVIRONMENT",
] as const;

const saved = new Map<string, PropertyDescriptor | undefined>();
let happyWindow: Window | undefined;
const realFetch = globalThis.fetch;

beforeAll(() => {
  happyWindow = new Window({ url: "http://localhost/" });
  const w = happyWindow as unknown as Record<string, unknown>;
  for (const key of DOM_GLOBALS) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const value = key === "IS_REACT_ACT_ENVIRONMENT" ? true : (w[key] ?? w.window);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
});

afterAll(async () => {
  globalThis.fetch = realFetch;
  testing.reset();
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete (globalThis as unknown as Record<string, unknown>)[key];
  }
  saved.clear();
  await happyWindow?.happyDOM.close();
});

const T0 = "2026-09-01T10:00:00.000Z";
const testCase: TestCase = { id: "a", title: "Quote totals", body: "", priority: "high", refs: [], createdAt: T0, updatedAt: T0 };
const plan: TestPlan = { id: "p", name: "Release 1", description: "", caseIds: ["a"], createdAt: T0, updatedAt: T0 };
const open: TestPlanExecution = { id: "r1", planId: "p", name: "Run 1", caseIds: ["a"], results: {}, startedAt: T0 };
const finished: TestPlanExecution = { ...open, id: "r2", name: "Run 2", finishedAt: T0 };

const load = (cases: TestCase[], plans: TestPlan[], executions: TestPlanExecution[]) => {
  unmount();
  globalThis.fetch = (async () => Response.json({ cases, plans, executions })) as unknown as typeof fetch;
  return testing.load();
};

let mounted: { root: Root; host: HTMLElement } | null = null;

async function show(view: TestsRoute): Promise<HTMLElement> {
  unmount();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  mounted = { root, host };
  await act(async () => {
    root.render(
      <TestsPane
        view={view}
        features={[]}
        members={[]}
        assignments
        repoCrumb={{ label: "acme" }}
        autosaveSeconds={60}
        prompt={async () => null}
        confirm={async () => true}
        onNavigate={() => {}}
      />,
    );
  });
  return host;
}

function unmount() {
  if (!mounted) return;
  const { root, host } = mounted;
  act(() => root.unmount());
  host.remove();
  mounted = null;
}
afterEach(unmount);

const buttons = (host: HTMLElement, label: string) =>
  [...host.querySelectorAll("button")].filter((b) => b.textContent?.includes(label));

const click = (el: Element) =>
  act(async () => {
    el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }) as unknown as Event);
    await new Promise((r) => setTimeout(r, 0));
  });

/**
 * The text buttons that lack the app's button style (`.btn` and a variant),
 * which leaves them grey and square, or that wear the 28px icon button's,
 * which cuts their text off. Chips, the verdict switch, menus, the picker's
 * rows and the app's text editor have looks of their own.
 */
const unstyled = (host: HTMLElement) =>
  [...host.querySelectorAll("button")]
    .filter((b) => b.textContent?.trim() && !b.closest(".chip, .result-seg, .menu, .case-pick, .md-editor"))
    .filter((b) => !/\bbtn btn-(primary|secondary|ghost|danger)\b/.test(b.className) || /\bibtn\b/.test(b.className))
    .map((b) => `${b.textContent!.trim()}: ${b.className || "no class"}`);

test("the buttons carry the app's button style in every view", async () => {
  await load([], [], []);
  let host = await show({ kind: "plans" });
  expect(buttons(host, "New plan")).toHaveLength(2);
  expect(unstyled(host)).toEqual([]);
  host = await show({ kind: "cases" });
  expect(buttons(host, "New case")).toHaveLength(2);
  expect(unstyled(host)).toEqual([]);

  await load([testCase], [plan], [finished, open]);
  host = await show({ kind: "case", id: "a" });
  expect(unstyled(host)).toEqual([]);
  host = await show({ kind: "plan", id: "p" });
  expect(buttons(host, "Start run")).toHaveLength(1);
  await click(buttons(host, "Add cases")[0]!);
  expect(buttons(host, "New case in this plan")).toHaveLength(1);
  expect(unstyled(host)).toEqual([]);
  host = await show({ kind: "run", id: "r1" });
  expect(buttons(host, "Finish run")).toHaveLength(1);
  expect(unstyled(host)).toEqual([]);
  host = await show({ kind: "run", id: "r2" });
  expect(buttons(host, "Reopen")).toHaveLength(1);
  expect(unstyled(host)).toEqual([]);
});

test("every ⋯ button is visible, and its menu opens from it", async () => {
  await load([testCase], [plan], [open]);
  const views: [TestsRoute, string][] = [
    [{ kind: "plans" }, "Menu for Release 1"],
    [{ kind: "cases" }, "Menu for Quote totals"],
    [{ kind: "case", id: "a" }, "Menu for Quote totals"],
    [{ kind: "plan", id: "p" }, "Menu for Release 1"],
    [{ kind: "plan", id: "p" }, "Menu for Run 1"],
    [{ kind: "run", id: "r1" }, "Menu for Run 1"],
  ];
  for (const [view, label] of views) {
    const host = await show(view);
    const more = host.querySelector(`button[aria-label="${label}"]`)!;
    // Not a sidebar row's class, which shows only while its row is hovered.
    expect(more.className).toBe("ibtn");
    await click(more);
    expect(more.closest(".tests-more-anchor")?.querySelector('[role="menu"]')?.textContent).toContain("Copy link");
  }
  // Without this the menu is placed against the window, at its foot.
  expect(TESTS_CSS).toMatch(/\.tests-more-anchor \{\s*position: relative;/);
});

test("every text field has the plugin's field style", async () => {
  await load([testCase], [plan], [open, finished]);
  // The app's text editor brings its own.
  const fields = (host: HTMLElement) =>
    [...host.querySelectorAll('input:not([type="checkbox"]), textarea')].filter((f) => !f.closest(".md-editor"));
  const seen: string[] = [];
  const check = (host: HTMLElement) => {
    for (const f of fields(host)) {
      seen.push(f.getAttribute("aria-label") ?? "");
      expect(f.classList.contains("tests-input")).toBe(true);
    }
  };
  let host = await show({ kind: "case", id: "a" });
  await click(buttons(host, "Add reference")[0]!);
  check(host);
  host = await show({ kind: "plan", id: "p" });
  await click(buttons(host, "Add cases")[0]!);
  check(host);
  check(await show({ kind: "run", id: "r1" }));
  check(await show({ kind: "run", id: "r2" }));
  expect(seen).toEqual([
    "Filter features and scenarios",
    "Filter test cases",
    "Comment for Quote totals",
    "Comment for Quote totals",
  ]);
});

test("a row's references sit in a box inside their cell, so its line runs on", async () => {
  await load([testCase], [plan], []);
  for (const view of [{ kind: "cases" }, { kind: "plan", id: "p" }] satisfies TestsRoute[]) {
    const host = await show(view);
    expect(host.querySelector("td > .refs-cell")).not.toBeNull();
    // A flex <td> is not as tall as its row.
    expect(host.querySelector("td.refs-cell")).toBeNull();
  }
});
