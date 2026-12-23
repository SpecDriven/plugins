// What scripts/check-load.ts lets through and what it refuses, on built
// files written here. It loads them over the app checked out beside this
// repository, or the one SPECDRIVEN_APP names.
//
//   bun test scripts

import { afterEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Run the check on a plugin whose built files are `dist`, named in its manifest. */
function check(dist: Record<string, string>, manifest: Record<string, unknown> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "specdriven-check-load-"));
  made.push(dir);
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ specdriven: { id: "sample", client: "./dist/client.js", ...manifest } }));
  for (const [name, code] of Object.entries(dist)) writeFileSync(join(dir, "dist", name), code);
  const run = Bun.spawnSync([process.execPath, join(import.meta.dir, "check-load.ts"), dir]);
  return { code: run.exitCode, out: `${run.stdout}${run.stderr}` };
}

const react = `globalThis.__specdriven?.modules?.["react"]`;
const plugin = `export default { name: "sample", apply() {} };`;

test("a browser half built over the app's React loads", () => {
  const { code, out } = check({ "client.js": `var m = ${react};\nvar Shared = m.createContext(null);\n${plugin}` });
  expect(out).toContain("1 built browser file loaded");
  expect(code).toBe(0);
});

test("a browser half whose React came out empty is refused, with what it throws", () => {
  // As event-model 2.1.1 and event-storming 1.0.1 were built: the shim read
  // React and exported nothing.
  const { code, out } = check({
    "client.js": `var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var require_react = __commonJS(function(exports) {
  var m = ${react};
  var createContext = m.createContext;
});
var import_react = require_react();
var Shared = import_react.createContext(null);
${plugin}`,
  });
  expect(out).toContain("dist/client.js throws as it loads: import_react.createContext is not a function");
  expect(code).toBe(1);
});

test("a browser half that exports no plugin, or is not there, is refused", () => {
  expect(check({ "client.js": "export const tab = 1;" })).toMatchObject({
    code: 1,
    out: expect.stringContaining("its default export is not a plugin"),
  });
  expect(check({})).toMatchObject({ code: 1, out: expect.stringContaining("dist/client.js is missing") });
});

test("a part loaded on demand is loaded too, and a plugin with no browser half has nothing to load", () => {
  const lazy = { lazy: { pane: "./dist/pane.js" } };
  expect(check({ "client.js": plugin, "pane.js": "export const Pane = document.title;" }, lazy)).toMatchObject({
    code: 0,
    out: expect.stringContaining("2 built browser files loaded"),
  });
  expect(check({ "client.js": plugin, "pane.js": `throw new Error("no pane");` }, lazy)).toMatchObject({
    code: 1,
    out: expect.stringContaining("dist/pane.js throws as it loads: no pane"),
  });
  expect(check({}, { client: undefined }).code).toBe(0);
});
