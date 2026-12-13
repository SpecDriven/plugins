// Pins the ActivityWatch release the plugin may install (src/server/
// install.ts): for a release of github.com/ActivityWatch/activitywatch, the
// name, size and SHA-256 of each platform's installer as GitHub publishes
// them, written to src/server/activitywatch-release.json. The plugin
// downloads exactly these files and refuses one whose checksum differs, so
// a newer ActivityWatch is installed only after this is run and released.
//
//   bun scripts/pin-activitywatch.ts            the latest release
//   bun scripts/pin-activitywatch.ts v0.14.3    that one

import { join } from "node:path";
import { INSTALL_FILES } from "../src/server/install";

const REPO = "ActivityWatch/activitywatch";
const tag = process.argv[2];
const url = `https://api.github.com/repos/${REPO}/releases/${tag ? `tags/${tag}` : "latest"}`;

const res = await fetch(url, { headers: { Accept: "application/vnd.github+json", "User-Agent": "pin-activitywatch" } });
if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
const release = (await res.json()) as {
  tag_name: string;
  prerelease: boolean;
  assets: { name: string; size: number; digest?: string | null }[];
};
if (release.prerelease) throw new Error(`${release.tag_name} is a pre-release; name a stable one`);
const version = release.tag_name.replace(/^v/, "");

const files: Record<string, { name: string; size: number; sha256: string }> = {};
for (const [platform, nameOf] of Object.entries(INSTALL_FILES)) {
  const name = nameOf(version);
  const asset = release.assets.find((a) => a.name === name);
  if (!asset) throw new Error(`${release.tag_name} has no ${name}`);
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset.digest ?? "")?.[1];
  if (!sha256) throw new Error(`GitHub names no SHA-256 for ${name}`);
  files[platform] = { name, size: asset.size, sha256 };
  console.log(`${platform}: ${name} (${Math.round(asset.size / 1e6)} MB) ${sha256.slice(0, 16)}…`);
}

await Bun.write(
  join(import.meta.dir, "..", "src", "server", "activitywatch-release.json"),
  JSON.stringify({ version, tag: release.tag_name, files }, null, 2) + "\n",
);
