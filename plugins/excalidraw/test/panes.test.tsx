// Opening a tool's pane (specs/app/plugins.feature.md "A plugin loads part of
// its browser half on demand"): the panes and their library are fetched then,
// not before, and a dialog that can be closed stands in until they are here —
// or when they cannot be had. The panes themselves need a real canvas; these
// are stand-ins that show what they were opened on.
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { imageTools, type ImageToolOpen, type ImageToolResult } from "@specdriven/app/src/plugins/client/imageTools";
import { mountExcalidraw } from "./app";

const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "Element",
  "Node",
  "Event",
  "KeyboardEvent",
  "MutationObserver",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "IS_REACT_ACT_ENVIRONMENT",
] as const;
const saved = new Map<string, PropertyDescriptor | undefined>();
let happyWindow: Window;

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
  // React's scheduler may still have a task queued; let it run with a window.
  await new Promise((r) => setTimeout(r, 0));
  for (const [key, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete (globalThis as unknown as Record<string, unknown>)[key];
  }
  await happyWindow.happyDOM.close();
});

const svg = new File(["<svg/>"], "flow.excalidraw.svg", { type: "image/svg+xml" });
const png = new File(["x"], "shot-markup.png", { type: "image/png" });
const panes = {
  ExcalidrawPane: (p: { edit?: { name: string }; importFile?: File; onInsert(f: File): void }) => (
    <button onClick={() => p.onInsert(svg)}>{`draw ${p.edit?.name ?? p.importFile?.name ?? "new"}`}</button>
  ),
  MarkupPane: (p: { src: string; alt: string; onSave(r: { file: File } | { url: string }): void }) => (
    <button onClick={() => p.onSave({ file: png })}>{`mark up ${p.alt} ${p.src}`}</button>
  ),
};

let asked: string[] = [];
let answer: () => Promise<unknown>;
let unmount: () => Promise<void>;
let root: Root | undefined;
let host: HTMLElement;
let results: ImageToolResult[] = [];
let cancelled = 0;
const consoleError = console.error;

beforeEach(async () => {
  asked = [];
  results = [];
  cancelled = 0;
  answer = async () => panes;
  host = document.createElement("div");
  document.body.appendChild(host);
  unmount = await mountExcalidraw((name) => {
    asked.push(name);
    return answer();
  });
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  host.remove();
  await unmount();
  console.error = consoleError;
});

async function open(id: string, on: ImageToolOpen) {
  const { Pane } = imageTools.get(id)!;
  root = createRoot(host);
  await act(async () =>
    root!.render(<Pane open={on} onSave={(r) => void results.push(r)} onCancel={() => void cancelled++} />),
  );
}
const button = () => host.querySelector("button")!;

test("the library is asked for when a pane opens, not when the plugin starts", async () => {
  expect(imageTools.list().map((t) => t.id)).toEqual(["excalidraw-diagram", "excalidraw-markup"]);
  expect(asked).toEqual([]);
  await open("excalidraw-diagram", { mode: "new" });
  expect(asked).toEqual(["panes"]);
  expect(button().textContent).toBe("draw new");
});

test("a diagram opens under its name, a picked file under its own, and what is drawn goes to the editor", async () => {
  await open("excalidraw-diagram", {
    mode: "edit",
    image: { alt: "flow.excalidraw", src: "/api/images/flow-excalidraw-1a2b3c4d.svg" },
  });
  expect(button().textContent).toBe("draw flow");
  await act(async () => button().click());
  expect(results).toEqual([{ file: svg }]);
  await act(async () => root!.unmount());
  await open("excalidraw-diagram", { mode: "new", file: new File(["{}"], "Plan.excalidraw") });
  expect(button().textContent).toBe("draw Plan.excalidraw");
});

test("a marked-up image keeps its alt", async () => {
  await open("excalidraw-markup", { mode: "edit", image: { alt: "shot", src: "/api/images/shot-1a2b3c4d.png" } });
  expect(button().textContent).toBe("mark up shot /api/images/shot-1a2b3c4d.png");
  await act(async () => button().click());
  expect(results).toEqual([{ file: png, alt: "shot" }]);
});

test("while the library is on its way the pane says so, and can be cancelled", async () => {
  let arrive!: (m: unknown) => void;
  answer = () => new Promise((resolve) => (arrive = resolve));
  await open("excalidraw-diagram", { mode: "new" });
  expect(host.querySelector('[role="status"]')?.textContent).toBe("Loading Excalidraw…");
  await act(async () => button().click());
  expect(cancelled).toBe(1);
  await act(async () => arrive(panes));
  expect(button().textContent).toBe("draw new");
});

test("a library that cannot be had is said in the pane, which closes with the text as it was", async () => {
  console.error = () => {};
  answer = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module"));
  await open("excalidraw-markup", { mode: "edit", image: { alt: "shot", src: "/api/images/shot-1a2b3c4d.png" } });
  expect(host.querySelector('[role="alert"]')?.textContent).toContain("Excalidraw could not be loaded");
  await act(async () => button().click());
  expect([cancelled, results.length]).toEqual([1, 0]);
});
