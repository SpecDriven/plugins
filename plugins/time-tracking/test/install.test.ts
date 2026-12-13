// ActivityWatch installed from the plugin (src/server/install.ts): the
// pinned release, the download checked against it, the app copied to
// Applications and started on macOS, the installer opened on Windows — with
// stand-ins for the download and the commands (test/fakes.ts), and once,
// on a Mac, with the real hdiutil and ditto on a disk image made here.

import { afterEach, describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  INSTALL_FILES,
  RELEASE,
  REPO_URL,
  UnsupportedError,
  installFile,
  installSettled,
  installView,
  resetInstall,
  setInstallDeps,
  startInstall,
} from "../src/server/install";
import { INSTALLER, blockInstall, fakeInstall, pinned, sha256 } from "./fakes";

const DMG = "activitywatch-v9.9.9-macos-arm64.dmg";
const EXE = "activitywatch-v9.9.9-windows-x86_64-setup.exe";
const MAC = () => pinned("darwin-arm64", DMG);

async function run(): Promise<void> {
  await startInstall();
  await installSettled();
}

afterEach(async () => {
  await installSettled();
  resetInstall();
  blockInstall();
});

describe("the pinned release", () => {
  test("names the classic installer of one release per platform, each with its size and SHA-256", () => {
    expect(RELEASE.tag).toBe(`v${RELEASE.version}`);
    expect(Object.keys(RELEASE.files).sort()).toEqual(Object.keys(INSTALL_FILES).sort());
    for (const [platform, file] of Object.entries(RELEASE.files)) {
      expect(file.name).toBe(INSTALL_FILES[platform]!(RELEASE.version));
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(file.size).toBeGreaterThan(10_000_000);
    }
  });

  test("is downloaded from that release's page on GitHub", async () => {
    setInstallDeps({ platform: "darwin", arch: "arm64", appFolders: [] });
    const view = await installView();
    expect(view.page).toBe(`${REPO_URL}/releases/tag/${RELEASE.tag}`);
    expect([view.supported, view.kind, view.file, view.sizeBytes]).toEqual([
      true,
      "app",
      RELEASE.files["darwin-arm64"]!.name,
      RELEASE.files["darwin-arm64"]!.size,
    ]);
  });

  test("is there for a Mac of either kind and for Windows on x64, and nowhere else", () => {
    const has = (platform: string, arch: string) => installFile({ platform, arch, release: RELEASE }) !== null;
    expect([has("darwin", "arm64"), has("darwin", "x64"), has("win32", "x64")]).toEqual([true, true, true]);
    expect([has("linux", "x64"), has("linux", "arm64"), has("win32", "arm64")]).toEqual([false, false, false]);
  });
});

describe("on macOS", () => {
  test("the disk image is downloaded, checked, its app copied to Applications and started", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC() });
    expect((await installView()).phase).toBe("idle");
    await run();
    const view = await installView();
    const app = join(fake.appFolders[0]!, "ActivityWatch.app");
    expect([view.phase, view.error, view.installed]).toEqual(["started", undefined, app]);
    expect(fake.fetched).toEqual([`https://downloads.test/v9.9.9/${DMG}`]);
    expect(readFileSync(join(app, "Contents", "Info.plist"), "utf8")).toBe("<plist/>");
    // Mounted out of sight and read-only, copied aside, detached, then opened.
    const [attach, ditto, detach, open] = fake.commands;
    expect(attach!.slice(0, 2)).toEqual(["hdiutil", "attach"]);
    expect(attach).toEqual(expect.arrayContaining(["-nobrowse", "-readonly", "-noautoopen", "-mountpoint"]));
    expect(ditto![0]).toBe("ditto");
    expect(detach!.slice(0, 2)).toEqual(["hdiutil", "detach"]);
    expect(open).toEqual(["open", app]);
    expect(fake.commands).toHaveLength(4);
    // Nothing is left behind: no disk image, no mount folder, no half-copied app.
    expect(readdirSync(fake.downloads)).toEqual([]);
    expect(existsSync(attach![attach!.indexOf("-mountpoint") + 1]!)).toBe(false);
    expect(readdirSync(fake.appFolders[0]!)).toEqual(["ActivityWatch.app"]);
  });

  test("an ActivityWatch already in Applications is started, and nothing is downloaded", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC() });
    const app = join(fake.appFolders[0]!, "ActivityWatch.app");
    mkdirSync(app);
    expect((await installView()).installed).toBe(app);
    await run();
    expect(fake.fetched).toEqual([]);
    expect(fake.commands).toEqual([["open", app]]);
    expect((await installView()).phase).toBe("started");
  });

  test("the progress of a download is there to ask for, and a second request joins the first", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC(), hold: true });
    await startInstall();
    // The first piece is in; the rest waits on the test.
    for (let i = 0; i < 50 && !(await installView()).receivedBytes; i++) await new Promise((done) => setTimeout(done, 5));
    const during = await installView();
    expect([during.phase, during.receivedBytes, during.totalBytes]).toEqual(["downloading", 1000, INSTALLER.byteLength]);
    await startInstall();
    fake.release();
    await installSettled();
    expect(fake.fetched).toHaveLength(1);
    expect((await installView()).phase).toBe("started");
  });

  test("a download that is not the pinned file is never opened", async () => {
    const other = Buffer.from(INSTALLER);
    other[10] = other[10]! ^ 1;
    for (const served of [other, INSTALLER.subarray(0, 60_000), Buffer.concat([INSTALLER, Buffer.from("more")])]) {
      const fake = fakeInstall({ platform: "darwin", release: MAC(), served });
      await run();
      const view = await installView();
      expect([view.phase, view.error]).toEqual([
        "failed",
        "The download is not the ActivityWatch release this plugin was checked against, so it was not opened.",
      ]);
      expect(fake.commands).toEqual([]);
      expect(readdirSync(fake.downloads)).toEqual([]);
      expect(readdirSync(fake.appFolders[0]!)).toEqual([]);
      resetInstall();
    }
  });

  test("a download that GitHub refuses says so", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC(), status: 404 });
    await run();
    expect((await installView()).error).toBe("Could not download ActivityWatch: HTTP 404");
    expect(fake.commands).toEqual([]);
  });

  test("a copy that fails leaves no half an app, and says what the command said", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC(), failing: { ditto: "No space left on device" } });
    await run();
    const view = await installView();
    expect(view.phase).toBe("failed");
    expect(view.error).toBe(`Could not copy ActivityWatch to ${fake.appFolders[0]}: ditto: No space left on device`);
    expect(readdirSync(fake.appFolders[0]!)).toEqual([]);
    // The image is detached all the same, and nothing is started.
    expect(fake.commands.map((c) => c.slice(0, 2).join(" "))).toEqual(["hdiutil attach", expect.stringMatching(/^ditto /), "hdiutil detach"]);
    // The checked download is kept: the next try does not fetch it again.
    expect(readdirSync(fake.downloads)).toEqual([DMG]);
  });

  test("where the computer's Applications cannot be written, the person's own is used", async () => {
    const own = join(mkdtempSync(join(tmpdir(), "specdriven-time-own-")), "Applications");
    const fake = fakeInstall({ platform: "darwin", release: MAC(), appFolders: ["/nonexistent-specdriven/Applications", own] });
    await run();
    expect((await installView()).installed).toBe(join(own, "ActivityWatch.app"));
    expect(fake.commands.at(-1)).toEqual(["open", join(own, "ActivityWatch.app")]);
  });

  test("the app is found by what the image holds, whatever it is called", async () => {
    const fake = fakeInstall({ platform: "darwin", release: MAC(), appName: "ActivityWatch Classic.app" });
    await run();
    expect(fake.commands.at(-1)).toEqual(["open", join(fake.appFolders[0]!, "ActivityWatch Classic.app")]);
  });

  test.skipIf(process.platform !== "darwin")("with the real hdiutil and ditto, on a disk image made here", async () => {
    const scratch = mkdtempSync(join(tmpdir(), "specdriven-time-dmg-"));
    try {
      const source = join(scratch, "source");
      mkdirSync(join(source, "ActivityWatch.app", "Contents", "MacOS"), { recursive: true });
      writeFileSync(join(source, "ActivityWatch.app", "Contents", "Info.plist"), "<plist/>");
      writeFileSync(join(source, "ActivityWatch.app", "Contents", "MacOS", "aw-qt"), "#!/bin/sh\n", { mode: 0o755 });
      const dmg = join(scratch, "image.dmg");
      execFileSync("/usr/bin/hdiutil", ["create", "-srcfolder", source, "-volname", "ActivityWatch", "-format", "UDZO", "-quiet", dmg]);
      const bytes = readFileSync(dmg);
      const fake = fakeInstall({ platform: "darwin", release: pinned("darwin-arm64", DMG, bytes), served: bytes });
      // The real commands, but for `open`: nothing is started.
      const opened: string[][] = [];
      setInstallDeps({
        platform: "darwin",
        arch: "arm64",
        release: pinned("darwin-arm64", DMG, bytes),
        appFolders: fake.appFolders,
        downloads: fake.downloads,
        downloadUrl: () => "https://downloads.test/image.dmg",
        fetch: (async () => new Response(new Uint8Array(bytes))) as unknown as typeof fetch,
        run: async (cmd, args) => {
          if (cmd === "/usr/bin/open") {
            opened.push(args);
            return { exitCode: 0, stdout: "", stderr: "" };
          }
          try {
            return { exitCode: 0, stdout: execFileSync(cmd, args, { encoding: "utf8", stdio: "pipe" }), stderr: "" };
          } catch (e) {
            return { exitCode: 1, stdout: "", stderr: String((e as { stderr?: unknown }).stderr ?? e) };
          }
        },
      });
      await run();
      const view = await installView();
      const app = join(fake.appFolders[0]!, "ActivityWatch.app");
      expect([view.phase, view.error]).toEqual(["started", undefined]);
      expect(opened).toEqual([[app]]);
      expect(readFileSync(join(app, "Contents", "Info.plist"), "utf8")).toBe("<plist/>");
      expect(readFileSync(join(app, "Contents", "MacOS", "aw-qt"), "utf8")).toBe("#!/bin/sh\n");
      // The image is no longer mounted anywhere.
      expect(execFileSync("/usr/bin/hdiutil", ["info"], { encoding: "utf8" })).not.toContain("activitywatch-dmg-");
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
    // Making and mounting a disk image takes macOS a while.
  }, 120_000);
});

describe("on Windows", () => {
  test("ActivityWatch's own installer is downloaded, checked and opened, and kept while it runs", async () => {
    const fake = fakeInstall({ platform: "win32", arch: "x64", release: pinned("win32-x64", EXE) });
    const before = await installView();
    expect([before.supported, before.kind, before.installed]).toEqual([true, "installer", undefined]);
    await run();
    const installer = join(fake.downloads, EXE);
    expect(fake.opened).toEqual([installer]);
    expect(fake.commands).toEqual([]);
    expect(sha256(readFileSync(installer))).toBe(sha256(INSTALLER));
    expect((await installView()).phase).toBe("started");
    // Asked again, the checked copy is opened again rather than fetched again.
    await run();
    expect(fake.fetched).toHaveLength(1);
    expect(fake.opened).toEqual([installer, installer]);
  });
});

describe("elsewhere", () => {
  test("nothing is installed: the release's page is where to get it", async () => {
    const fake = fakeInstall({ platform: "linux", arch: "x64", release: MAC() });
    const view = await installView();
    expect([view.supported, view.file, view.kind, view.phase]).toEqual([false, undefined, undefined, "idle"]);
    expect(view.page).toBe(`${REPO_URL}/releases/tag/v9.9.9`);
    expect(startInstall()).rejects.toBeInstanceOf(UnsupportedError);
    expect(fake.fetched).toEqual([]);
  });
});
