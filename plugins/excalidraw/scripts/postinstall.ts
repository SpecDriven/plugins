// Runs after `bun install`: takes `__dirname` out of the Excalidraw package.
//
// Its font code has a branch for Node that names it. The browser never takes
// that branch, but the bundler replaces the name with the folder the package
// is in, so the built file would carry a path of the computer it was built
// on — and would differ on every computer, which scripts/check-dist.ts at
// the root of this repository refuses.
//
// The file is replaced, not written to: bun may have linked it to its cache,
// which other projects share.

import { rename } from "node:fs/promises";
import { join } from "node:path";

const dir = join(import.meta.dir, "../node_modules/@excalidraw/excalidraw/dist/prod");

for await (const name of new Bun.Glob("*.js").scan(dir)) {
  const file = join(dir, name);
  const code = await Bun.file(file).text();
  if (!code.includes("${__dirname}/")) continue;
  await Bun.write(`${file}.new`, code.replaceAll("${__dirname}/", "/"));
  await rename(`${file}.new`, file);
  console.log(`${name}: __dirname taken out`);
}
