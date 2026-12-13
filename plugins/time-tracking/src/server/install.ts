// ActivityWatch put on this computer from the plugin, for someone who does
// not have it yet. One release is pinned (activitywatch-release.json,
// written by scripts/pin-activitywatch.ts): its installer is downloaded
// from that release's page on GitHub, and opened only when its size and
// SHA-256 are the ones pinned — so what runs is the file that was there
// when this plugin was released, whatever answers the download.
//
//   macOS    the .dmg is mounted, its app copied to Applications (the
//            person's own when the computer's is not writable) and started
//   Windows  ActivityWatch's own installer is opened; the person goes
//            through it
//
// Elsewhere (Linux: the right package depends on the distribution and the
// display server) the plugin points at the release's page instead. An
// ActivityWatch already in Applications is started, not installed again.
//
// Whether it then records what the plugin reads is server/validate.ts.
//
// Node APIs only — this module also runs under Electron.

import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { access, mkdir, mkdtemp, open, readdir, rename, rm, rmdir } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { InstallPhase, InstallView } from "../shared";
import pins from "./activitywatch-release.json";
import { timeTrackingHome } from "./store";

export interface PinnedFile {
  name: string;
  size: number;
  /** Lowercase hex. */
  sha256: string;
}

export interface PinnedRelease {
  version: string;
  tag: string;
  /** By `${platform}-${arch}`. */
  files: Record<string, PinnedFile>;
}

/** The release the plugin installs. */
export const RELEASE: PinnedRelease = pins;

export const REPO_URL = "https://github.com/ActivityWatch/activitywatch";

/**
 * The installer of ActivityWatch's classic distribution (its default) per
 * platform, as a release names it. The pin script reads this.
 */
export const INSTALL_FILES: Record<string, (version: string) => string> = {
  "darwin-arm64": (v) => `activitywatch-v${v}-macos-arm64.dmg`,
  "darwin-x64": (v) => `activitywatch-v${v}-macos-x86_64.dmg`,
  "win32-x64": (v) => `activitywatch-v${v}-windows-x86_64-setup.exe`,
};

export interface RunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface InstallDeps {
  platform: string;
  arch: string;
  fetch: typeof fetch;
  /** Run a command to its end. */
  run: (cmd: string, args: string[]) => Promise<RunResult>;
  /** Open a file as a double click would, and leave what it starts running. */
  openFile: (path: string) => Promise<void>;
  /** The folders an app is looked for in and put in, in order (macOS). */
  appFolders: string[];
  /** Where a download is kept until it is used. */
  downloads: string;
  release: PinnedRelease;
  /** Where a release's file is downloaded from. */
  downloadUrl: (release: PinnedRelease, name: string) => string;
}

const RUN_TIMEOUT_MS = 180_000;

// macOS's own tools, by their full paths: whatever PATH the app was started with.
const HDIUTIL = "/usr/bin/hdiutil";
const DITTO = "/usr/bin/ditto";
const OPEN = "/usr/bin/open";

/** A command run to its end; one that cannot start, or outlives the limit, answers as a failure. */
const runCommand: InstallDeps["run"] = (cmd, args) =>
  new Promise((done) => {
    execFile(cmd, args, { timeout: RUN_TIMEOUT_MS, windowsHide: true }, (error, stdout, stderr) => {
      const exitCode = error ? (typeof error.code === "number" ? error.code : 1) : 0;
      done({ exitCode, stdout: String(stdout), stderr: String(stderr) || (error ? error.message : "") });
    });
  });

/**
 * Windows: the file handed to Explorer, which opens it as a double click
 * does — an installer that asks for administrator rights gets to ask,
 * which a plain spawn of it would refuse.
 */
const openWithExplorer: InstallDeps["openFile"] = (path) =>
  new Promise((done, fail) => {
    const child = spawn("explorer.exe", [path], { detached: true, stdio: "ignore" });
    child.once("error", fail);
    child.once("spawn", () => {
      child.unref();
      done();
    });
  });

function defaults(): InstallDeps {
  return {
    platform: process.platform,
    arch: process.arch,
    fetch,
    run: runCommand,
    openFile: openWithExplorer,
    appFolders: ["/Applications", join(homedir(), "Applications")],
    downloads: join(timeTrackingHome(), "downloads"),
    release: RELEASE,
    downloadUrl: (release, name) => `${REPO_URL}/releases/download/${release.tag}/${name}`,
  };
}

let overrides: Partial<InstallDeps> = {};

/** Stand-ins for the tests: a platform, a download, the commands. Null puts the real ones back. */
export function setInstallDeps(next: Partial<InstallDeps> | null): void {
  overrides = next ?? {};
}

const deps = (): InstallDeps => ({ ...defaults(), ...overrides });

/** The pinned installer for this kind of computer, or null where the plugin installs nothing. */
export function installFile(d: Pick<InstallDeps, "platform" | "arch" | "release"> = deps()): PinnedFile | null {
  return d.release.files[`${d.platform}-${d.arch}`] ?? null;
}

/** An ActivityWatch app in one of the folders (macOS), or null. */
export async function findApp(folders: string[]): Promise<string | null> {
  for (const folder of folders) {
    const names = await readdir(folder).catch(() => [] as string[]);
    const name = names.find((n) => /^activitywatch.*\.app$/i.test(n));
    if (name) return join(folder, name);
  }
  return null;
}

/** The first folder an app can be put in; the last is made when it is not there. */
async function writableFolder(folders: string[]): Promise<string> {
  for (const [i, folder] of folders.entries()) {
    if (i === folders.length - 1) await mkdir(folder, { recursive: true }).catch(() => {});
    try {
      await access(folder, constants.W_OK);
      return folder;
    } catch {
      // The next one.
    }
  }
  throw new Error("There is no Applications folder to put ActivityWatch in.");
}

async function sha256Of(path: string): Promise<string | null> {
  try {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
    return hash.digest("hex");
  } catch {
    return null;
  }
}

/** The command's failure as a sentence, or nothing when it worked. */
function must(result: RunResult, what: string): void {
  if (result.exitCode === 0) return;
  const said = (result.stderr || result.stdout).trim().split("\n").pop() ?? "";
  throw new Error(`Could not ${what}${said ? `: ${said.slice(0, 200)}` : "."}`);
}

// ---- The install under way ----

interface Job {
  phase: InstallPhase;
  receivedBytes?: number;
  totalBytes?: number;
  error?: string;
}

let job: Job = { phase: "idle" };
let pending: Promise<void> | null = null;

/** The pinned file, downloaded and checked; a copy kept from an earlier try is used when it still matches. */
async function download(d: InstallDeps, file: PinnedFile): Promise<string> {
  await mkdir(d.downloads, { recursive: true });
  const target = join(d.downloads, file.name);
  if ((await sha256Of(target)) === file.sha256) return target;
  // What an earlier try left half-written.
  for (const name of await readdir(d.downloads)) {
    if (name.endsWith(".partial")) await rm(join(d.downloads, name), { force: true });
  }
  job = { phase: "downloading", receivedBytes: 0, totalBytes: file.size };
  let res: Response;
  try {
    res = await d.fetch(d.downloadUrl(d.release, file.name));
  } catch (e) {
    throw new Error(`Could not download ActivityWatch: ${(e as Error).message}`);
  }
  if (!res.ok || !res.body) throw new Error(`Could not download ActivityWatch: HTTP ${res.status}`);
  const partial = `${target}.${process.pid}.partial`;
  const hash = createHash("sha256");
  let received = 0;
  try {
    const handle = await open(partial, "w", 0o600);
    try {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        // More than the pinned file holds is not the pinned file: stop reading it.
        if (received > file.size) {
          await reader.cancel().catch(() => {});
          break;
        }
        hash.update(value);
        await handle.write(value);
        job = { phase: "downloading", receivedBytes: received, totalBytes: file.size };
      }
    } finally {
      await handle.close();
    }
    if (received !== file.size || hash.digest("hex") !== file.sha256) {
      throw new Error("The download is not the ActivityWatch release this plugin was checked against, so it was not opened.");
    }
    await rename(partial, target);
  } catch (e) {
    await rm(partial, { force: true });
    throw e;
  }
  return target;
}

/** macOS: the app in the disk image, copied to an Applications folder. Answers where it is. */
async function installFromDmg(d: InstallDeps, dmg: string): Promise<string> {
  const mount = await mkdtemp(join(tmpdir(), "activitywatch-dmg-"));
  try {
    must(await d.run(HDIUTIL, ["attach", dmg, "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mount]), "open ActivityWatch's disk image");
    try {
      const apps = (await readdir(mount)).filter((n) => n.endsWith(".app") && !n.startsWith("."));
      const name = apps.find((n) => /activitywatch/i.test(n)) ?? apps[0];
      if (!name) throw new Error("ActivityWatch's disk image holds no app.");
      const folder = await writableFolder(d.appFolders);
      const dest = join(folder, name);
      // Copied aside and moved in, so a half-copied app is never the app.
      const partial = join(folder, `.${name}.installing`);
      try {
        await rm(partial, { recursive: true, force: true });
        must(await d.run(DITTO, [join(mount, name), partial]), `copy ActivityWatch to ${folder}`);
        await rename(partial, dest);
      } catch (e) {
        await rm(partial, { recursive: true, force: true });
        throw e;
      }
      return dest;
    } finally {
      await d.run(HDIUTIL, ["detach", mount, "-force"]).catch(() => {});
    }
  } finally {
    // Only ever an empty folder: a volume that would not detach is left alone.
    await rmdir(mount).catch(() => {});
  }
}

async function work(d: InstallDeps, file: PinnedFile, found: string | null): Promise<void> {
  if (d.platform === "darwin") {
    let app = found;
    if (!app) {
      const dmg = await download(d, file);
      job = { phase: "installing" };
      app = await installFromDmg(d, dmg);
      await rm(dmg, { force: true });
    }
    job = { phase: "starting" };
    must(await d.run(OPEN, [app]), "start ActivityWatch");
  } else {
    // Kept after it is opened: the installer runs from this file.
    const installer = await download(d, file);
    job = { phase: "starting" };
    try {
      await d.openFile(installer);
    } catch (e) {
      throw new Error(`Could not open ActivityWatch's installer: ${(e as Error).message}`);
    }
  }
  job = { phase: "started" };
}

/** Thrown where the plugin installs nothing: the route answers 409. */
export class UnsupportedError extends Error {}

/** Start the install, or leave the one under way to it. Resolves once it is under way, not when it ends. */
export async function startInstall(): Promise<void> {
  if (pending) return;
  const d = deps();
  const file = installFile(d);
  if (!file) throw new UnsupportedError("The plugin does not install ActivityWatch on this kind of computer. Get it from its release page.");
  const found = d.platform === "darwin" ? await findApp(d.appFolders) : null;
  // Another request got here while the folders were read.
  if (pending) return;
  job = { phase: found ? "starting" : "downloading" };
  pending = work(d, file, found)
    .catch((e: unknown) => {
      job = { phase: "failed", error: (e as Error).message || String(e) };
    })
    .finally(() => {
      pending = null;
    });
}

/** The install under way, done with: resolves at once when there is none. */
export function installSettled(): Promise<void> {
  return pending ?? Promise.resolve();
}

/** Forget an install that ended; for the tests. */
export function resetInstall(): void {
  if (!pending) job = { phase: "idle" };
}

/** What the plugin can do here, and where an install stands. */
export async function installView(): Promise<InstallView> {
  const d = deps();
  const file = installFile(d);
  const installed = file && d.platform === "darwin" ? await findApp(d.appFolders) : null;
  return {
    supported: file !== null,
    version: d.release.version,
    page: `${REPO_URL}/releases/tag/${d.release.tag}`,
    ...(file ? { file: file.name, sizeBytes: file.size, kind: d.platform === "darwin" ? ("app" as const) : ("installer" as const) } : {}),
    ...(installed ? { installed } : {}),
    ...job,
  };
}
