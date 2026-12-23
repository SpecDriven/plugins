// The qTest links as the plugin shows and edits them
// (specs/external-links/qtest-test-cases.feature.md "Link a qTest test case
// to a feature", "Link a qTest test case to a scenario", "qTest is reserved
// for test cases", "The test case id comes from the url when the url gives
// it away"): the rules for what is typed, the feature header's chip, the
// scenario editor's field, and the claim on the tool in both halves. How a
// link line is read, stored and merged is the app's.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ExternalLink } from "@specdriven/client";
import { closeTopAppDialog } from "@specdriven/app/src/plugins/client/appDialogs";
import { claimOnProgram, linkPrograms } from "@specdriven/app/src/plugins/client/linkPrograms";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { createFeature } from "@specdriven/app/src/server/features";
import { parseFeature } from "@specdriven/app/src/server/parser";
import { writeState } from "@specdriven/app/src/server/state";
import { QTEST_REFUSAL } from "../src/tool";
import { EMPTY_DRAFT, caseIdFromUrl, draftOf, resolveDraft, withUrl } from "../src/ui/linkDraft";
import { QtestFeatureChip, QtestScenarioField } from "../src/ui/QtestLinkFields";
import { mountQtest, mountQtestClient } from "./app";

const URL_42 = "https://acme.qtestnet.com/p/12/portal/project#tab=testdesign&object=1&id=901";
const LINK: ExternalLink = { program: "qTest", ticket: "TC-42", url: URL_42 };
const FILE = "specs/quote-policy.feature.md";
const FEATURE = parseFeature("# Quote Policy\n\n## Basic Quote @v1 [proposed]\n\n- **Given** a customer\n");

const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "HTMLInputElement",
  "Element",
  "Node",
  "Event",
  "FocusEvent",
  "KeyboardEvent",
  "MouseEvent",
  "IS_REACT_ACT_ENVIRONMENT",
] as const;
const saved = new Map<string, PropertyDescriptor | undefined>();
let happyWindow: Window | undefined;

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
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete (globalThis as unknown as Record<string, unknown>)[key];
  }
  await happyWindow?.happyDOM.close();
});

let root: Root | null = null;
let host: HTMLElement | null = null;
let unmount: (() => Promise<void>) | null = null;

afterEach(async () => {
  if (root) await act(() => root!.unmount());
  root = null;
  host?.remove();
  host = null;
  await unmount?.();
  unmount = null;
});

async function render(el: React.ReactElement): Promise<void> {
  if (!root) {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  }
  await act(async () => root!.render(el));
}

const field = (label: string) => host!.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
const button = (text: string) => [...host!.querySelectorAll("button")].find((b) => b.textContent === text)!;
const click = (el: HTMLElement) => act(async () => el.click());
const errorText = () => host!.querySelector(".error")?.textContent ?? null;

async function type(label: string, value: string): Promise<void> {
  const input = field(label)!;
  await act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
  });
}

describe("what is typed", () => {
  test("the id comes off the url only when the url spells it out", () => {
    expect(caseIdFromUrl(URL_42)).toBe("");
    expect(caseIdFromUrl("https://acme.qtestnet.com/p/12/portal/project#tab=testdesign&id=TC-42")).toBe("TC-42");
    expect(caseIdFromUrl("https://acme.qtestnet.com/search?q=tc-7")).toBe("TC-7");
    expect(caseIdFromUrl("not a url")).toBe("");
    expect(caseIdFromUrl("https://q.example/%zz/TC-8")).toBe("TC-8");
  });

  test("a url fills the id while it is empty or derived; a typed one stays", () => {
    const derived = withUrl(EMPTY_DRAFT, "https://q.example/TC-5");
    expect(derived).toEqual({ ticket: "TC-5", url: "https://q.example/TC-5" });
    expect(withUrl(derived, "https://q.example/TC-6").ticket).toBe("TC-6");
    expect(withUrl({ ticket: "TC-42", url: "" }, URL_42)).toEqual(draftOf(LINK));
    expect(withUrl({ ticket: "TC-42", url: "" }, "https://q.example/TC-6").ticket).toBe("TC-42");
  });

  test("empty is no link; a whole one resolves; anything partial is an error", () => {
    expect(resolveDraft(EMPTY_DRAFT)).toEqual({ link: null });
    expect(resolveDraft({ ticket: " TC-42 ", url: ` ${URL_42} ` })).toEqual({ link: LINK });
    expect(resolveDraft({ ticket: "TC-42", url: "" })).toEqual({ link: null, error: "Enter the test case's url." });
    expect(resolveDraft({ ticket: "", url: URL_42 })).toEqual({ link: null, error: "Enter the test case id (TC-42)." });
    expect(resolveDraft({ ticket: "TC-42", url: "qtestnet.com" }).error).toBe('Not a web link: "qtestnet.com"');
    expect(resolveDraft({ ticket: "TC[1]", url: URL_42 }).error).toContain("brackets");
    expect(resolveDraft({ ticket: "TC-42", url: "https://q.example/a(b)" }).error).toContain("parentheses");
  });
});

describe("the feature header's chip", () => {
  test("links a test case from its popover, which stays open on what is wrong", async () => {
    const saves: (ExternalLink | null)[] = [];
    let answer: string | null = "The feature changed meanwhile.";
    const chip = (link?: ExternalLink) => (
      <QtestFeatureChip file={FILE} feature={FEATURE} link={link} saveLink={async (l) => (saves.push(l), answer)} />
    );
    await render(chip());
    expect(field("Test case url")).toBeNull();
    await click(button("Link qTest"));
    await type("Test case url", URL_42);
    await click(button("Save"));
    expect(errorText()).toBe("Enter the test case id (TC-42).");
    expect(saves).toEqual([]);

    await type("Test case id", "TC-42");
    expect(errorText()).toBeNull();
    expect(host!.querySelector("code")!.textContent).toBe(`[qTest:TC-42](${URL_42})`);
    // Refused by the app, the popover says why and keeps what was typed.
    await click(button("Save"));
    expect(saves).toEqual([LINK]);
    expect(errorText()).toBe("The feature changed meanwhile.");
    answer = null;
    await click(button("Save"));
    expect(field("Test case url")).toBeNull();
    await render(chip(LINK));
    expect(button("qTest:TC-42")).toBeDefined();
    expect(host!.querySelector<HTMLAnchorElement>('a[aria-label="Open qTest:TC-42"]')!.href).toBe(URL_42);
  });

  test("cleared fields remove the link, and ESC closes the popover with nothing saved", async () => {
    const saves: (ExternalLink | null)[] = [];
    await render(
      <QtestFeatureChip file={FILE} feature={FEATURE} link={LINK} saveLink={async (l) => (saves.push(l), null)} />,
    );
    await click(button("qTest:TC-42"));
    expect(field("Test case id")!.value).toBe("TC-42");
    // App closes the dialog opened last on ESC.
    await act(async () => void closeTopAppDialog());
    expect(field("Test case id")).toBeNull();
    expect(saves).toEqual([]);

    await click(button("qTest:TC-42"));
    await click(host!.querySelector<HTMLButtonElement>('[aria-label="Remove the test case link"]')!);
    await click(button("Remove link"));
    expect(saves).toEqual([null]);
    expect(field("Test case id")).toBeNull();
  });
});

describe("the scenario editor's field", () => {
  test("opens on the scenario's link, passes on each whole link, and says why a partial one is none", async () => {
    const said: [string, unknown][] = [];
    const el = (error: string | null = null) => (
      <QtestScenarioField
        scenario={FEATURE.scenarios[0]!}
        link={LINK}
        onLink={(l) => said.push(["link", l])}
        onProblem={(p) => said.push(["problem", p])}
        error={error}
      />
    );
    await render(el());
    expect(field("Test case url")!.value).toBe(URL_42);
    // Opening it changes nothing.
    expect(said).toEqual([]);
    await type("Test case id", "TC-43");
    expect(said.splice(0)).toEqual([["problem", null], ["link", { ...LINK, ticket: "TC-43" }]]);
    await type("Test case id", "");
    expect(said.splice(0)).toEqual([["problem", "Enter the test case id (TC-42)."], ["link", null]]);
    // The app hands the reason back once a save was stopped by it.
    expect(errorText()).toBeNull();
    await render(el("Enter the test case id (TC-42)."));
    expect(errorText()).toBe("Enter the test case id (TC-42).");
    await click(host!.querySelector<HTMLButtonElement>('[aria-label="Remove the test case link"]')!);
    expect(said.splice(0)).toEqual([["problem", null], ["link", null]]);
  });
});

describe("the claim on qTest", () => {
  test("puts the chip and the field in the app while the browser half is mounted", async () => {
    unmount = await mountQtestClient();
    expect(claimOnProgram("QTEST")).toMatchObject({
      program: "qTest",
      label: "qTest test case",
      refusal: QTEST_REFUSAL,
      FeatureChip: QtestFeatureChip,
      ScenarioField: QtestScenarioField,
    });
    await unmount();
    unmount = null;
    expect(linkPrograms.list()).toEqual([]);
  });

  test("a ticket on the server can't go under qTest while the plugin is on", async () => {
    const dir = await mkdtemp(join(tmpdir(), "specdriven-qtest-claim-"));
    const before = process.env.SPECDRIVEN_ROOT;
    process.env.SPECDRIVEN_ROOT = dir;
    try {
      const data = join(dir, "data");
      await createFeature(data, "Quote Policy");
      await writeState({ dataRepo: data, reloadFrequencySeconds: 0 }, dir);
      unmount = await mountQtest();
      const res = (await handleApi(
        new Request(`http://localhost/api/features/${encodeURIComponent(FILE)}/tickets`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ links: [LINK] }),
        }),
      ))!;
      expect({ status: res.status, body: await res.json() }).toEqual({ status: 400, body: { error: QTEST_REFUSAL } });
    } finally {
      reloader.stop();
      if (before === undefined) delete process.env.SPECDRIVEN_ROOT;
      else process.env.SPECDRIVEN_ROOT = before;
      await rm(dir, { recursive: true, force: true });
    }
  });
});
