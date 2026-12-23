// The plugin inside the app it runs in: the app's API and both kernels,
// with the Confluence plugin mounted on them as the loaders would mount an
// installed one — the host half with its own settings section, the browser
// half with the config the client loader hands every plugin.

import "@specdriven/app/src/server/api";
import { host, hostConfigFor, syncPlugins } from "@specdriven/app/src/plugins/host/loader";
import { client } from "@specdriven/app/src/plugins/client/loader";
import { retiredManifests } from "@specdriven/app/src/plugins/builtin/manifests";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import confluenceHost from "../src/host";
import confluenceClient from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as PluginManifest;

/** Mount the plugin's host half; the disposer unmounts it, its routes and its reader with it. */
export async function mountConfluence(): Promise<() => Promise<void>> {
  const scope = host.plugin(confluenceHost, hostConfigFor(manifest, ""));
  await scope.ready;
  return () => scope.dispose();
}

/** Mount the plugin's browser half with the client loader's config; the disposer unmounts it. */
export async function mountConfluenceClient(config: { demo?: boolean } = {}): Promise<() => Promise<void>> {
  const scope = client.plugin(confluenceClient, { ...config, manifest });
  await scope.ready;
  return () => scope.dispose();
}

/**
 * The import routes (`/api/import/*`), which the plugin's reader answers
 * through, wherever the app under test keeps them: the `import-specs` plugin
 * beside this one, once the app names it as retired; from SpecDriven 0.1.334
 * until then a built-in, there only while a folder's list has it on; before
 * that the app's own API, which passes over a plugin it does not have. Mount
 * it after the test's settings folder is in place: it writes the settings as
 * it starts. The disposer takes it away again.
 */
export async function mountImportSpecs(): Promise<() => Promise<void>> {
  if (retiredManifests.some((m) => m.id === "import-specs")) {
    // Named in variables: an app from before 0.1.334 has not what the
    // plugin's sources need, and must not have to type check them.
    const beside = "../../import-specs";
    const { default: plugin } = await import(`${beside}/src/host`);
    const { default: pkg } = await import(`${beside}/package.json`);
    const scope = host.plugin(plugin, hostConfigFor({ ...pkg.specdriven, version: pkg.version }, ""));
    await scope.ready;
    return () => scope.dispose();
  }
  await syncPlugins({ plugins: { format: 2, enabled: ["import-specs"] } });
  return () => syncPlugins({ plugins: { format: 2, enabled: [] } });
}
