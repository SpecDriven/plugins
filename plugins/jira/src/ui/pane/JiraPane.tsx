// The Jira tab (specs/jira-integration/jira-pane.feature.md): the main
// pane — the user's open issues on each site, read without a model, then
// the thread of what was opened and asked, and the chat field docked at its
// foot — and the sidebar, which lists the sites and starts a new chat.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AiPicker, FailureLine, aiStore, useAi, type AiDescription, type AiPick, type TabApp } from "@specdriven/client";
import { CHAT_USE, type PaneSite, type ThreadItem } from "../../pane/protocol";
import { BlockView, IssueTable } from "./Blocks";
import { ask, loadMine, loadPane, newChat, openIssue, stopAsking, usePane, type Mine, type PaneStore } from "./store";

/** The view of the tab: it has the one. */
export type JiraView = Record<string, never>;

/** What a tool of the chat is doing, while it does. */
const WORKING: Record<string, string> = {
  show_my_issues: "Reading your open issues…",
  find_issues: "Searching Jira…",
  show_issue: "Reading the issue…",
  propose_worklog: "Reading the issue for a worklog…",
  propose_worklog_edit: "Reading the worklog…",
  propose_worklog_delete: "Reading the worklog…",
  read_issue: "Reading the issue's fields…",
  find_fields: "Looking up Jira's fields…",
  propose_issue_change: "Reading the issue for a change…",
};

/** What the chat field's picker says while the chat has no pick of its own. */
export function followsSettings(ai: AiDescription): string {
  const use = ai.uses.find((u) => u.id === CHAT_USE);
  return use?.resolved && !use.override ? `As in Settings → AI — ${use.resolved.label}` : "As in Settings → AI";
}

/** One site's open issues. */
export function MineView({ site, mine }: { site: PaneSite; mine: Mine | undefined }) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section className="jira-block jira-mine" aria-label={`My open issues on ${site.base}`}>
      <header className="jira-issue-head">
        <h3>My open issues</h3>
        <span className="hint">
          {site.base}
          {site.user && ` · ${site.user}`}
        </span>
        {site.can.list && (
          <button className="link" disabled={!!mine && "loading" in mine} onClick={() => void loadMine(site.base)}>
            Refresh
          </button>
        )}
      </header>
      {site.problem ? (
        <p className="error">{site.problem}</p>
      ) : !site.can.list ? (
        <p className="hint">This site&apos;s MCP server has no tool that searches issues — choose one in Settings → Jira.</p>
      ) : !mine || "loading" in mine ? (
        <p className="hint">Reading Jira…</p>
      ) : "error" in mine ? (
        <FailureLine service="Jira" error={mine.error} details={mine.details ?? null} />
      ) : (
        <IssueTable
          site={site.base}
          issues={mine.block.issues}
          onOpen={(base, key) => {
            setProblem(null);
            void openIssue(base, key).then((refused) => setProblem(refused?.error ?? null));
          }}
        />
      )}
      {problem && <p className="error">{problem}</p>}
    </section>
  );
}

export function ThreadItemView({ item }: { item: ThreadItem }) {
  switch (item.kind) {
    case "user":
      return <p className="jira-said">{item.text}</p>;
    case "text":
      return item.text ? <p className="jira-answer">{item.text}</p> : null;
    case "block":
      return <BlockView block={item.block} />;
    case "error":
      return <FailureLine service="The model's server" error={item.text} details={item.details ?? null} />;
    default:
      return null;
  }
}

/**
 * The chat field ("The chat is off until a model that takes tools answers
 * it", "The chat's model is picked in the chat field"): the message, the
 * model that is asked — one of the AI service's connections that take
 * tools, or what Settings → AI says — and Send; Stop while it answers. With
 * no such model it is disabled, and says where one is added.
 */
export function Composer({
  pane,
  ai,
  onOpenSettings,
  onPick = (pick) => aiStore.patch({ uses: { [CHAT_USE]: pick } }),
}: {
  pane: Pick<PaneStore, "asking">;
  /** What the AI service says of itself; null until it has answered. */
  ai: AiDescription | null;
  onOpenSettings: () => void;
  /** Keep the chat's own pick; the refusal's words when it was refused. */
  onPick?: (pick: AiPick | null) => Promise<string | null>;
}) {
  const [text, setText] = useState("");
  const [refused, setRefused] = useState<string | null>(null);
  const use = ai?.uses.find((u) => u.id === CHAT_USE);
  // Only what takes tools can answer the chat: an agent's one-shot turns cannot.
  const able = (ai?.connections ?? []).filter((c) => c.capabilities.tools);
  const answers = use?.resolved ?? null;
  const off = !answers;
  const none = ai !== null && able.length === 0;
  const server = answers ? ai?.endpoints.find((e) => e.id === answers.connection) : undefined;
  const send = () => {
    if (off || pane.asking || !text.trim()) return;
    void ask(text);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };
  const pick = (next: AiPick | null) => {
    setRefused(null);
    void onPick(next).then(setRefused);
  };
  return (
    <div className="jira-composer">
      <div className="jira-composer-box" data-disabled={off ? "" : undefined}>
        <textarea
          aria-label="Message to the model"
          rows={2}
          value={text}
          disabled={off}
          placeholder={
            none
              ? "Add a model in Settings → AI to ask in words"
              : off && ai
                ? "Pick a model that takes tools to ask in words"
                : "Ask about your issues, or to log time — “2h on ABC-12 for yesterday”"
          }
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
        />
        <div className="jira-composer-bar">
          {none ? (
            <button className="link" onClick={() => onOpenSettings()}>
              Add a model in Settings → AI
            </button>
          ) : (
            ai && <AiPicker connections={able} value={use?.override ?? null} inherit={followsSettings(ai)} label="Jira chat" disabled={pane.asking} onChange={pick} />
          )}
          {/* "A model outside this device is said to be one" */}
          {server?.remote && <span className="hint">What you ask, and the issues it is shown, go to {new URL(server.baseUrl).host}.</span>}
          {/* Why nothing answers: the model Settings → AI names takes no tools, say. */}
          {!none && off && use?.problem && <span className="hint">{use.problem}</span>}
          {refused && <span className="error">{refused}</span>}
          <span className="jira-composer-gap" />
          {pane.asking ? (
            <button className="btn btn-secondary" onClick={stopAsking}>
              Stop
            </button>
          ) : (
            <button className="btn btn-primary" disabled={off || !text.trim()} onClick={send}>
              Send
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function JiraPane({ app }: { view: JiraView; app: Pick<TabApp, "openSettings"> }) {
  const pane = usePane();
  const ai = useAi();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void loadPane();
  }, []);
  // The newest of the thread stays in sight as it grows.
  const size = pane.items.length;
  const last = pane.items[size - 1];
  const tail = last?.kind === "text" ? last.text.length : 0;
  useEffect(() => {
    if (size > 0) end.current?.scrollIntoView({ block: "end" });
  }, [size, tail, pane.working]);

  if (pane.loaded === "off") return <p className="hint jira-pane-off">{pane.problem ?? "The Jira tab is not available here."}</p>;
  return (
    <div className="jira-pane">
      <div className="jira-thread">
        {pane.loaded === false && <p className="hint">Reading Jira…</p>}
        {pane.problem && <p className="error">{pane.problem}</p>}
        {pane.loaded === true && pane.sites.length === 0 && !pane.problem && (
          <p className="jira-pane-empty">
            No Jira site yet.{" "}
            <button className="link" onClick={() => app.openSettings()}>
              Add one in Settings → Jira
            </button>
            , with its MCP server.
          </p>
        )}
        {pane.sites.map((site) => (
          <MineView key={site.base} site={site} mine={pane.mine[site.base]} />
        ))}
        {pane.items.map((item) => (
          <ThreadItemView key={item.id} item={item} />
        ))}
        {pane.asking && <p className="hint jira-working">{pane.working ? (WORKING[pane.working] ?? "Reading Jira…") : "The model is answering…"}</p>}
        <div ref={end} />
      </div>
      <Composer pane={pane} ai={ai} onOpenSettings={app.openSettings} />
    </div>
  );
}

/** What a site lets the pane do, in a few words. */
export function abilities(site: PaneSite): string {
  if (site.problem) return site.problem;
  const { can } = site;
  if (!can.list && !can.read) return "no tool for hours";
  const writes = [can.add && "log", can.edit && "edit", can.remove && "delete"].filter(Boolean);
  const hours = writes.length ? `hours: read, ${writes.join(", ")}` : "hours: read only";
  return can.change ? `${hours} · issues: change, in the chat` : hours;
}

export function JiraSidebar({ app }: { view: JiraView | null; app: Pick<TabApp, "openSettings" | "confirm"> }) {
  const pane = usePane();
  useEffect(() => {
    if (paneNeedsLoad(pane)) void loadPane();
    // Once, when the sidebar shows before the pane did.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const clear = async () => {
    if (await app.confirm({ title: "Start a new chat?", body: "The conversation kept on this device is forgotten. Nothing changes in Jira.", confirmLabel: "New chat", danger: false })) {
      void newChat();
    }
  };
  return (
    <div className="jira-sidebar">
      <button className="btn btn-secondary" disabled={pane.items.length === 0} onClick={() => void clear()}>
        New chat
      </button>
      <h4>Sites</h4>
      {pane.sites.length === 0 ? (
        <p className="hint">None yet.</p>
      ) : (
        <ul>
          {pane.sites.map((site) => (
            <li key={site.base}>
              <strong>{new URL(site.base).host}</strong>
              <span className="hint">
                {site.user && `${site.user} · `}
                {abilities(site)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button className="link" onClick={() => app.openSettings()}>
        Sites…
      </button>
    </div>
  );
}

const paneNeedsLoad = (pane: PaneStore) => pane.loaded === false;
