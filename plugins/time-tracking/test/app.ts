// The plugin inside the app it runs in: the app's API (which provides the
// route table and the data folder the host half asks for) and both kernels,
// with this plugin mounted on them as the loaders mount an installed one —
// the host half with its own settings section, the browser half with the
// config the client loader hands every plugin.

import { resolve } from "node:path";
import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { client } from "@specdriven/app/src/plugins/client/loader";
import { parsePackageManifest } from "@specdriven/app/src/plugins/manifest";
import { version as appVersion } from "@specdriven/app/package.json";
import pkg from "../package.json";
import timeHost from "../src/host";
import timeClient from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = parsePackageManifest(pkg, appVersion);

/** Mount the plugin's host half; the disposer unmounts it and its routes. */
export async function mountPlugin(): Promise<() => Promise<void>> {
  const scope = host.plugin(timeHost, hostConfigFor(manifest, resolve(import.meta.dir, "..")));
  await scope.ready;
  if (scope.error) throw scope.error;
  return () => scope.dispose();
}

/** Mount the plugin's browser half with the client loader's config; the disposer unmounts it. */
export async function mountClient(config: { demo?: boolean } = {}): Promise<() => Promise<void>> {
  const scope = client.plugin(timeClient, { demo: false, ...config });
  await scope.ready;
  if (scope.error) throw scope.error;
  return () => scope.dispose();
}
