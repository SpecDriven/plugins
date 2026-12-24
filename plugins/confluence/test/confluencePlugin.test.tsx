// The Confluence plugin's browser half (specs/external-links/confluence-wiki
// .feature.md "Confluence is on while the plugin is on"): "Publish to
// Confluence…" in a feature's ⋯ menu and in a folder's, the dialogs they
// open, and Settings → Confluence — there while the plugin is on, never in
// the demo or the hosted app.

import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { Window } from "happy-dom";

const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLFormElement",
  "Element",
  "Node",
  "Text",
  "Event",
  "CustomEvent",
  "KeyboardEvent",
  "MouseEvent",
  "FocusEvent",
  "PopStateEvent",
  "MutationObserver",
  "ResizeObserver",
  "getComputedStyle",
  "matchMedia",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "localStorage",
  "sessionStorage",
  "IS_REACT_ACT_ENVIRONMENT",
] as const;

const saved = new Map<string, PropertyDescriptor | undefined>();
let happyWindow: Window | undefined;

beforeAll(() => {
  happyWindow = new Window({ url: "http://localhost/" });
  const w = happyWindow as unknown as Record<string, unknown>;
  for (const key of DOM_GLOBALS) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    let value = key === "IS_REACT_ACT_ENVIRONMENT" ? true : (w[key] ?? w.window);
    if (typeof value === "function" && /^[a-z]/.test(key)) value = (value as Function).bind(w);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
});

afterAll(async () => {
  await new Promise((r) => setTimeout(r, 0));
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete (globalThis as unknown as Record<string, unknown>)[key];
  }
  saved.clear();
  await happyWindow?.happyDOM.close();
});

import { renderToStaticMarkup } from "react-dom/server";
import { manifest, mountConfluenceClient } from "./app";
import type { ConfluencePublishResult } from "@specdriven/app/src/frontend/confluencePublish";
import { setRepoReadOnly } from "@specdriven/app/src/frontend/repoReadOnly";
import confluenceClient from "../src/client";
import { finishedMessage } from "../src/ui/ConfluenceDialogs";
import { fetchConfluencePause, saveConfluencePause } from "../src/ui/ConfluencePause";
import { ConfluenceSettings } from "../src/ui/ConfluenceSettings";
import { confluenceStore } from "../src/ui/store";
import { featureActions, featureDialogs, visibleFeatureActions } from "@specdriven/app/src/plugins/client/featureActions";
import { folderActions, visibleFolderActions } from "@specdriven/app/src/plugins/client/folderActions";
import { CORE_SETTINGS_ORDER, sectionsAfter, settingsSections, visibleSettingsSections } from "@specdriven/app/src/plugins/client/settings";
import { parseFeature } from "@specdriven/app/src/server/parser";

let dispose: (() => Promise<void>) | null = null;
const mount = async () => void (dispose = await mountConfluenceClient());
async function unmount() {
  await dispose?.();
  dispose = null;
}
const LABEL = "Publish to Confluence…";
const realFetch = globalThis.fetch;

afterEach(async () => {
  globalThis.fetch = realFetch;
  confluenceStore.close();
  setRepoReadOnly(null);
  await unmount();
});

describe("the plugin's browser half", () => {
  const feature = parseFeature("# Quote Policy\n");
  const where = (demo: boolean, hosted: boolean) => ({ demo, hosted });
  const offered = (demo: boolean, hosted: boolean) => [
    ...visibleFeatureActions(featureActions.list(), { file: "f", feature, ...where(demo, hosted) }),
    ...visibleFolderActions(folderActions.list(), { path: "specs/a", label: "A", features: [], ...where(demo, hosted) }),
    ...visibleSettingsSections(settingsSections.list(), where(demo, hosted)),
  ].filter((item) => item.id === "confluence").length;

  test("the browser half goes by the id package.json names", () => {
    expect(confluenceClient.name).toBe(manifest.id);
  });

  test("both menu items, the dialog, the section and its styles come with the plugin and go with it", async () => {
    const styles = () => document.querySelectorAll('style[data-plugin="confluence"]').length;
    expect([offered(false, false), styles()]).toEqual([0, 0]);
    await mount();
    expect([offered(false, false), styles()]).toEqual([3, 1]);
    expect(featureActions.list().map((a) => a.label)).toEqual([LABEL]);
    expect(folderActions.list().map((a) => a.label)).toEqual([LABEL]);
    expect(featureDialogs.list().map((d) => d.id)).toEqual(["confluence"]);
    expect(settingsSections.list().find((s) => s.id === "confluence")?.title).toBe("Confluence");
    // Drawn after one of the app's own sections, qTest's until 0.1.344.
    const own = Object.keys(CORE_SETTINGS_ORDER) as (keyof typeof CORE_SETTINGS_ORDER)[];
    expect(own.flatMap((after) => sectionsAfter(settingsSections.list(), after)).map((s) => s.id)).toContain("confluence");
    confluenceStore.openFeature("f");
    await unmount();
    expect([offered(false, false), styles(), featureDialogs.list().length]).toEqual([0, 0, 0]);
    expect(confluenceStore.state()).toBeNull();
  });

  test("none of it in the demo or the hosted app", async () => {
    await mount();
    expect(offered(true, false)).toBe(0);
    expect(offered(false, true)).toBe(0);
  });
});

describe("a folder's dialog", () => {
  const folder = {
    path: "specs/billing",
    label: "Billing",
    features: [
      { file: "specs/billing/invoices.feature.md", name: "Invoices" },
      { file: "specs/billing/tax/vat.feature.md", name: "VAT" },
    ],
  };

  test("opens at once and fills in with the pages the server says the features link, in the tree's order", async () => {
    const linked = { file: folder.features[1]!.file, name: "VAT", linkedUrl: "https://wiki.acme.com/pages/9", parentUrl: "p" };
    let asked = "";
    globalThis.fetch = (async (url: string) => {
      asked = url;
      return Response.json({ features: [linked] });
    }) as unknown as typeof fetch;
    const done = confluenceStore.openFolder(folder);
    expect(confluenceStore.state()).toEqual({ kind: "folder", path: folder.path, label: "Billing", features: null });
    await done;
    expect(asked).toBe("/api/folders/specs%2Fbilling/confluence");
    expect(confluenceStore.state()).toMatchObject({ features: [folder.features[0], linked] });
  });

  test("without the server's answer every feature reads as a new page, and one closed meanwhile stays closed", async () => {
    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    await confluenceStore.openFolder(folder);
    expect(confluenceStore.state()).toMatchObject({ features: folder.features });
    const late = confluenceStore.openFolder(folder);
    confluenceStore.close();
    await late;
    expect(confluenceStore.state()).toBeNull();
  });

  test("a finished run says how many pages were published and how many updated", () => {
    const page = (created: boolean) => ({ created }) as ConfluencePublishResult;
    expect(finishedMessage([page(true), page(true)])).toBe("Published 2 in Confluence");
    expect(finishedMessage([page(false)])).toBe("Updated 1 in Confluence");
    expect(finishedMessage([page(true), page(false), page(false)])).toBe("Published 1, updated 2 in Confluence");
  });
});

describe("Settings → Confluence", () => {
  const section = () =>
    renderToStaticMarkup(
      <ConfluenceSettings settings={{ dataDir: "/data" }} patchSettings={async () => true} demo={false} hosted={false} />,
    );

  test("holds the token form, says what a token is for, and the pause under it", () => {
    const markup = section();
    expect(markup).toContain("Confluence personal access tokens");
    expect(markup).toContain("reads pages into a new feature");
    expect(markup).toContain("Add a wiki");
    expect(markup.indexOf("Pause between calls (seconds)")).toBeGreaterThan(markup.indexOf("Add a wiki"));
    expect(markup).toContain('value="1.5"');
  });

  test("the pause is read from the plugin and saved to it, and what it refuses is said", async () => {
    let sent: { url: string; method: string; body: unknown }[] = [];
    const answer = (res: () => Response) => {
      sent = [];
      globalThis.fetch = (async (url: string, init?: RequestInit) => {
        sent.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
        return res();
      }) as unknown as typeof fetch;
    };
    answer(() => Response.json({ pauseSeconds: 0.5 }));
    expect(await fetchConfluencePause()).toBe(0.5);
    expect(sent).toEqual([{ url: "/api/confluence/pause", method: "GET", body: undefined }]);
    answer(() => Response.json({ error: "Not found" }, { status: 404 }));
    expect(await fetchConfluencePause()).toBe(1.5);
    answer(() => Response.json({ pauseSeconds: 3 }));
    expect(await saveConfluencePause(3)).toBe(3);
    expect(sent).toEqual([{ url: "/api/confluence/pause", method: "PUT", body: { pauseSeconds: 3 } }]);
    answer(() => Response.json({ error: "The pause is a number of seconds from 0 to 60" }, { status: 400 }));
    await expect(saveConfluencePause(61)).rejects.toThrow("The pause is a number of seconds from 0 to 60");
    answer(() => new Response("gone", { status: 502 }));
    await expect(saveConfluencePause(2)).rejects.toThrow("The pause was not saved");
  });
});
