// The plugin inside the app it runs in: the app's browser kernel, with the
// Pomodoro mounted on it as the client loader would mount an installed one.

import { client } from "@specdriven/app/src/plugins/client/loader";
import type { PluginManifest } from "@specdriven/app/src/plugins/manifest";
import pkg from "../package.json";
import pomodoroClient from "../src/client";

/** The manifest the loader reads from package.json. */
export const manifest = { ...pkg.specdriven, version: pkg.version } as unknown as PluginManifest;

/** Mount the plugin's browser half with the client loader's config; the disposer unmounts it. */
export async function mountPomodoroClient(
  config: { demo?: boolean; settings?: Record<string, unknown> } = {},
): Promise<() => Promise<void>> {
  const scope = client.plugin(pomodoroClient, { demo: false, ...config, manifest });
  await scope.ready;
  return () => scope.dispose();
}
