// The plugin inside the app it runs in: the app's API (which provides the
// route table the host half asks for) and its kernel, with this plugin
// mounted on it as the loader mounts an installed one — the same
// HostConfig, from this package's manifest.

import { resolve } from "node:path";
import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { parsePackageManifest } from "@specdriven/app/src/plugins/manifest";
import { version as appVersion } from "@specdriven/app/package.json";
import pkg from "../package.json";
import plugin from "../src/host";

/** Mount the plugin's host half; the disposer unmounts it, its routes, browsers and ports with it. */
export async function mountPlugin(): Promise<() => Promise<void>> {
  const manifest = parsePackageManifest(pkg, appVersion);
  const scope = host.plugin(plugin, hostConfigFor(manifest, resolve(import.meta.dir, "..")));
  await scope.ready;
  if (scope.error) throw scope.error;
  return () => scope.dispose();
}
