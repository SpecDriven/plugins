// The Tokenless proxy plugin's browser half: the tab, its sidebar of
// browser sessions and the open session's pane, and a "New browser
// session" command in the palette. React and the app's building blocks are
// the page's own (`@specdriven/client`); the icons and the tab's stylesheet
// ride in this bundle, the stylesheet added to the page while the plugin is
// on.

import type { ComponentProps } from "react";
import { Cable } from "lucide-react";
import { PageSkeleton, type Context, type Plugin, type TabPlugin } from "@specdriven/client";
import proxyCss from "./ui/proxy.css" with { type: "text" };
import { newSession, ProxySidebar, SessionPane, Welcome } from "./ui/ProxyPane";
import { proxy, proxyState, useProxy, useProxyWatch } from "./ui/store";
import { parseProxyRoute, PROXY_PATH, proxyPath, type ProxyRoute } from "./route";

const TITLE = "Tokenless proxy";

/** The first session the tab lists, or none. */
const first = (): string | null => proxyState().sessions[0]?.id ?? null;

const nameOf = (id: string): string | null => proxyState().sessions.find((s) => s.id === id)?.name ?? null;

function Pane({ view, app, navigate }: ComponentProps<TabPlugin<ProxyRoute>["Pane"]>) {
  useProxyWatch();
  const store = useProxy();
  const id = view.id ?? store.sessions[0]?.id ?? null;
  if (!id) {
    if (!store.loaded) return <PageSkeleton cards={1} />;
    const start = async () => {
      const made = await newSession(app.prompt);
      if (made) navigate({ id: made }, { push: true });
    };
    return <Welcome onCreate={() => void start()} error={store.error} />;
  }
  return <SessionPane id={id} confirm={app.confirm} onClosed={() => navigate({ id: null })} />;
}

const tab: TabPlugin<ProxyRoute> = {
  id: "tokenless-proxy",
  title: TITLE,
  icon: Cable,
  order: 90,
  route: {
    match: parseProxyRoute,
    path: proxyPath,
    key: (view) => view.id ?? PROXY_PATH,
    title: (view) => (view.id ? (nameOf(view.id) ?? TITLE) : TITLE),
    home: { id: null },
    // The bare path opens the first session; with none, the tab opens on
    // its welcome, which offers to make one.
    resolve: (view) => (view.id ? view : { id: first() }),
  },
  Sidebar: ({ view, app, navigate }) => (
    <ProxySidebar
      active={view?.id ?? first()}
      prompt={app.prompt}
      confirm={app.confirm}
      onNavigate={(id, opts) => navigate({ id }, opts)}
      onClosed={() => navigate({ id: null })}
    />
  ),
  Pane,
  palette: {
    group: TITLE,
    commands: ({ prompt, navigate }) => [
      {
        id: "tokenless-proxy:new",
        group: "Actions",
        label: "New browser session",
        text: "New browser session (Tokenless proxy)",
        icon: <Cable size={14} aria-hidden="true" />,
        run: () => {
          void newSession(prompt).then((made) => {
            if (made) navigate({ id: made }, { push: true });
          });
        },
      },
    ],
  },
  recent: (view) => (view.id ? nameOf(view.id) : null),
  subscribe: proxy.subscribe,
};

/** The tab's stylesheet on the page, while the plugin is on. */
function addStyles(): () => void {
  const style = document.createElement("style");
  style.dataset.plugin = "tokenless-proxy";
  style.textContent = proxyCss;
  document.head.append(style);
  return () => style.remove();
}

const plugin: Plugin<Context, { demo?: boolean } | undefined> = {
  name: "tokenless-proxy",
  inject: ["tabs"],
  async apply(ctx, config) {
    // The demo runs on a server: a browser there is no use to its visitors.
    if (config?.demo) return;
    if (typeof document !== "undefined") ctx.effect(addStyles);
    ctx.effect(() => ctx.need("tabs").add(tab as TabPlugin));
    ctx.effect(() => () => proxy.reset());
    // The sessions are there before a deep link that names one resolves.
    await proxy.load();
  },
};

export default plugin;
