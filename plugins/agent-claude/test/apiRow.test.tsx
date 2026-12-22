// Settings → Claude's "API" row: a menu of the Anthropic API servers kept in
// Settings → AI and nothing else — with none picked it asks for one, and
// Claude Code's own sign-in is not an entry of it.

import { afterEach, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { aiStore, type AiConnectionInfo } from "@specdriven/client";
import { CLAUDE_API_USE_ID, ClaudeApi, type ClaudeAuthInfo } from "../src/ui/ClaudeSettings";

afterEach(() => aiStore.set(null));

const connection = (id: string, label: string, anthropic: boolean, available = true) =>
  ({ id, label, kind: "endpoint", capabilities: { anthropic }, available }) as unknown as AiConnectionInfo;

/** The row, over a description where `picked` is kept for Claude Code. */
function row(picked: string | null, info: Partial<ClaudeAuthInfo> = {}): string {
  aiStore.set({
    connections: [connection("gw", "Gateway", true), connection("old", "Old gateway", true, false), connection("lm", "LM Studio", false)],
    endpoints: [],
    default: null,
    uses: [
      {
        id: CLAUDE_API_USE_ID,
        label: "Claude Code",
        needs: ["anthropic"],
        override: picked ? { connection: picked } : null,
        resolved: null,
        unpicked: "Claude Code's own sign-in",
      },
    ],
  });
  const own = { url: "http://localhost:6655/anthropic/", urlSource: "~/.claude/settings.json", login: null };
  return renderToStaticMarkup(<ClaudeApi info={{ server: null, problem: null, own, ...info } as ClaudeAuthInfo} onPicked={() => {}} />);
}

const SERVERS = /<option value="gw"[^>]*>Gateway<\/option><option value="old"[^>]*>Old gateway — not available<\/option>/;

test("with no server picked the row asks for one, and offers the Anthropic servers only", () => {
  const html = row(null);
  expect(html).toContain('<span class="settings-row-hint">Choose the API provider</span>');
  expect(html).not.toContain("own sign-in");
  expect(html).not.toContain("localhost:6655");
  // What the closed menu reads; it is no entry to choose.
  expect(html).toMatch(/<option value="" disabled="" hidden=""[^>]*>Not set<\/option>/);
  expect(html).toMatch(SERVERS);
  expect(html).not.toContain("LM Studio");
});

test("with a server picked the row says where the calls go, and the menu holds the servers alone", () => {
  const html = row("gw", { server: { label: "Gateway", url: "https://gw.test" } });
  expect(html).toContain("Claude Code sends its API calls to Gateway (https://gw.test)");
  expect(html).toContain('<option value="gw" selected="">Gateway</option>');
  expect(html).not.toContain('<option value=""');
  expect(html).not.toContain("own sign-in");
});

test("a pick that cannot be used says why, and one no longer kept stays on show", () => {
  const html = row("gone", { problem: "gone is not installed" });
  expect(html).toContain('<span class="settings-row-hint ai-use-problem">gone is not installed</span>');
  expect(html).toContain('<option value="gone" selected="">gone — not installed</option>');
});
