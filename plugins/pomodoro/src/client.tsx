// The Pomodoro (specs/app/pomodoro.feature.md) as a plugin: a timer for the
// person at this keyboard, built into SpecDriven until it moved here. It has
// no tab and no server half; it puts its parts in the shell's own places:
//
// - a timer icon in the sidebar's header, which opens the bar beneath it, and
//   the clock chip at the foot of the collapsed rail (shellWidgets);
// - `p` to start a pomodoro, and "Stop Pomodoro" and "Pomodoro settings…" in
//   the command palette (commands);
// - the running interval's clock in front of the window title (titlePrefixes);
// - Settings → Pomodoro, the interval lengths, the sound and the tick (settings).
//
// The timer lives in memory: switching the plugin off, or updating it, stops it.

import { Timer } from "lucide-react";
import { toast, type Context, type Plugin } from "@specdriven/client";
import { pomodoro, pomodoroState, subscribe, titlePrefix } from "./timer/store";
import { PomodoroBar, PomodoroToggle } from "./ui/PomodoroBar";
import { PomodoroSettingsSection } from "./ui/PomodoroSettings";
import { POMODORO_CSS } from "./ui/styles";

/** The plugin's id, as its manifest names it, and its Settings section's. */
const ID = "pomodoro";

const plugin: Plugin<Context> = {
  name: ID,
  inject: ["shellWidgets", "commands", "titlePrefixes", "settings"],
  apply(ctx) {
    // The stored preferences, read once; there is no timer to pick up. A
    // timer running when the plugin goes stops with it.
    pomodoro.load();
    ctx.effect(() => () => pomodoro.stop());
    if (typeof document !== "undefined") {
      ctx.effect(() => {
        const style = document.createElement("style");
        style.dataset.plugin = ID;
        style.textContent = POMODORO_CSS;
        document.head.appendChild(style);
        return () => style.remove();
      });
    }
    ctx.effect(() =>
      ctx.need("shellWidgets").add({
        id: ID,
        order: 100,
        SidebarHeader: () => <PomodoroToggle />,
        SidebarPanel: ({ app }) => <PomodoroBar onOpenSettings={() => app.openSettings(ID)} />,
        Rail: ({ app }) => (
          <PomodoroBar compact onExpand={() => app.expandSidebar()} onOpenSettings={() => app.openSettings(ID)} />
        ),
      }),
    );
    const commands = ctx.need("commands");
    // One click or key, no dialog and no name — which also unlocks the sound.
    ctx.effect(() =>
      commands.add({
        id: "pomodoro",
        keys: "p",
        label: "Start a pomodoro",
        group: "Create",
        icon: <Timer size={14} />,
        order: 100,
        when: () => pomodoroState().timer === null,
        run: () => {
          pomodoro.start();
          toast.success("Pomodoro started");
        },
      }),
    );
    ctx.effect(() =>
      commands.add({
        id: "pomodoro-stop",
        keys: [],
        label: "Stop Pomodoro",
        icon: <Timer size={14} />,
        order: 110,
        when: () => pomodoroState().timer !== null,
        run: () => pomodoro.stop(),
      }),
    );
    ctx.effect(() =>
      commands.add({
        id: "pomodoro-settings",
        keys: [],
        label: "Pomodoro settings…",
        icon: <Timer size={14} />,
        order: 120,
        run: (app) => app.openSettings(ID),
      }),
    );
    // "24:59 · Focus" first in the title while an interval runs.
    ctx.effect(() =>
      ctx.need("titlePrefixes").add({
        id: ID,
        order: 100,
        read: () => {
          const { timer, now } = pomodoroState();
          return titlePrefix(timer, now);
        },
        subscribe,
      }),
    );
    ctx.effect(() =>
      ctx.need("settings").add({
        id: ID,
        title: "Pomodoro",
        hint: (
          <>
            Times your own work in pomodoros: the timer icon in the sidebar header opens the bar, and <kbd>p</kbd>{" "}
            starts one. Remembered on this device.
          </>
        ),
        // Right after General, before Sync.
        order: 150,
        Component: PomodoroSettingsSection,
      }),
    );
  },
};

export default plugin;
