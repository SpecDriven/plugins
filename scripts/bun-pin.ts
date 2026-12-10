// The Bun version this repository's CI runs (`BUN_VERSION` in
// .github/workflows/ci.yml), and the refusal for a release cut with another.
//
// CI rebuilds every plugin with the pinned Bun and compares the result with
// the committed dist/ (scripts/check-dist.ts), and installs with
// `--frozen-lockfile`. Another Bun bundles differently and may write a
// lockfile the pinned one cannot read, so a release cut with it fails CI
// only after the zip is written — and a released zip is never written again.

import { join } from "node:path";

export const PIN_FILE = ".github/workflows/ci.yml";

/** The `BUN_VERSION: <version>` a workflow file sets, if it sets one. */
export function pinnedBunVersion(workflow: string): string | undefined {
  return /^\s*BUN_VERSION:\s*["']?([^\s"'#]+)["']?\s*(#.*)?$/m.exec(workflow)?.[1];
}

/** The version CI pins, read from the repository at `root`; undefined when it pins none. */
export async function readBunPin(root: string): Promise<string | undefined> {
  const file = Bun.file(join(root, PIN_FILE));
  return (await file.exists()) ? pinnedBunVersion(await file.text()) : undefined;
}

/** Why a release may not be cut with the Bun that is `running`; undefined when it may. */
export function bunPinRefusal(pinned: string | undefined, running: string): string | undefined {
  if (!pinned || pinned === running) return undefined;
  const folder = `/tmp/bun-${pinned}`;
  return [
    `This is Bun ${running}, and ${PIN_FILE} pins Bun ${pinned}: no release was cut.`,
    `Lockfiles and release bundles must be produced with Bun ${pinned}, the version CI rebuilds and compares them with.`,
    `To use Bun ${pinned} without changing the Bun this computer has, install it in a scratch folder and put it first on PATH:`,
    "",
    `  mkdir -p ${folder} && (cd ${folder} && bun add --exact bun@${pinned})`,
    `  PATH="${folder}/node_modules/.bin:$PATH" bun scripts/release.ts …`,
  ].join("\n");
}
