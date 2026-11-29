// The plugin inside the app it runs in: the app's API (which provides the
// data access the host half asks for) and both kernels, with the qTest
// plugin mounted on them as the loaders would mount an installed one — the
// host half with its own settings section, the browser half with the
// config the client loader hands every plugin.

import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { client } from "@specdriven/app/src/plugins/client/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import qtestHost from "../src/host";
import qtestClient from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;

/** Mount the plugin's host half; the disposer unmounts it, its routes with it. */
export async function mountQtest(): Promise<() => Promise<void>> {
  const scope = host.plugin(qtestHost, hostConfigFor(manifest, ""));
  await scope.ready;
  return () => scope.dispose();
}

/** Mount the plugin's browser half with the client loader's config; the disposer unmounts it. */
export async function mountQtestClient(
  config: { demo?: boolean; settings?: Record<string, unknown> } = {},
): Promise<() => Promise<void>> {
  const scope = client.plugin(qtestClient, { ...config, manifest });
  await scope.ready;
  return () => scope.dispose();
}
