// The plugin inside the app it runs in: the app's browser kernel, with
// Excalidraw mounted on it as the client loader would mount an installed one.

import { client, syncClientPlugins } from "@specdriven/app/src/plugins/client/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import excalidraw from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as unknown as PluginManifest;

/**
 * Mount the plugin's browser half, `load` standing in for the loader's own;
 * the disposer unmounts it. An app that still has Excalidraw built in has it
 * unmounted first.
 */
export async function mountExcalidraw(
  load: (name: string) => Promise<unknown> = () => Promise.reject(new Error("nothing opens a pane here")),
): Promise<() => Promise<void>> {
  await syncClientPlugins([]);
  const scope = client.plugin(excalidraw, { demo: false, manifest, load } as never);
  await scope.ready;
  if (scope.error) throw scope.error;
  return () => scope.dispose();
}
