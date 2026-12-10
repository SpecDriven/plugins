// Where playwright-core comes from (src/server/runtime.ts): fetched once
// from the registry into the settings home, used only when its checksum is
// the expected one, or taken from a folder the person names. The registry
// here is a local stub and the package a three-line stand-in.

import { afterEach, beforeEach, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { downloadRuntime, loadPlaywright, PLAYWRIGHT_SHA512, PLAYWRIGHT_VERSION, runtimeDir, tarFiles } from "../src/server/runtime";
import { freshHome } from "./fakes";

/** One tar entry: a ustar header and the data, padded to 512 bytes. */
function entry(name: string, data: Buffer, type = "0"): Buffer {
  const header = Buffer.alloc(512);
  header.write(name, 0, 100);
  header.write("0000644\0", 100);
  header.write("0000000\0", 108);
  header.write("0000000\0", 116);
  header.write(`${data.length.toString(8).padStart(11, "0")}\0`, 124);
  header.write("00000000000\0", 136);
  header.write("        ", 148);
  header.write(type, 156);
  header.write("ustar\0", 257);
  header.write("00", 263);
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  return Buffer.concat([header, data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
}

/** A file whose name is too long for the classic header: a pax record first, as npm packs it. */
function longEntry(path: string, data: Buffer): Buffer {
  const record = (length: number) => `${length} path=${path}\n`;
  let length = record(0).length;
  while (record(length).length !== length) length = record(length).length;
  return Buffer.concat([entry("PaxHeader/long", Buffer.from(record(length)), "x"), entry("package/truncated", data)]);
}

const LONG = `lib/${"deep/".repeat(24)}file.js`;

function tarball(files: Array<Buffer> = []): Buffer {
  return gzipSync(
    Buffer.concat([
      entry("package/package.json", Buffer.from(JSON.stringify({ name: "playwright-core", version: "9.9.9", main: "index.js" }))),
      entry(
        "package/index.js",
        Buffer.from("module.exports = { chromium: { launchPersistentContext: async (dir) => 'fake context for ' + dir } };"),
      ),
      longEntry(`package/${LONG}`, Buffer.from("// long")),
      ...files,
      Buffer.alloc(1024),
    ]),
  );
}

const sha512 = (bytes: Buffer) => createHash("sha512").update(bytes).digest("base64");

let home: string;
let served: Buffer;
let requests: string[];
let registry: ReturnType<typeof Bun.serve>;

beforeEach(() => {
  home = freshHome();
  served = tarball();
  requests = [];
  registry = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch(req) {
      const path = new URL(req.url).pathname;
      requests.push(path);
      return path === "/playwright-core/-/playwright-core-9.9.9.tgz" ? new Response(new Uint8Array(served)) : new Response("no", { status: 404 });
    },
  });
  process.env.TOKENLESS_PROXY_REGISTRY = `http://127.0.0.1:${registry.port}/`;
});

afterEach(async () => {
  delete process.env.TOKENLESS_PROXY_REGISTRY;
  delete process.env.TOKENLESS_PROXY_PLAYWRIGHT;
  await registry.stop(true);
});

test("the pinned package is the one the plugin's lockfile names", () => {
  const lock = readFileSync(join(import.meta.dir, "..", "bun.lock"), "utf8");
  expect(lock).toContain(`"playwright-core@${PLAYWRIGHT_VERSION}"`);
  expect(lock).toContain(`"sha512-${PLAYWRIGHT_SHA512}"`);
  expect(runtimeDir()).toBe(join(home, "tokenless-proxy", "runtime", `playwright-core-${PLAYWRIGHT_VERSION}`));
});

test("the first use downloads the package once, into the settings home", async () => {
  const pkg = { version: "9.9.9", sha512: sha512(served) };
  let saidSettingUp = 0;
  const playwright = await loadPlaywright({ pkg, onDownload: () => (saidSettingUp += 1) });
  expect(await playwright.chromium.launchPersistentContext("/profiles/a", {})).toBe("fake context for /profiles/a");
  expect(saidSettingUp).toBe(1);
  expect(requests).toEqual(["/playwright-core/-/playwright-core-9.9.9.tgz"]);
  const dir = join(home, "tokenless-proxy", "runtime", "playwright-core-9.9.9");
  expect(existsSync(join(dir, "package.json"))).toBe(true);
  // A name longer than a tar header holds lands where the archive meant it.
  expect(readFileSync(join(dir, LONG), "utf8")).toBe("// long");
  expect(existsSync(join(dir, "truncated"))).toBe(false);

  // The next open finds it there.
  await loadPlaywright({ pkg, onDownload: () => (saidSettingUp += 1) });
  expect(saidSettingUp).toBe(1);
  expect(requests).toHaveLength(1);
});

test("two sessions opened at once share one download", async () => {
  const pkg = { version: "9.9.9", sha512: sha512(served) };
  await Promise.all([loadPlaywright({ pkg }), loadPlaywright({ pkg })]);
  expect(requests).toHaveLength(1);
});

test("a download that is not the expected file is not used, and nothing of it is kept", async () => {
  const pkg = { version: "9.9.9", sha512: sha512(Buffer.from("the real one")) };
  await expect(loadPlaywright({ pkg })).rejects.toThrow("is not the expected file (its checksum differs), so it was not used.");
  expect(existsSync(join(home, "tokenless-proxy", "runtime", "playwright-core-9.9.9"))).toBe(false);
  expect(existsSync(join(home, "tokenless-proxy", "runtime")) ? readdirSync(join(home, "tokenless-proxy", "runtime")) : []).toEqual([]);
});

test("a registry that cannot be reached says what to do instead", async () => {
  await expect(downloadRuntime({ version: "1.0.0", sha512: "x" })).rejects.toThrow(
    /Could not download playwright-core 1\.0\.0 from http:\/\/127\.0\.0\.1:\d+\/playwright-core\/-\/playwright-core-1\.0\.0\.tgz: the server answered 404\. It is needed once; check the network, or set TOKENLESS_PROXY_PLAYWRIGHT to a playwright-core folder\./,
  );
});

test("an archive that names a file outside its folder is refused whole", async () => {
  served = tarball([entry("package/../../escaped.js", Buffer.from("x"))]);
  await expect(downloadRuntime({ version: "9.9.9", sha512: sha512(served) })).rejects.toThrow("names a file outside its folder");
  expect(existsSync(join(home, "tokenless-proxy", "escaped.js"))).toBe(false);
  expect(existsSync(join(home, "tokenless-proxy", "runtime", "playwright-core-9.9.9"))).toBe(false);
  expect(tarFiles(Buffer.alloc(1024))).toEqual([]);
});

test("a folder the person names is used as it is, with no download", async () => {
  const own = join(home, "my-playwright");
  mkdirSync(own);
  writeFileSync(join(own, "package.json"), JSON.stringify({ name: "playwright-core", main: "index.js" }));
  writeFileSync(join(own, "index.js"), "module.exports = { chromium: { launchPersistentContext: async () => 'mine' } };");
  const viaSetting = await loadPlaywright({ path: own, pkg: { version: "9.9.9", sha512: "unused" } });
  expect(await viaSetting.chromium.launchPersistentContext("", {})).toBe("mine");
  process.env.TOKENLESS_PROXY_PLAYWRIGHT = own;
  expect(await (await loadPlaywright()).chromium.launchPersistentContext("", {})).toBe("mine");
  expect(requests).toEqual([]);

  process.env.TOKENLESS_PROXY_PLAYWRIGHT = join(home, "nowhere");
  await expect(loadPlaywright()).rejects.toThrow(`There is no playwright-core folder at ${join(home, "nowhere")}.`);
  writeFileSync(join(own, "index.js"), "module.exports = {};");
  process.env.TOKENLESS_PROXY_PLAYWRIGHT = join(home, "my-other");
  mkdirSync(join(home, "my-other"));
  writeFileSync(join(home, "my-other", "package.json"), JSON.stringify({ main: "index.js" }));
  writeFileSync(join(home, "my-other", "index.js"), "module.exports = {};");
  await expect(loadPlaywright()).rejects.toThrow("is not a playwright-core folder.");
});
