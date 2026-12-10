// Where playwright-core comes from. It cannot ride in the plugin's bundle
// like other dependencies: it is 13 MB and reads its own files by folder
// path (package.json, browsers.json), which a bundle built on another
// computer would point at that computer. So it is a plain folder, loaded by
// path, found in this order:
//
//   1. a folder named by TOKENLESS_PROXY_PLAYWRIGHT or the plugin's
//      `playwrightPath` setting: an install the person already has;
//   2. ~/.specdriven/tokenless-proxy/runtime/playwright-core-<version>;
//   3. downloaded once into (2): the pinned version's tarball from the npm
//      registry, refused unless its sha512 is the one written here.
//
// Only the library is fetched. The browser is the Chrome or Edge already
// installed (browser.ts), so no browser download ever happens.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { gunzipSync } from "node:zlib";
import { proxyHome } from "./store";

export const PLAYWRIGHT_VERSION = "1.62.1";
/** The npm registry's integrity for playwright-core-1.62.1.tgz (as in bun.lock). */
export const PLAYWRIGHT_SHA512 =
  "wPYSwEBJY9GHraISXqyqtx0na0LpO3XEX7jNDhntbex7tzUS7kLnZsOlFruFJB4Hi/rhDMjXGqHewDZ68nYZVw==";

const DEFAULT_REGISTRY = "https://registry.npmjs.org";

/** What the plugin uses of playwright-core; the real types stay out of the bundle. */
export interface PlaywrightModule {
  chromium: { launchPersistentContext(userDataDir: string, options: Record<string, unknown>): Promise<unknown> };
}

export interface RuntimePackage {
  version: string;
  sha512: string;
}

const PINNED: RuntimePackage = { version: PLAYWRIGHT_VERSION, sha512: PLAYWRIGHT_SHA512 };

export function runtimeDir(pkg: RuntimePackage = PINNED): string {
  return join(proxyHome(), "runtime", `playwright-core-${pkg.version}`);
}

function tarballUrl(pkg: RuntimePackage): string {
  const registry = (process.env.TOKENLESS_PROXY_REGISTRY || DEFAULT_REGISTRY).replace(/\/+$/, "");
  return `${registry}/playwright-core/-/playwright-core-${pkg.version}.tgz`;
}

/** A NUL-ended text field of a tar header. */
function field(block: Buffer, start: number, length: number): string {
  const slice = block.subarray(start, start + length);
  const end = slice.indexOf(0);
  return slice.subarray(0, end === -1 ? length : end).toString("utf8");
}

/** The `path` record of a pax extended header, which carries a name too long for the classic fields. */
function paxPath(data: Buffer): string | null {
  for (let at = 0; at < data.length; ) {
    const space = data.indexOf(0x20, at);
    if (space === -1) break;
    const length = Number(data.subarray(at, space).toString("ascii"));
    if (!Number.isInteger(length) || length <= 0) break;
    const record = data.subarray(space + 1, at + length - 1).toString("utf8");
    if (record.startsWith("path=")) return record.slice(5);
    at += length;
  }
  return null;
}

export interface TarFile {
  path: string;
  data: Buffer;
}

/** The regular files of a tar archive: ustar names, GNU long names and pax paths. Links and devices are skipped. */
export function tarFiles(archive: Buffer): TarFile[] {
  const files: TarFile[] = [];
  let longName: string | null = null;
  for (let at = 0; at + 512 <= archive.length; ) {
    const header = archive.subarray(at, at + 512);
    if (header.every((b) => b === 0)) break;
    const size = parseInt(field(header, 124, 12).trim() || "0", 8);
    if (!Number.isInteger(size) || size < 0) throw new Error("the archive is damaged");
    const type = String.fromCharCode(header[156] || 0x30);
    const data = archive.subarray(at + 512, at + 512 + size);
    if (data.length !== size) throw new Error("the archive is cut short");
    at += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      longName = paxPath(data) ?? longName;
    } else if (type === "L") {
      longName = field(data, 0, data.length);
    } else {
      const prefix = field(header, 345, 155);
      const name = longName ?? (prefix ? `${prefix}/${field(header, 0, 100)}` : field(header, 0, 100));
      longName = null;
      if (type === "0") files.push({ path: name, data });
    }
  }
  return files;
}

/** Unpack an npm tarball's `package/` folder into `dir`. A path that would leave `dir` is refused. */
async function unpack(tarball: Buffer, dir: string): Promise<void> {
  const root = resolve(dir);
  for (const file of tarFiles(gunzipSync(tarball))) {
    const rel = file.path.split("/").slice(1).join("/");
    if (!rel) continue;
    const target = resolve(root, rel);
    if (!target.startsWith(root + sep)) throw new Error(`the archive names a file outside its folder: ${file.path}`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.data);
  }
}

/**
 * Download the package, check it, unpack it into its runtime folder. The
 * folder appears only once everything is written (unpacked beside it, then
 * moved), so a folder that is there is whole.
 */
export async function downloadRuntime(pkg: RuntimePackage = PINNED): Promise<string> {
  const dir = runtimeDir(pkg);
  const url = tarballUrl(pkg);
  let tarball: Buffer;
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) throw new Error(`the server answered ${res.status}`);
    tarball = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    throw new Error(
      `Could not download playwright-core ${pkg.version} from ${url}: ${(e as Error).message}. ` +
        "It is needed once; check the network, or set TOKENLESS_PROXY_PLAYWRIGHT to a playwright-core folder.",
    );
  }
  const sha512 = createHash("sha512").update(tarball).digest("base64");
  if (sha512 !== pkg.sha512) {
    throw new Error(
      `The playwright-core ${pkg.version} download from ${url} is not the expected file (its checksum differs), so it was not used.`,
    );
  }
  const staging = `${dir}.${process.pid}.tmp`;
  await rm(staging, { recursive: true, force: true });
  try {
    await unpack(tarball, staging);
    await rm(dir, { recursive: true, force: true });
    await rename(staging, dir);
  } catch (e) {
    await rm(staging, { recursive: true, force: true });
    throw e;
  }
  return dir;
}

function load(dir: string): PlaywrightModule {
  const mod = createRequire(join(dir, "package.json"))(dir) as Partial<PlaywrightModule> | null;
  if (typeof mod?.chromium?.launchPersistentContext !== "function") {
    throw new Error(`${dir} is not a playwright-core folder.`);
  }
  return mod as PlaywrightModule;
}

let downloading: Promise<string> | null = null;

export interface RuntimeOptions {
  /** A playwright-core folder to use as it is (the plugin's `playwrightPath` setting). */
  path?: string | null;
  /** Called once when a download starts, so the session can say it is setting up. */
  onDownload?: () => void;
  /** The package to fetch when none is on disk; the pinned one outside tests. */
  pkg?: RuntimePackage;
}

/** playwright-core, loaded from where it is, fetched first when it is nowhere. Concurrent callers share one download. */
export async function loadPlaywright(options: RuntimeOptions = {}): Promise<PlaywrightModule> {
  const named = process.env.TOKENLESS_PROXY_PLAYWRIGHT || options.path;
  if (named) {
    if (!existsSync(join(named, "package.json"))) throw new Error(`There is no playwright-core folder at ${named}.`);
    return load(named);
  }
  const pkg = options.pkg ?? PINNED;
  const dir = runtimeDir(pkg);
  if (!existsSync(join(dir, "package.json"))) {
    options.onDownload?.();
    downloading ??= downloadRuntime(pkg).finally(() => {
      downloading = null;
    });
    await downloading;
  }
  return load(dir);
}
