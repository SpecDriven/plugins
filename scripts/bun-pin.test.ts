// scripts/release.ts refuses a Bun other than the one CI pins.
//
//   bun test scripts

import { afterAll, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { bunPinRefusal, PIN_FILE, pinnedBunVersion, readBunPin } from "./bun-pin";

const root = resolve(import.meta.dir, "..");
const scratch: string[] = [];
afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});

/** A marketplace with no plugins whose CI pins `pin`, holding this repository's release script. */
function marketplace(pin: string): string {
  const dir = mkdtempSync(join(tmpdir(), "bun-pin-"));
  scratch.push(dir);
  mkdirSync(join(dir, ".github/workflows"), { recursive: true });
  writeFileSync(join(dir, PIN_FILE), `name: CI\nenv:\n  # the pin\n  BUN_VERSION: ${pin}\njobs: {}\n`);
  writeFileSync(join(dir, "marketplace.json"), JSON.stringify({ name: "test", plugins: [] }));
  mkdirSync(join(dir, "scripts"));
  for (const f of ["release.ts", "bun-pin.ts"]) cpSync(join(root, "scripts", f), join(dir, "scripts", f));
  return dir;
}

function release(dir: string) {
  const run = Bun.spawnSync([process.execPath, "scripts/release.ts", "plugins/some-plugin"], {
    cwd: dir,
    // No app to build with: a run that gets past the check stops at the index.
    env: { ...process.env, SPECDRIVEN_APP: join(dir, "no-app") },
    stdout: "pipe",
    stderr: "pipe",
  });
  return { exitCode: run.exitCode, stderr: run.stderr.toString() };
}

test("a workflow's BUN_VERSION is read plain, quoted and with a comment after it", () => {
  expect(pinnedBunVersion("env:\n  BUN_VERSION: 1.3.14\n  PLUGIN: plugins/x\n")).toBe("1.3.14");
  expect(pinnedBunVersion('env:\n  BUN_VERSION: "1.4.5"\n')).toBe("1.4.5");
  expect(pinnedBunVersion("env:\n  BUN_VERSION: '1.4.5' # as the app's CI\n")).toBe("1.4.5");
  expect(pinnedBunVersion("env:\n  # BUN_VERSION: 9.9.9\n  NODE_VERSION: 24\n")).toBeUndefined();
});

test("the pinned Bun, and a repository that pins none, are not refused", () => {
  expect(bunPinRefusal("1.3.14", "1.3.14")).toBeUndefined();
  expect(bunPinRefusal(undefined, "1.4.5")).toBeUndefined();
});

test("the refusal names both versions and how to get the pinned one beside the system Bun", () => {
  const refusal = bunPinRefusal("1.3.14", "1.4.5") ?? "";
  expect(refusal).toContain("This is Bun 1.4.5");
  expect(refusal).toContain(`${PIN_FILE} pins Bun 1.3.14`);
  expect(refusal).toContain("bun add --exact bun@1.3.14");
  expect(refusal).toContain('PATH="/tmp/bun-1.3.14/node_modules/.bin:$PATH"');
});

test("release.ts cuts nothing with a Bun other than the pinned one", () => {
  const dir = marketplace("0.0.1");
  const { exitCode, stderr } = release(dir);
  expect(exitCode).toBe(1);
  expect(stderr).toContain(`This is Bun ${Bun.version}`);
  expect(stderr).toContain("pins Bun 0.0.1");
  expect(stderr).toContain("bun add --exact bun@0.0.1");
  // Refused before the index was looked at.
  expect(stderr).not.toContain("marketplace.json");
});

test("release.ts goes on with the pinned Bun", () => {
  const dir = marketplace(Bun.version);
  const { exitCode, stderr } = release(dir);
  expect(stderr).not.toContain("pins Bun");
  expect(stderr).toContain("./plugins/some-plugin is not listed in marketplace.json");
  expect(exitCode).toBe(1);
});

test("this repository pins one Bun, the same in every workflow", async () => {
  const pin = await readBunPin(root);
  expect(pin).toMatch(/^\d+\.\d+\.\d+$/);
  const workflows = join(root, ".github/workflows");
  for (const f of readdirSync(workflows)) {
    const text = readFileSync(join(workflows, f), "utf8");
    if (text.includes("BUN_VERSION:")) expect(`${f}: ${pinnedBunVersion(text)}`).toBe(`${f}: ${pin}`);
  }
});
