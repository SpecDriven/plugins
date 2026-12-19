// The Claude agent plugin's browser half: its Settings section (specs/
// agents/agent-plugins.feature.md "The Settings page shows a plugin's
// section", in the specs repo) — where the Claude the app starts sends its
// API calls (the server picked in Settings → AI, or Claude Code's own
// sign-in) and the model it starts on — registered between Workflow and Git.
// A local Claude only, so not in the demo or the hosted app.

import { CORE_SETTINGS_ORDER } from "@specdriven/client";
import type { Context, Plugin, SettingsSectionProps } from "@specdriven/client";
import { ClaudeSettings, claudeModelsOf } from "./ui/ClaudeSettings";

/** Where the section sits: after Workflow (900), before Git (1000). */
export const CLAUDE_SETTINGS_ORDER = CORE_SETTINGS_ORDER.workflow + 50;

function ClaudeSection({ settings }: SettingsSectionProps) {
  return <ClaudeSettings models={claudeModelsOf(settings)} />;
}

const plugin: Plugin<Context> = {
  name: "agent-claude",
  inject: ["settings"],
  apply(ctx) {
    const settings = ctx.need("settings");
    ctx.effect(() =>
      settings.add({
        id: "claude",
        title: "Claude",
        hint: "Where the Claude the app starts sends its API calls — an Anthropic API server from Settings → AI, or Claude Code's own sign-in — and the model it starts on.",
        order: CLAUDE_SETTINGS_ORDER,
        when: ({ demo, hosted }) => !demo && !hosted,
        Component: ClaudeSection,
      }),
    );
  },
};

export default plugin;
