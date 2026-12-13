// The Tokenless proxy tab: its sidebar of sessions and the pane of the one
// that is open — its state, the command line that calls through it, and
// its name, port, allowed hosts and start page.

import { useState, type MouseEvent, type ReactNode } from "react";
import { Cable, Copy, Ellipsis, Play, Square, Trash2 } from "lucide-react";
import {
  Breadcrumbs,
  Menu,
  PageSkeleton,
  toast,
  Tooltip,
  type ConfirmOptions,
  type PromptOptions,
} from "@specdriven/client";
import type { SessionState, SessionView } from "../server/sessions";
import { proxyPath } from "../route";
import { proxy, useProxy, useProxyWatch } from "./store";
import { TracesPanel } from "./TracesPanel";

type Prompt = (opts: PromptOptions) => Promise<string | null>;
type Confirm = (opts: ConfirmOptions) => Promise<boolean>;

/** A plain click navigates in the page; a modified one is the browser's (new tab, new window). */
function spaClick(e: MouseEvent, go: () => void) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go();
}

const STATE_LABEL: Record<SessionState, string> = {
  closed: "Closed",
  "setting-up": "Setting up (first time only)…",
  opening: "Opening the browser…",
  open: "Open",
  error: "Could not open",
};

const busy = (state: SessionState) => state === "opening" || state === "setting-up";

function StateDot({ state }: { state: SessionState }) {
  return <span className={`tp-dot tp-dot-${state}`} role="img" aria-label={STATE_LABEL[state]} />;
}

/** Ask for a name and make the session; its id, or null when cancelled or refused. */
export async function newSession(prompt: Prompt): Promise<string | null> {
  const name = await prompt({
    title: "New browser session",
    hint: "A name for it, such as the site you will sign in to. It gets its own browser profile and its own port.",
    placeholder: "Company portal",
    confirmLabel: "Create",
  });
  if (!name?.trim()) return null;
  return proxy.create(name.trim());
}

async function removeSession(session: SessionView, confirm: Confirm): Promise<boolean> {
  const ok = await confirm({
    title: "Delete session",
    body: `“${session.name}” and its browser profile will be deleted from this computer. Its sign-in goes with it. This cannot be undone.`,
    confirmLabel: "Delete",
  });
  return ok ? proxy.remove(session.id) : false;
}

/** The command line that calls a site through the session's port. */
export function curlLine(session: Pick<SessionView, "port" | "hosts">): string {
  const host = session.hosts.find((h) => !h.startsWith("*.")) ?? session.hosts[0]?.replace(/^\*\./, "") ?? "portal.example.com";
  return `curl http://localhost:${session.port}/https://${host}/`;
}

// ---- The welcome: no session yet ----

export function Welcome({ onCreate, error }: { onCreate: () => void; error: string | null }) {
  return (
    <div className="tp-welcome">
      <Cable size={32} aria-hidden="true" />
      <h1>Tokenless proxy</h1>
      <p>
        Call a site from a script with the cookies of a browser you signed in to, without holding a token. Each
        session is a browser with its own profile and its own local port: sign in once in its window, then put the
        site’s url after the port.
      </p>
      <pre className="tp-code">curl http://localhost:8888/https://portal.example.com/api/some-endpoint</pre>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <div className="tp-welcome-actions">
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            New session
          </button>
        </div>
      )}
    </div>
  );
}

// ---- The pane: one session ----

interface Draft {
  name: string;
  port: string;
  hosts: string;
  startUrl: string;
}

const draftOf = (s: SessionView): Draft => ({
  name: s.name,
  port: String(s.port),
  hosts: s.hosts.join("\n"),
  startUrl: s.startUrl ?? "",
});

const sameDraft = (a: Draft, b: Draft) =>
  a.name === b.name && a.port === b.port && a.hosts === b.hosts && a.startUrl === b.startUrl;

export interface SessionPaneProps {
  id: string;
  confirm: Confirm;
  /** The session was deleted from its own pane. */
  onClosed: () => void;
}

export function SessionPane({ id, confirm, onClosed }: SessionPaneProps) {
  useProxyWatch();
  const store = useProxy();
  const session = store.sessions.find((s) => s.id === id);
  if (!session) {
    if (!store.loaded) return <PageSkeleton cards={1} />;
    return (
      <div className="tp-welcome">
        <p className="empty">{store.error ?? "This session is no longer there."}</p>
      </div>
    );
  }
  // Keyed by the session, so another session starts with its own fields.
  return <SessionForm key={session.id} session={session} confirm={confirm} onClosed={onClosed} />;
}

function SessionForm({ session, confirm, onClosed }: { session: SessionView; confirm: Confirm; onClosed: () => void }) {
  const kept = draftOf(session);
  const [base, setBase] = useState(kept);
  const [draft, setDraft] = useState(kept);
  const [saving, setSaving] = useState(false);
  // The session changed outside this form (a save, another window): fields
  // the person has not touched follow it.
  if (!sameDraft(kept, base)) {
    if (sameDraft(draft, base)) setDraft(kept);
    setBase(kept);
  }
  const dirty = !sameDraft(draft, base);
  const live = session.state !== "closed" && session.state !== "error";
  const line = curlLine(session);

  const save = async () => {
    setSaving(true);
    try {
      const saved = await proxy.update(session.id, {
        name: draft.name,
        ...(draft.port !== base.port ? { port: draft.port } : {}),
        hosts: draft.hosts.split("\n"),
        startUrl: draft.startUrl,
      });
      // The fields show what was kept, which may be tidier than what was typed.
      if (saved) {
        setDraft(draftOf(saved));
        setBase(draftOf(saved));
      }
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(line);
      toast.success("Copied.");
    } catch {
      toast.error("Could not copy. Select the line and copy it by hand.");
    }
  };

  const remove = async () => {
    if (await removeSession(session, confirm)) onClosed();
  };

  const field = (key: keyof Draft) => ({
    value: draft[key],
    onChange: (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value })),
  });

  return (
    <div className="app-page tp-pane">
      <header className="editor-bar page-header">
        <Breadcrumbs
          items={[{ label: "Tokenless proxy" }]}
          tail={<span className="crumb current plain">{session.name}</span>}
        />
        <div className="editor-actions page-actions">
          {live ? (
            <button type="button" className="btn btn-secondary" disabled={busy(session.state)} onClick={() => void proxy.close(session.id)}>
              Close browser
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => void proxy.open(session.id)}>
              Open browser
            </button>
          )}
        </div>
      </header>
      <div className="app-page-body">
        <div className="tp-content">
          <section className="tp-status" aria-label="State">
            <p className="tp-state">
              <StateDot state={session.state} />
              <span>
                {session.state === "open"
                  ? `Open in ${session.browser ?? "the browser"}, forwarding on port ${session.port}`
                  : STATE_LABEL[session.state]}
              </span>
            </p>
            {session.state === "error" && session.error && <p className="error">{session.error}</p>}
            {session.state === "open" && (
              <p className="hint">
                Sign in to the site in the browser window. Calls through the port then carry that sign-in. Closing the
                window closes the port; the sign-in is kept for the next time.
              </p>
            )}
            <div className="tp-curl">
              <pre className="tp-code">{line}</pre>
              <Tooltip label="Copy">
                <button type="button" className="ibtn" aria-label="Copy the command" onClick={() => void copy()}>
                  <Copy size={14} aria-hidden="true" />
                </button>
              </Tooltip>
            </div>
            {session.hosts.length === 0 && (
              <p className="hint">This session allows no hosts yet, so every call is refused. Add the site’s host below.</p>
            )}
          </section>

          <TracesPanel session={session} />

          <form
            className="tp-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (dirty && !saving) void save();
            }}
          >
            <div className="settings-group">
              <label className="settings-row">
                <span className="settings-row-label">Name</span>
                <input type="text" {...field("name")} maxLength={60} />
              </label>
              <label className="settings-row">
                <span className="settings-row-label">
                  Port
                  <span className="settings-row-hint">
                    {live ? "Close the browser to change the port." : "The local port that forwards through this session’s browser."}
                  </span>
                </span>
                <input type="number" min={1024} max={65535} disabled={live} {...field("port")} />
              </label>
              <label className="settings-row tp-row-top">
                <span className="settings-row-label">
                  Allowed hosts
                  <span className="settings-row-hint">
                    One per line: portal.example.com, or *.example.com for every subdomain. Calls to any other host
                    are refused.
                  </span>
                </span>
                <textarea rows={4} spellCheck={false} placeholder="portal.example.com" {...field("hosts")} />
              </label>
              <label className="settings-row">
                <span className="settings-row-label">
                  Start page
                  <span className="settings-row-hint">Opened when the browser starts, usually the site’s sign-in page.</span>
                </span>
                <input type="text" placeholder="https://portal.example.com/" {...field("startUrl")} />
              </label>
            </div>
            <div className="tp-form-actions">
              <button type="submit" className="btn btn-primary" disabled={!dirty || saving}>
                Save
              </button>
              <button type="button" className="btn btn-secondary" disabled={!dirty || saving} onClick={() => setDraft(base)}>
                Discard changes
              </button>
              <span className="tp-spacer" />
              <button type="button" className="btn btn-danger" onClick={() => void remove()}>
                Delete session
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ---- The sidebar: the sessions, listed ----

export interface ProxySidebarProps {
  active: string | null;
  prompt: Prompt;
  confirm: Confirm;
  onNavigate: (id: string, opts?: { push?: boolean }) => void;
  /** The open session was deleted from the list. */
  onClosed: () => void;
}

export function ProxySidebar({ active, prompt, confirm, onNavigate, onClosed }: ProxySidebarProps) {
  useProxyWatch();
  const store = useProxy();
  const [menu, setMenu] = useState<string | null>(null);

  const create = async () => {
    const id = await newSession(prompt);
    if (id) onNavigate(id, { push: true });
  };

  const remove = async (session: SessionView) => {
    if ((await removeSession(session, confirm)) && active === session.id) onClosed();
  };

  const row = (session: SessionView): ReactNode => {
    const live = session.state !== "closed" && session.state !== "error";
    return (
      <div key={session.id} className="page-row">
        <a
          href={proxyPath({ id: session.id })}
          className={`page-entry tp-entry${session.id === active ? " active" : ""}`}
          title={`${session.name} · port ${session.port} · ${STATE_LABEL[session.state]}`}
          aria-current={session.id === active ? "page" : undefined}
          onClick={(e) => spaClick(e, () => onNavigate(session.id, { push: true }))}
        >
          <StateDot state={session.state} />
          <span className="tp-entry-name">{session.name}</span>
          <span className="tp-entry-port">{session.port}</span>
        </a>
        <span className="tree-row-menu">
          <Tooltip label="More actions">
            <button
              type="button"
              className="tree-menu-btn"
              aria-label={`Menu for ${session.name}`}
              aria-haspopup="menu"
              aria-expanded={menu === session.id}
              onClick={() => setMenu((m) => (m === session.id ? null : session.id))}
            >
              <Ellipsis size={14} aria-hidden="true" />
            </button>
          </Tooltip>
          <Menu
            open={menu === session.id}
            onClose={() => setMenu(null)}
            label={`Menu for ${session.name}`}
            className="tree-menu"
            containerSelector=".tree-row-menu"
            items={[
              live
                ? { id: "close", label: "Close browser", icon: <Square size={13} />, onSelect: () => void proxy.close(session.id) }
                : { id: "open", label: "Open browser", icon: <Play size={13} />, onSelect: () => void proxy.open(session.id) },
              { id: "delete", label: "Delete", icon: <Trash2 size={13} />, danger: true, onSelect: () => void remove(session) },
            ]}
          />
        </span>
      </div>
    );
  };

  return (
    <div className="side-panel page-list" role="tabpanel" id="side-panel-tokenless-proxy" aria-labelledby="side-tab-tokenless-proxy">
      <div className="sidebar-actions">
        <button onClick={() => void create()}>+ New session</button>
      </div>
      <div className="page-rows">
        {store.error && <p className="error">{store.error}</p>}
        {store.sessions.map(row)}
        {store.loaded && !store.error && store.sessions.length === 0 && <p className="empty">No sessions yet</p>}
      </div>
    </div>
  );
}
