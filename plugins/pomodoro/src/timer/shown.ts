import { useSyncExternalStore } from "react";

// Whether the Pomodoro's bar is on screen (specs/app/pomodoro.feature.md). Like
// the timer's preferences it lives on this device (localStorage), not in the
// settings file — a habit of the person at the keyboard, not a property of
// the project. Whether the Pomodoro is part of the app at all is the
// plugin's own switch, in Settings → Plugins.
//
// The bar carries a clock, a progress line, the cycle's dots and a button;
// that is a lot of a narrow sidebar to spend on a timer you glance at twice
// an hour. Hidden, the whole thing folds into one small icon that toggles it
// back. It starts shown, so installing the plugin shows what just arrived.
//
// Hiding is not stopping: a running timer keeps running behind the icon (the
// icon carries its clock) and the window title keeps counting down. Stopping
// is the ⋯ menu's "Stop Pomodoro".

const SHOWN_KEY = "sd-pomodoro-shown";
/** Fired on window when the preference changes, so the sidebar follows. */
const EVENT = "sd-pomodoro-pref-change";

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    if (stored === "on") return true;
    if (stored === "off") return false;
  } catch {
    // Storage unavailable (private mode): fall through to the default.
  }
  return fallback;
}

function writeFlag(key: string, on: boolean): void {
  try {
    localStorage.setItem(key, on ? "on" : "off");
  } catch {
    // Storage unavailable (private mode): the choice just won't stick.
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

/** Whether the bar is out, as opposed to folded into its icon. */
export function readPomodoroShown(): boolean {
  return readFlag(SHOWN_KEY, true);
}

export function applyPomodoroShown(on: boolean): void {
  writeFlag(SHOWN_KEY, on);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  // Another window of the app opening or closing the bar.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Whether the bar is out; re-renders when the icon toggles it. */
export function usePomodoroShown(): boolean {
  return useSyncExternalStore(subscribe, readPomodoroShown, readPomodoroShown);
}
