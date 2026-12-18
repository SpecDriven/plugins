// Jira's browser half (specs/jira-integration/jira-plugin.feature.md "Jira
// is on while the plugin is on", jira-pane.feature.md): the Jira tab — the
// hours logged on your issues, and a chat field — and the section under
// Settings → Jira with the sites, each reached through its MCP server. The
// model the chat asks is the app's AI service's. The import dialog and its ⋯ menu item are the
// core's; they follow the reader the host half registers. None of it in the
// demo or the hosted app.

import { forwardRef } from "react";
import type { Context, Plugin, TabPlugin } from "@specdriven/client";
import { JiraSettings } from "./ui/JiraSettings";
import { JiraPane, JiraSidebar, type JiraView } from "./ui/pane/JiraPane";
import { paneStore } from "./ui/pane/store";
import { JIRA_CSS } from "./ui/styles";

/** The plugin's id, as its package.json names it. */
const ID = "jira";
const PATH = "/jira";

interface JiraConfig {
  demo?: boolean;
}

/** A ticket with a clock's hands: the tab's icon, drawn here so the bundle carries no icon set. */
const JiraIcon = forwardRef<SVGSVGElement, { size?: number | string; className?: string }>(({ size = 16, ...props }, ref) => (
  <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M7 9h4M7 13h3" />
    <circle cx="16" cy="13" r="3" />
    <path d="M16 11.6V13l1 .7" />
  </svg>
));

export const jiraTab: TabPlugin<JiraView> = {
  id: ID,
  title: "Jira",
  icon: JiraIcon as unknown as TabPlugin["icon"],
  order: 750,
  route: {
    match: (pathname) => (pathname === PATH ? {} : null),
    path: () => PATH,
    key: () => ID,
    title: () => "Jira",
    home: {},
  },
  Sidebar: JiraSidebar,
  Pane: JiraPane,
  subscribe: paneStore.subscribe,
};

/** Whether the plugin's pane routes are refused here — the hosted app, which keeps nothing on a device. */
async function paneRefused(): Promise<boolean> {
  try {
    return (await fetch("/api/jira/pane/thread")).status === 403;
  } catch {
    return false;
  }
}

const plugin: Plugin<Context> = {
  name: ID,
  inject: ["settings", "tabs"],
  apply(ctx, config) {
    const { demo } = (config ?? {}) as JiraConfig;
    ctx.effect(() =>
      ctx.need("settings").add({
        id: ID,
        title: "Jira",
        hint: "Jira through its MCP server, signed in to at the browser: issues read into a new feature from a folder's ⋯ menu, and the Jira tab's logged hours and chat. Kept on this device.",
        // Where the core's own Jira section sat: after qTest, before Confluence.
        order: 750,
        when: ({ demo, hosted }) => !demo && !hosted,
        Component: JiraSettings,
      }),
    );
    // "Not in the demo or the hosted app": the demo is known at once. The
    // hosted app is known by its refusal of the pane's routes, so the tab
    // is there from the start — a link to /jira opens it — and withdrawn
    // when the app refuses.
    if (demo) return;
    ctx.effect(() => () => paneStore.reset());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = JIRA_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    const tabs = ctx.need("tabs");
    ctx.effect(() => {
      let off: (() => void | Promise<void>) | null = tabs.add(jiraTab as unknown as TabPlugin);
      const withdraw = () => {
        const done = off?.();
        off = null;
        return done;
      };
      void paneRefused().then((refused) => {
        if (refused) void withdraw();
      });
      return withdraw;
    });
  },
};

export default plugin;
