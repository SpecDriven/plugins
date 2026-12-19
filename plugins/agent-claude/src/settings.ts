// The plugin's own settings (specs/agents/claude.feature.md "Choose the
// model Claude starts on", in the specs repo): the model and effort a new
// Claude starts on, and how long a turn waits for the API before the pane
// tries again. Where Claude Code's API calls go is not the plugin's: it is
// the server picked for "Claude Code" in Settings → AI (src/aiServer.ts).
// The sign-in mode and proxy url kept here before 2.0.0 are read once, to
// hand them to Settings → AI, and stay for a release. Kept in the plugin's
// section of settings.json (HostConfig.settings); the top-level keys they
// lived under while Claude was built into the app are adopted once
// (src/host.ts). Pure, so the host and browser halves share it.

/** The top-level settings keys the values lived under before this plugin. */
export const CLAUDE_LEGACY_KEYS = ["claudeAuth", "claudeProxyUrl", "agentFirstResponseSeconds"] as const;

/** Set in the section once the plugin took the old keys over. */
export const ADOPTED_KEY = "adopted";

/** How the app's Claude signed in before 2.0.0: the claude.ai login, or an API proxy. */
export type ClaudeAuthMode = "login" | "proxy";

export const CLAUDE_AUTH_MODES: readonly ClaudeAuthMode[] = ["login", "proxy"];

/** The pane's first-response watchdog: an API that is down gets this many
    seconds rather than Claude Code's minutes of retries. A value kept
    before 2.0.0 still counts; nothing sets one now. */
export const DEFAULT_AGENT_FIRST_RESPONSE_SECONDS = 15;

export interface ClaudeSettingsValues {
  /** The pane's first-response wait, whole seconds; 0 is no limit. */
  firstResponseSeconds: number;
  /** The model a new Claude starts on, or null for Claude Code's own default. */
  defaultModel: string | null;
  /** The effort a new Claude starts at, or null for Claude Code's own
      (specs/agents/claude.feature.md "Pick Claude's model and effort in the pane"). */
  defaultEffort: ClaudeEffort | null;
}

/** How hard Claude thinks, as Claude Code names the levels. */
export type ClaudeEffort = "low" | "medium" | "high" | "xhigh" | "max";

export const CLAUDE_EFFORTS: readonly ClaudeEffort[] = ["low", "medium", "high", "xhigh", "max"];

/** Stored default effort, or null when absent or no level. */
export function normalizeDefaultEffort(value: unknown): ClaudeEffort | null {
  return (CLAUDE_EFFORTS as readonly unknown[]).includes(value) ? (value as ClaudeEffort) : null;
}

export const DEFAULT_SETTINGS: ClaudeSettingsValues = {
  firstResponseSeconds: DEFAULT_AGENT_FIRST_RESPONSE_SECONDS,
  defaultModel: null,
  defaultEffort: null,
};

/** The aliases Claude Code takes for `--model`; any full model id goes too. */
export const CLAUDE_MODEL_ALIASES = ["opus", "sonnet", "haiku", "opusplan"] as const;

/** Letters, digits and the punctuation model ids use — `claude-opus-4-5`,
    `claude-sonnet-4-5[1m]`, `us.anthropic.claude-…:0`, an inference profile's
    arn — with no spaces. */
const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9._:/@\[\]-]{0,199}$/;

/** Stored sign-in choice (before 2.0.0), or null when absent or unusable. */
export function normalizeClaudeAuth(value: unknown): ClaudeAuthMode | null {
  return (CLAUDE_AUTH_MODES as readonly unknown[]).includes(value) ? (value as ClaudeAuthMode) : null;
}

/** Stored proxy base url (before 2.0.0) — an http(s) url, kept as typed (a trailing slash
    is Claude Code's to interpret) — or null when absent or not a url. */
export function normalizeClaudeProxyUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** A wait of `n` >= 0 seconds in whole seconds: rounded down, except that
    a fraction of a second is one — never 0, which is "no limit". */
export function wholeSeconds(n: number): number {
  return n > 0 && n < 1 ? 1 : Math.floor(n);
}

/** Effective first-response wait for a stored value: whole seconds, 0 for
    "no limit"; anything absent or unusable is the default. */
export function normalizeAgentFirstResponseSeconds(value: unknown): number {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n) || n < 0) return DEFAULT_AGENT_FIRST_RESPONSE_SECONDS;
  return wholeSeconds(n);
}

/** Stored default model, trimmed, or null when absent or not a model id. */
export function normalizeDefaultModel(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const model = value.trim();
  return MODEL_ID.test(model) ? model : null;
}

/** The plugin's values off its settings section. */
export function claudeSettingsOf(section: Record<string, unknown>): ClaudeSettingsValues {
  return {
    firstResponseSeconds: normalizeAgentFirstResponseSeconds(section.agentFirstResponseSeconds),
    defaultModel: normalizeDefaultModel(section.defaultModel),
    defaultEffort: normalizeDefaultEffort(section.defaultEffort),
  };
}

/** The proxy the plugin went through before 2.0.0, for handing it to Settings → AI once; null when it signed in otherwise. */
export function oldProxyOf(section: Record<string, unknown>): string | null {
  return normalizeClaudeAuth(section.claudeAuth) === "proxy" ? normalizeClaudeProxyUrl(section.claudeProxyUrl) : null;
}

/**
 * A `PUT /api/claude/settings` body as a patch to the section, or the
 * refusal: `defaultModel` a model id or alias, "" or null (Claude Code's
 * own default); `defaultEffort` a level, or null (Claude Code's own).
 * Where the API calls go is Settings → AI's, not this route's.
 */
export function claudeSettingsPatch(body: unknown): { patch: Record<string, unknown> } | { error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "a settings object is required" };
  const b = body as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if (b.defaultModel !== undefined) {
    if (b.defaultModel !== null && typeof b.defaultModel !== "string") {
      return { error: "defaultModel must be a string or null" };
    }
    const model = (b.defaultModel ?? "").trim();
    if (model && !normalizeDefaultModel(model)) return { error: "Enter a model alias such as sonnet, or a model id, with no spaces" };
    patch.defaultModel = model || null;
  }
  if (b.defaultEffort !== undefined) {
    if (b.defaultEffort !== null && !normalizeDefaultEffort(b.defaultEffort)) {
      return { error: `defaultEffort must be one of ${CLAUDE_EFFORTS.join(", ")}, or null` };
    }
    patch.defaultEffort = b.defaultEffort;
  }
  if (Object.keys(patch).length === 0) return { error: "defaultModel or defaultEffort is required" };
  return { patch };
}
