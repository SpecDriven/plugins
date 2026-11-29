// qTest as a plugin (specs/app/plugins.feature.md "A plugin adds an action
// to a feature's ⋯ menu", specs/external-links/qtest-test-cases.feature.md
// "Settings switch qTest test cases on"): mounted, its browser half puts
// two items in a feature's ⋯ menu, a dialog beside the Specs tab's and a
// Settings section; unmounted, all of it goes. Its routes exist only while
// it is mounted.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { handleApi } from "@specdriven/app/src/server/api";
import { mountQtest, mountQtestClient } from "./app";
import { featureActions, featureDialogs, visibleFeatureActions } from "@specdriven/app/src/plugins/client/featureActions";
import { settingsSections } from "@specdriven/app/src/plugins/client/settings";
import { parseFeature } from "@specdriven/app/src/server/parser";
import qtestClient from "../src/client";
import { QTEST_CSS } from "../src/ui/styles";

const FEATURE = parseFeature("# Quote Policy\n\n## Basic Quote @v1 [proposed]\n\n- **Given** a customer\n");
const ctx = (over: { demo?: boolean; hosted?: boolean } = {}) => ({
  file: "specs/quote-policy.feature.md",
  feature: FEATURE,
  demo: false,
  hosted: false,
  ...over,
});
let unmount: (() => Promise<void>) | null = null;

// A page for the plugin's <style> and the dialogs' React tree.
const DOM_GLOBALS = ["window", "document", "HTMLElement", "Node", "IS_REACT_ACT_ENVIRONMENT"] as const;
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

afterEach(async () => {
  await unmount?.();
  unmount = null;
});

describe("the browser half", () => {
  test("puts its items in a feature's ⋯ menu, its dialog beside the Specs tab's and its Settings section", async () => {
    unmount = await mountQtestClient({ demo: false, settings: { confluenceEnabled: true } });
    expect(featureActions.list().map((a) => a.label)).toEqual(["Publish qTest Test Cases…", "Publish to Wiki & qTest…"]);
    expect(visibleFeatureActions(featureActions.list(), ctx()).map((a) => a.id)).toEqual(["qtest", "wiki-qtest"]);
    expect(featureDialogs.list().map((d) => d.id)).toEqual(["qtest"]);
    expect(settingsSections.list().map((s) => s.id)).toContain("qtest-token");
    // The page's styles come and go with it.
    expect(qtestClient.name).toBe("qtest");
    expect(document.querySelector('style[data-plugin="qtest"]')!.textContent).toBe(QTEST_CSS);

    await unmount();
    unmount = null;
    expect(featureActions.list()).toEqual([]);
    expect(featureDialogs.list()).toEqual([]);
    expect(settingsSections.list().map((s) => s.id)).not.toContain("qtest-token");
    expect(document.querySelector('style[data-plugin="qtest"]')).toBeNull();
  });

  test("offers nothing in the demo or the hosted app, and Wiki & qTest only while Confluence is on", async () => {
    unmount = await mountQtestClient({ demo: false, settings: { confluenceEnabled: false } });
    const offered = (c: ReturnType<typeof ctx>) => visibleFeatureActions(featureActions.list(), c).map((a) => a.id);
    expect(offered(ctx())).toEqual(["qtest"]);
    expect(offered(ctx({ demo: true }))).toEqual([]);
    expect(offered(ctx({ hosted: true }))).toEqual([]);
  });
});

describe("the host half", () => {
  test("its routes answer while qTest is on, and 404 while it is off", async () => {
    unmount = await mountQtest();
    const tokens = await handleApi(new Request("http://x/api/qtest/tokens"));
    expect(tokens).not.toBeNull();
    await unmount();
    unmount = null;
    expect(await handleApi(new Request("http://x/api/qtest/tokens"))).toBeNull();
    const publish = new Request("http://x/api/features/specs%2Fa.feature.md/qtest", { method: "POST", body: "{}" });
    expect(await handleApi(publish)).toBeNull();
  });
});
