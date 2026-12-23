// The plugin inside the app it runs in: the app's API and its host kernel,
// with the Import specs plugin mounted on it as the loader would mount an
// installed one — with its own section of the settings. The browser half is
// mounted by client.test.tsx, on a context of its own.

import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import importSpecsHost from "../src/host";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;

/**
 * Mount the plugin's host half; the disposer unmounts it, its routes with
 * it. Mount it after the test's settings folder is in place: it reads and
 * writes the settings as it starts.
 */
export async function mountImportSpecs(): Promise<() => Promise<void>> {
  const scope = host.plugin(importSpecsHost, hostConfigFor(manifest, ""));
  await scope.ready;
  return () => scope.dispose();
}
