// The Claude Code this plugin spawns: the `claude` on PATH, else the binary
// it fetched for this platform (src/binary.ts), fetched the first time a
// Claude is started on a machine with neither (specs/agents/claude.feature.md
// "Claude runs without Claude Code installed"). The seam lets a test say
// there is one without having it (setClaudeAvailability).

import { which } from "@specdriven/host";
import { canFetchBinary, fetchBinary, installedBinary } from "./binary";

/** The Claude CLI binary the session shells out to. */
export const CLAUDE_BIN = "claude";

let probe: (() => boolean) | null = null;

/** Swap the lookup for a yes/no (yes runs `claude`); null restores it. Returns the previous one. */
export function setClaudeAvailability(fn: (() => boolean) | null): (() => boolean) | null {
  const previous = probe;
  probe = fn;
  return previous;
}

/** The Claude Code to run, or null when there is none yet. */
export function claudeExecutable(): string | null {
  if (probe) return probe() ? CLAUDE_BIN : null;
  return which(CLAUDE_BIN) ?? installedBinary();
}

/** Whether a Claude can be started: there is a Claude Code, or this platform's can be fetched for it. */
export function claudeAvailable(): boolean {
  if (probe) return probe();
  return claudeExecutable() !== null || canFetchBinary();
}

// Who wants to know that Claude Code was fetched (src/host.ts tells the app,
// which drops the pane's "not set up").
const fetchedListeners = new Set<() => void>();

/** Call `fn` once Claude Code was fetched. Returns the unsubscribe. */
export function onClaudeFetched(fn: () => void): () => void {
  fetchedListeners.add(fn);
  return () => {
    fetchedListeners.delete(fn);
  };
}

/** The Claude Code to run, fetching this platform's first when there is none; throws with why when it cannot. */
export async function ensureClaude(fetch: () => Promise<string> = fetchBinary): Promise<string> {
  const found = claudeExecutable();
  if (found) return found;
  if (probe) throw new Error("Claude Code is not installed");
  const fetched = await fetch();
  for (const fn of [...fetchedListeners]) {
    try {
      fn();
    } catch (e) {
      console.error(`[agent-claude] fetched listener: ${(e as Error).message}`);
    }
  }
  return fetched;
}
