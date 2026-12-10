// The plugin's browser half (src/client.tsx) on the app's client kernel:
// the tab opens its first session, or its welcome while there is none,
// offers a "New browser session" command, and stays out of the demo.

import { afterEach, expect, test } from "bun:test";
import { client, matchPluginRoute, tabs } from "@specdriven/app/src/plugins/client/loader";
import { tabReachable } from "@specdriven/app/src/plugins/client/tabs";
import proxyClient from "../src/client";
import { parseProxyRoute, proxyPath } from "../src/route";
import { curlLine } from "../src/ui/ProxyPane";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("a session's url is its id under the tab's path", () => {
  expect(parseProxyRoute("/tokenless-proxy")).toEqual({ id: null });
  expect(parseProxyRoute("/tokenless-proxy/s-0000aaaa")).toEqual({ id: "s-0000aaaa" });
  expect(parseProxyRoute("/tokenless-proxy/s-0000aaaa/more")).toBeNull();
  expect(parseProxyRoute("/tokenless-proxyx")).toBeNull();
  expect(proxyPath({ id: "s-0000aaaa" })).toBe("/tokenless-proxy/s-0000aaaa");
  expect(proxyPath({ id: null })).toBe("/tokenless-proxy");
});

test("the command line names the session's port and its first plain host", () => {
  expect(curlLine({ port: 8889, hosts: ["*.example.com", "portal.example.com"] })).toBe(
    "curl http://localhost:8889/https://portal.example.com/",
  );
  expect(curlLine({ port: 8888, hosts: ["*.example.com"] })).toBe("curl http://localhost:8888/https://example.com/");
  expect(curlLine({ port: 8888, hosts: [] })).toBe("curl http://localhost:8888/https://portal.example.com/");
});

test("the tab opens its first session, its welcome while there is none", async () => {
  let listed: unknown[] = [];
  globalThis.fetch = (async () => Response.json({ sessions: listed })) as unknown as typeof fetch;
  const scope = client.plugin(proxyClient, { demo: false });
  await scope.ready;
  try {
    const tab = tabs.get("tokenless-proxy")!;
    expect(tab).toBeDefined();
    expect(tab.title).toBe("Tokenless proxy");
    expect(tabReachable(tab)).toBe(true);
    const bare = matchPluginRoute("/tokenless-proxy")!;
    expect(bare.view).toEqual({ id: null });
    expect(tab.route.resolve!(bare.view)).toEqual({ id: null });
    expect(tab.route.title({ id: null })).toBe("Tokenless proxy");

    listed = [{ id: "s-0000aaaa", name: "Portal", port: 8888, hosts: ["portal.example.com"], state: "closed" }];
    const { proxy } = await import("../src/ui/store");
    await proxy.load();
    expect(tab.route.resolve!(bare.view)).toEqual({ id: "s-0000aaaa" });
    expect(tab.route.title({ id: "s-0000aaaa" })).toBe("Portal");
    expect(tab.recent!({ id: "s-0000aaaa" })).toBe("Portal");
    const commands = tab.palette!.commands!({
      prompt: async () => null,
      promptWithChoice: async () => null,
      confirm: async () => false,
      navigate: () => {},
    });
    expect(commands.map((c) => c.label)).toEqual(["New browser session"]);
  } finally {
    await scope.dispose();
  }
  expect(tabs.get("tokenless-proxy")).toBeUndefined();
});

test("the demo has no Tokenless proxy tab", async () => {
  globalThis.fetch = (async () => Response.json({ sessions: [] })) as unknown as typeof fetch;
  const scope = client.plugin(proxyClient, { demo: true });
  await scope.ready;
  try {
    expect(tabs.get("tokenless-proxy")).toBeUndefined();
  } finally {
    await scope.dispose();
  }
});
