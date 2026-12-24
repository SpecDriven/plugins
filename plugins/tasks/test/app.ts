// The plugin inside the app it runs in: the app's API and its host kernel,
// with the Tasks plugin mounted on it as the loader would mount an installed
// one — with its own section of the settings.

import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import tasksHost from "../src/host";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;

/** Mount the plugin's host half; the disposer unmounts it, its routes with it. */
export async function mountTasks(): Promise<() => Promise<void>> {
  const scope = host.plugin(tasksHost, hostConfigFor(manifest, ""));
  await scope.ready;
  return () => scope.dispose();
}
