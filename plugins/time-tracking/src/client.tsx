// The Time tracking plugin's browser half: the tab — its sidebar of days
// and the open day's pane — and the plugin's section in Settings. React and
// the app's building blocks are the page's own (`@specdriven/client`); the
// icons and the tab's stylesheet ride in this bundle, the stylesheet added
// to the page while the plugin is on.

import { Timer } from "lucide-react";
import type { Context, Plugin, TabPlugin } from "@specdriven/client";
import { dayLabel, dayOf } from "./shared";
import timeCss from "./ui/time.css" with { type: "text" };
import { TimePane, TimeSidebar } from "./ui/TimePane";
import { TimeSettings } from "./ui/TimeSettings";
import { time } from "./ui/store";
import { parseTimeRoute, TIME_PATH, timePath, type TimeRoute } from "./route";

const ID = "time-tracking";
const TITLE = "Time tracking";

const today = () => dayOf(new Date());

const tab: TabPlugin<TimeRoute> = {
  id: ID,
  title: TITLE,
  icon: Timer,
  order: 95,
  route: {
    match: parseTimeRoute,
    path: timePath,
    key: (view) => view.day ?? TIME_PATH,
    title: (view) => (view.day ? `${dayLabel(view.day, today())} · ${TITLE}` : TITLE),
    // The bare path is today, whichever day that is when it is opened.
    home: { day: null },
  },
  Sidebar: ({ view, navigate }) => (
    <TimeSidebar active={view ? (view.day ?? today()) : null} onNavigate={(day, opts) => navigate({ day }, opts)} />
  ),
  Pane: ({ view, navigate }) => <TimePane day={view.day ?? today()} onNavigate={(day, opts) => navigate({ day }, opts)} />,
  subscribe: time.subscribe,
};

/** The tab's stylesheet on the page, while the plugin is on. */
function addStyles(): () => void {
  const style = document.createElement("style");
  style.dataset.plugin = ID;
  style.textContent = timeCss;
  document.head.append(style);
  return () => style.remove();
}

const plugin: Plugin<Context, { demo?: boolean } | undefined> = {
  name: ID,
  inject: ["tabs", "settings"],
  apply(ctx, config) {
    // The demo runs on a server: ActivityWatch there says nothing about its visitors.
    if (config?.demo) return;
    if (typeof document !== "undefined") ctx.effect(addStyles);
    ctx.effect(() => ctx.need("tabs").add(tab as TabPlugin));
    ctx.effect(() =>
      ctx.need("settings").add({
        id: ID,
        title: TITLE,
        hint: "A day’s computer activity from ActivityWatch, linked to tasks by a model in LM Studio. Both run on this computer.",
        // Among the integrations: after Jira's place, before Confluence.
        order: 760,
        when: ({ demo, hosted }) => !demo && !hosted,
        Component: TimeSettings,
      }),
    );
    ctx.effect(() => () => time.reset());
  },
};

export default plugin;
