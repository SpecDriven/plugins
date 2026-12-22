import { useEffect, useState } from "react";
import { aiStore, useAi, type AiConnectionInfo, type AiPick, type AiUseInfo } from "@specdriven/client";
import type { AccountModel } from "../accountModels";
import { inList, narrowModels } from "../modelMenu";
import { CLAUDE_EFFORTS, CLAUDE_MODEL_ALIASES, type ClaudeEffort } from "../settings";

// Settings → Claude (specs/agents/claude.feature.md "Claude Code's API is set
// in Settings → AI", "Choose the model Claude starts on"): what every Claude
// the app starts signs in with — the Anthropic API server picked for
// "Claude Code" in Settings → AI, or Claude Code's own sign-in — and the
// model and effort it starts on. The server is picked with the same field
// Settings → AI shows, kept by the app's AI service, never by this plugin;
// no key ever reaches the page. The defaults go through the plugin's own
// route (PUT /api/claude/settings), into its section of the settings file.

/** Claude Code's use in Settings → AI (src/aiServer.ts CLAUDE_API_USE). */
export const CLAUDE_API_USE_ID = "agent-claude.api";

export interface ClaudeCodeVersionInfo {
  version: string | null;
  sdkVersion: string;
  status: "match" | "older" | "newer" | "missing" | "unknown";
  source: "path" | "fetched" | null;
}

/** What Settings → Claude says of the local Claude Code's version; null when there is nothing to say. */
export function claudeCodeVersionAdvice(v: ClaudeCodeVersionInfo | undefined): string | null {
  if (!v || v.status !== "older" || !v.version) return null;
  return `Claude Code ${v.version} is older than ${v.sdkVersion}, the release this plugin is built for, so some features may not work. Update it: run claude update in a terminal, then reopen this page.`;
}

/** `GET /api/claude/auth`. */
export interface ClaudeAuthInfo {
  /** The server Settings → AI picked for Claude Code; null for its own sign-in. */
  server: { label: string; url: string } | null;
  /** Why the pick cannot be used, when it cannot. */
  problem: string | null;
  /** Claude Code's own sign-in, with no server picked: where its own settings send it, and who it is signed in as. */
  own: {
    url: string | null;
    urlSource: string | null;
    login: { loggedIn: boolean; method: string; email: string | null } | null;
  } | null;
  cliAvailable: boolean;
  /** No Claude Code yet, but the first Claude started fetches this platform's. */
  canFetchClaude: boolean;
  /** The local Claude Code's version against the release the bundled Agent SDK is built for. */
  claudeCode?: ClaudeCodeVersionInfo;
  /** The model a new Claude starts on; null is Claude Code's own default. */
  defaultModel: string | null;
  /** The effort a new Claude starts at; null is Claude Code's own. */
  defaultEffort?: ClaudeEffort | null;
}

/** The plugin's own settings, patched through its route. */
async function patchClaudeSettings(patch: { defaultModel?: string | null; defaultEffort?: ClaudeEffort | null }): Promise<string | null> {
  const result = await call("PUT", "/api/claude/settings", patch);
  return result.ok ? null : result.error;
}

export async function fetchClaudeAuth(): Promise<ClaudeAuthInfo | null> {
  try {
    const res = await fetch("/api/claude/auth");
    if (!res.ok) return null;
    return (await res.json()) as ClaudeAuthInfo;
  } catch {
    return null;
  }
}

/** The models the sign-in offers; null when it could not say. */
export async function fetchAccountModels(): Promise<AccountModel[] | null> {
  const result = await call<{ models: AccountModel[] }>("GET", "/api/claude/models");
  return result.ok && result.data.models.length > 0 ? result.data.models : null;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) return { ok: false, error: data.error ?? "Something went wrong" };
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the app" };
  }
}

/**
 * The models the data repo lists for Claude (the "Claude models" list the app adds to this section, the app's
 * `.specdriven/agent-models.json`), from the state payload; null from an app
 * that keeps no lists, where the default model stays a free field.
 */
export function claudeModelsOf(settings: Record<string, unknown>): string[] | null {
  const all = settings.agentModels;
  if (!all || typeof all !== "object" || Array.isArray(all)) return null;
  const list = (all as Record<string, unknown>).claude;
  return Array.isArray(list) ? list.filter((m): m is string => typeof m === "string") : [];
}

/** What the API row says under its name: the server picked, why it cannot be used, or, with none picked, to choose one. */
export function signInText(info: Pick<ClaudeAuthInfo, "server" | "problem">): string {
  if (info.problem) return info.problem;
  if (info.server) return `Claude Code sends its API calls to ${info.server.label} (${info.server.url}), with the key kept in Settings → AI.`;
  return "Choose the API provider";
}

/** The connections Claude Code's field offers: the Anthropic API servers, and the one kept for it whatever it is. */
export function serversFor(use: Pick<AiUseInfo, "needs" | "override"> | undefined, connections: readonly AiConnectionInfo[]): AiConnectionInfo[] {
  return connections.filter((c) => c.id === use?.override?.connection || (use?.needs ?? ["anthropic"]).every((n) => c.capabilities[n]));
}

/**
 * Where Claude Code's API calls go: the pick Settings → AI keeps for "Claude
 * Code", here too. A change made here is made in Settings → AI, and one made
 * there shows here. The menu offers the servers only: with none picked it
 * reads "Not set", which cannot be chosen, and a pick is taken back in
 * Settings → AI.
 */
export function ClaudeApi({ info, onPicked }: { info: ClaudeAuthInfo; onPicked: () => void }) {
  const now = useAi();
  const [refused, setRefused] = useState<string | null>(null);
  const use = now?.uses.find((u) => u.id === CLAUDE_API_USE_ID);
  const servers = serversFor(use, now?.connections ?? []);
  const picked = use?.override?.connection ?? "";
  const pick = async (value: AiPick) => {
    setRefused(await aiStore.patch({ uses: { [CLAUDE_API_USE_ID]: value } }));
    onPicked();
  };
  return (
    <div className="settings-row">
      <span className="settings-row-label">
        API
        <span className={`settings-row-hint${info.problem ? " ai-use-problem" : ""}`}>{signInText(info)}</span>
        {refused && <span className="settings-row-hint ai-use-problem">{refused}</span>}
      </span>
      {now && !now.off && (
        <span className="ai-picker">
          <select aria-label="Claude Code — answered by" value={picked} onChange={(e) => void pick({ connection: e.target.value })}>
            {!picked && (
              <option value="" disabled hidden>
                Not set
              </option>
            )}
            {servers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.available ? c.label : `${c.label} — not available`}
              </option>
            ))}
            {picked && !servers.some((c) => c.id === picked) && <option value={picked}>{picked} — not installed</option>}
          </select>
        </span>
      )}
    </div>
  );
}

/** The section's body: where the API calls go, then the model and effort a new Claude starts on. */
export function ClaudeSettings({ models = null }: { models?: string[] | null } = {}) {
  const [info, setInfo] = useState<ClaudeAuthInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountModel[] | null>(null);

  // The models the sign-in offers — the server's (GET /v1/models), or a
  // Claude account's — asked afresh whenever the sign-in changes.
  const accountKey = info?.server
    ? `server ${info.server.url}`
    : info?.own?.url
      ? `own ${info.own.url}`
      : info?.own?.login?.loggedIn
        ? `login ${info.own.login.email ?? ""}`
        : null;
  useEffect(() => {
    setAccount(null);
    if (accountKey === null) return;
    let live = true;
    void fetchAccountModels().then((models) => {
      if (live) setAccount(models);
    });
    return () => {
      live = false;
    };
  }, [accountKey]);

  const refresh = async () => {
    const next = await fetchClaudeAuth();
    setFailed(next === null);
    if (next) setInfo(next);
  };
  useEffect(() => {
    void refresh();
  }, []);

  if (failed && !info) return <p className="hint">Could not read how Claude signs in.</p>;
  if (!info) return <p className="hint">Checking how Claude signs in…</p>;

  return (
    <div className="claude-settings">
      <ClaudeApi info={info} onPicked={() => void refresh()} />
      {claudeCodeVersionAdvice(info.claudeCode) && (
        <p className="error" role="status">
          {claudeCodeVersionAdvice(info.claudeCode)}
        </p>
      )}
      <DefaultModel
        info={info}
        models={models}
        account={accountKey === null ? null : account}
        offeredBy={info.server ? info.server.label : info.own?.url ? "the server Claude Code's settings name" : "your Claude account"}
        refresh={refresh}
        onError={setError}
      />
      <DefaultEffort info={info} refresh={refresh} onError={setError} />
      {error && <p className="error">{error}</p>}
    </div>
  );
}

/** Each level as the select names it. */
const EFFORT_NAMES: Record<ClaudeEffort, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

/**
 * "Default effort" (specs/agents/claude.feature.md "Pick Claude's model and
 * effort in the pane"): how hard a new Claude thinks — the same value the
 * coding agent pane's effort chip shows and sets. Claude Code lowers a
 * level its model does not take.
 */
export function DefaultEffort({
  info,
  refresh,
  onError,
}: {
  info: ClaudeAuthInfo;
  refresh: () => Promise<void>;
  onError: (error: string | null) => void;
}) {
  const pick = async (value: string) => {
    const failed = await patchClaudeSettings({ defaultEffort: value ? (value as ClaudeEffort) : null });
    onError(failed);
    await refresh();
  };
  return (
    <label className="settings-row">
      <span className="settings-row-label">
        Default effort
        <span className="settings-row-hint">
          How hard Claude thinks in the coding agent pane, unless you pick another level there. A
          level the model does not take is lowered to one it does. Applies to sessions started after
          the change.
        </span>
      </span>
      <select aria-label="Default Claude effort" value={info.defaultEffort ?? ""} onChange={(e) => void pick(e.target.value)}>
        <option value="">Claude Code's default</option>
        {CLAUDE_EFFORTS.map((e) => (
          <option key={e} value={e}>
            {EFFORT_NAMES[e]}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The model a new Claude starts on (specs/agents/claude.feature.md "Choose
 * the model Claude starts on"): an alias or a full model id, empty for
 * Claude Code's own default. Where the app lists Claude's models
 * (specs/agents/agent-plugins.feature.md "Each agent offers the models the
 * data repo lists"), a dropdown of them and nothing else, the first chosen
 * until another is — the one a new Claude starts on (src/models.ts). Signed
 * in with a Claude account, a dropdown of every model the account offers
 * (src/accountModels.ts) instead, still showing the one a new Claude starts
 * on. Either way a default the list does not hold stays on offer, so
 * opening the menu never changes it.
 */
export function DefaultModel({
  info,
  models,
  account = null,
  offeredBy = "your Claude account",
  refresh,
  onError,
}: {
  info: ClaudeAuthInfo;
  /** The names the data repo lists for Claude, which narrow the menu; null
      from an app that keeps no lists. */
  models: string[] | null;
  /** The models the sign-in offers — the account's, or the proxy's; null
      when not signed in or not known. */
  account?: AccountModel[] | null;
  /** Who offers them, for the hint: "your Claude account" or the server. */
  offeredBy?: string;
  refresh: () => Promise<void>;
  onError: (error: string | null) => void;
}) {
  const [draft, setDraft] = useState(info.defaultModel ?? "");
  useEffect(() => setDraft(info.defaultModel ?? ""), [info.defaultModel]);
  const commit = async (value = draft) => {
    const model = value.trim();
    setDraft(model);
    if (model === (info.defaultModel ?? "")) return;
    const failed = await patchClaudeSettings({ defaultModel: model || null });
    onError(failed);
    if (failed) setDraft(info.defaultModel ?? "");
    await refresh();
  };
  if (account && account.length > 0) {
    // The menu: what the sign-in offers, narrowed to the names the data
    // repo lists when it lists any. What a new Claude starts on: the
    // chosen one, else the menu's first.
    const menu: AccountModel[] = narrowModels(account, models ?? []).map((m) => ({ description: "", ...m }));
    // A default the menu does not hold — left off the list, or chosen under
    // another sign-in — is not used: the menu's first is.
    const shown = draft && inList(draft, account, models ?? []) ? draft : menu[0]!.value;
    // A default held under its other name (an id the menu shows by alias)
    // stays on offer after the menu, named after the row it resolves to.
    const options = menu.some((m) => m.value === shown)
      ? menu
      : [...menu, account.find((m) => m.value === shown) ?? { value: shown, displayName: shown, description: "" }];
    const narrowed = models !== null && models.length > 0;
    return (
      <label className="settings-row">
        <span className="settings-row-label">
          Default model
          <span className="settings-row-hint">
            The model the coding agent pane and the app's other Claude calls start on, from the
            models {offeredBy} offers{narrowed ? ", narrowed to the Claude models listed below" : ""}.
            Applies to sessions started after the change.
          </span>
        </span>
        <select aria-label="Default Claude model" value={shown} onChange={(e) => void commit(e.target.value)}>
          {options.map((m) => (
            <option key={m.value} value={m.value} title={m.description || undefined}>
              {accountModelLabel(m, account)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (models) {
    // A default the list does not hold is not used: the list's first is.
    const shown = (draft && models.includes(draft) ? draft : models[0]) || "";
    const options = models;
    return (
      <label className="settings-row">
        <span className="settings-row-label">
          Default model
          <span className="settings-row-hint">
            The model the coding agent pane and the app's other Claude calls start on, from the
            Claude models listed below, the first until you choose another.
            {shown ? "" : " List some below to choose one here; until then Claude Code chooses."} Applies to
            sessions started after the change.
          </span>
        </span>
        {shown ? (
          <select aria-label="Default Claude model" value={shown} onChange={(e) => void commit(e.target.value)}>
            {options.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        ) : (
          <select aria-label="Default Claude model" value="" disabled>
            <option value="">No models listed</option>
          </select>
        )}
      </label>
    );
  }
  return (
    <label className="settings-row">
      <span className="settings-row-label">
        Default model
        <span className="settings-row-hint">
          The model the coding agent pane and the app's other Claude calls start on — an alias
          such as <code>opus</code> or <code>sonnet</code>, or a full model id. Empty uses Claude
          Code's own default. Applies to sessions started after the change.
        </span>
      </span>
      <input
        aria-label="Default Claude model"
        list="claude-model-aliases"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        placeholder="Claude Code's default"
        autoComplete="off"
        spellCheck={false}
      />
      <datalist id="claude-model-aliases">
        {CLAUDE_MODEL_ALIASES.map((alias) => (
          <option key={alias} value={alias} />
        ))}
      </datalist>
    </label>
  );
}

/**
 * An account model as the menu shows it: the model it is now — the first
 * part of Claude Code's description, such as "Opus 4.8" — and the value
 * that is saved. A value the account does not list is named after the row
 * it resolves to, if any.
 */
export function accountModelLabel(model: AccountModel, account: AccountModel[]): string {
  const row = (!model.description && account.find((m) => m.resolvedModel === model.value)) || model;
  const name = row.description.split(" · ")[0]?.trim() || row.displayName;
  return name && name !== model.value ? `${name} — ${model.value}` : model.value;
}
