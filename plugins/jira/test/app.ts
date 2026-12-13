// The plugin inside the app it runs in: the app's API and both kernels,
// with the Jira plugin mounted on them as the loaders would mount an
// installed one — the host half with its own settings section, the browser
// half with the config the client loader hands every plugin.

import "@specdriven/app/src/server/api";
import { host, hostConfigFor } from "@specdriven/app/src/plugins/host/loader";
import { client } from "@specdriven/app/src/plugins/client/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import jiraHost from "../src/host";
import jiraClient from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;

/** Mount the plugin's host half; the disposer unmounts it, its routes and its reader with it. */
export async function mountJira(): Promise<() => Promise<void>> {
  const scope = host.plugin(jiraHost, hostConfigFor(manifest, ""));
  await scope.ready;
  return () => scope.dispose();
}

/** Mount the plugin's browser half with the client loader's config; the disposer unmounts it. */
export async function mountJiraClient(config: { demo?: boolean } = {}): Promise<() => Promise<void>> {
  const scope = client.plugin(jiraClient, { ...config, manifest });
  await scope.ready;
  return () => scope.dispose();
}
