// Check that each plugin's built browser half loads: dist/client.js, and the
// parts it loads on demand, imported the way the app's page imports them —
// over the React and the SDK the app publishes. A bundle can match its
// source and still throw as it loads, when what built it went wrong: Bun
// 1.4.5 dropped the exports of the app's React from event-model 2.1.1 and
// event-storming 1.0.1, and their tabs were missing from every app.
//
//   bun scripts/check-load.ts                  every plugin the index lists
//   bun scripts/check-load.ts plugins/<name>   that one
//
// The app checkout is ../specdriven-app, or SPECDRIVEN_APP. Its own
// `publishSdk` puts the shared modules in place, and its happy-dom stands in
// for the page. Loading is all this does: the plugin is not mounted, and
// nothing is drawn. An app from before plugins had an SDK on the page has
// nothing to load them over, and is passed over.

import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dir, "..");
const app = resolve(process.env.SPECDRIVEN_APP ?? join(root, "..", "specdriven-app"));
const appVersion: string = (await Bun.file(join(app, "package.json")).json()).version;
const sdkModule = join(app, "src/plugins/client/sdk.ts");
if (!existsSync(sdkModule)) {
  console.log(`browser halves not loaded — SpecDriven ${appVersion} publishes no SDK for them`);
  process.exit(0);
}

// The page: what a browser has and Bun has not, and an address.
const { Window } = await import(Bun.resolveSync("happy-dom", app));
const page = new Window({ url: "http://localhost/" });
for (const name of ["window", "self", "document", "navigator", "location"]) {
  Object.defineProperty(globalThis, name, { value: page[name], configurable: true, writable: true });
}
for (const name of Object.getOwnPropertyNames(page)) {
  if (!(name in globalThis)) Object.defineProperty(globalThis, name, { value: page[name], configurable: true, writable: true });
}
// happy-dom has canvases but no drawing context, which a library may look at
// as it loads (Excalidraw asks whether one has filters).
page.HTMLCanvasElement.prototype.getContext = () => ({});
const { publishSdk } = await import(sdkModule);
publishSdk();

const isPlugin = (value: unknown): boolean => typeof (value as { apply?: unknown } | undefined)?.apply === "function";

/** Why a built file does not load, or null when it does. */
async function loadProblem(file: string, isClientHalf: boolean): Promise<string | null> {
  if (!existsSync(file)) return "is missing; run `specdriven plugin build`";
  try {
    const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
    // What the app's loader asks of a browser half (src/plugins/client/loader.ts).
    if (isClientHalf && !isPlugin(mod.default)) return "its default export is not a plugin ({ name, apply })";
    return null;
  } catch (err) {
    return `throws as it loads: ${(err as Error)?.message ?? err}`;
  }
}

const args = process.argv.slice(2);
const index = await Bun.file(join(root, "marketplace.json")).json();
const dirs = args.length
  ? args.map((arg) => resolve(root, arg))
  : (index.plugins as { source: string }[]).filter((row) => row.source.startsWith("./")).map((row) => resolve(root, row.source));

const problems: string[] = [];
let loaded = 0;
for (const dir of dirs) {
  const { client, lazy = {} } = (await Bun.file(join(dir, "package.json")).json()).specdriven ?? {};
  const files = [client, ...Object.values(lazy)].filter((file): file is string => typeof file === "string");
  for (const file of files) {
    const path = join(dir, file);
    const problem = await loadProblem(path, file === client);
    if (problem) problems.push(`${relative(root, path)} ${problem}`);
    else loaded++;
  }
}

if (problems.length) {
  console.error(`Built browser halves, loaded over SpecDriven ${appVersion}:`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`${loaded} built browser file${loaded === 1 ? "" : "s"} loaded over SpecDriven ${appVersion}`);
// A loaded library may have left a timer running.
process.exit(0);
