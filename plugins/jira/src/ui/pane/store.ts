// The Jira pane's state, kept outside React so it survives leaving the tab
// (specs/jira-integration/jira-pane.feature.md): the sites, the user's open
// issues on each, the saved models, and the thread. Everything is read from
// the plugin's routes and every write is one of theirs; what the chat
// answers arrives a JSON object a line and joins the thread as it comes.

import { useSyncExternalStore } from "react";
import type {
  AssistantModel,
  Block,
  Card,
  ChatEvent,
  Failure,
  IssueBlock,
  IssuesBlock,
  PaneSite,
  PaneState,
  ThreadItem,
  WorklogDraft,
} from "../../pane/protocol";

/** What a site's "My open issues" stands at. */
export type Mine = { block: IssuesBlock } | { error: string; details?: Failure } | { loading: true };

export interface PaneStore {
  /** The routes answered: false until then, and "off" where the app refuses them (hosted, demo). */
  loaded: boolean | "off";
  problem: string | null;
  sites: PaneSite[];
  models: AssistantModel[];
  /** The model the chat field asks. */
  model: string | null;
  mine: Record<string, Mine>;
  items: ThreadItem[];
  /** The model is answering. */
  asking: boolean;
  /** The view the plugin is reading Jira for, while it does. */
  working: string | null;
}

const EMPTY: PaneStore = {
  loaded: false,
  problem: null,
  sites: [],
  models: [],
  model: null,
  mine: {},
  items: [],
  asking: false,
  working: null,
};

let state: PaneStore = EMPTY;
const listeners = new Set<() => void>();
let hangUp: AbortController | null = null;

function set(patch: Partial<PaneStore>): void {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

export const paneStore = {
  get: (): PaneStore => state,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Forget everything: the plugin was turned off. */
  reset(): void {
    hangUp?.abort();
    hangUp = null;
    state = EMPTY;
    for (const l of listeners) l();
  },
};

export const usePane = (): PaneStore => useSyncExternalStore(paneStore.subscribe, paneStore.get, paneStore.get);

/** A refusal, as a route says one. */
export class PaneError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: Failure,
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new PaneError("The app did not answer — is it running?", 0);
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; details?: Failure };
  if (!res.ok) throw new PaneError(data.error ?? `The app answered ${res.status}`, res.status, data.details);
  return data;
}

const failed = (e: unknown) => ({ error: (e as Error).message, ...(e instanceof PaneError && e.details ? { details: e.details } : {}) });

/** Read one site's open issues again. */
export async function loadMine(site: string): Promise<void> {
  set({ mine: { ...state.mine, [site]: { loading: true } } });
  try {
    const { block } = await call<{ block: IssuesBlock }>("GET", `/api/jira/pane/issues?site=${encodeURIComponent(site)}`);
    set({ mine: { ...state.mine, [site]: { block } } });
  } catch (e) {
    set({ mine: { ...state.mine, [site]: failed(e) } });
  }
}

/** Read the sites, the models and the thread; then each readable site's open issues. */
export async function loadPane(): Promise<void> {
  try {
    const [pane, thread] = await Promise.all([
      call<PaneState>("GET", "/api/jira/pane"),
      call<{ items: ThreadItem[] }>("GET", "/api/jira/pane/thread"),
    ]);
    const model = pane.models.some((m) => m.id === pane.model) ? pane.model : (pane.models[0]?.id ?? null);
    // A thread that is being answered is ahead of what the plugin has kept.
    set({ loaded: true, problem: null, sites: pane.sites, models: pane.models, model, ...(state.asking ? {} : { items: thread.items }) });
    await Promise.all(pane.sites.filter((s) => s.can.list).map((s) => loadMine(s.base)));
  } catch (e) {
    if (e instanceof PaneError && e.status === 403) set({ loaded: "off", problem: e.message });
    else set({ loaded: true, problem: (e as Error).message });
  }
}

export function pickModel(id: string): void {
  set({ model: id });
}

const sameIssue = (a: Block, b: IssueBlock) => a.kind === "issue" && a.site === b.site && a.issue.key === b.issue.key;

/** Put a block the plugin answered in the thread: where the one it replaces was, or at the end. */
function place(block: Block, at?: string): void {
  if (at && state.items.some((i) => i.kind === "block" && i.block.id === at)) {
    set({ items: state.items.map((i) => (i.kind === "block" && i.block.id === at ? { ...i, block } : i)) });
  } else {
    set({ items: [...state.items, { kind: "block", id: block.id, block }] });
  }
}

/** An issue was written to: every view of it in the thread shows it as it is now, under the id it had. */
function refreshIssue(issue: IssueBlock): void {
  set({
    items: state.items.map((i) => (i.kind === "block" && sameIssue(i.block, issue) ? { ...i, block: { ...issue, id: i.block.id } } : i)),
  });
}

/** What a button of the pane answered: nothing when it went well, the refusal otherwise. */
export type Outcome = null | { error: string; details?: Failure };

async function doing(run: () => Promise<void>): Promise<Outcome> {
  try {
    await run();
    return null;
  } catch (e) {
    return failed(e);
  }
}

/** Open an issue in the thread, or read it again where it is (`blockId`). */
export const openIssue = (site: string, key: string, blockId?: string): Promise<Outcome> =>
  doing(async () => {
    const { block } = await call<{ block: IssueBlock }>("POST", "/api/jira/pane/thread/issue", { site, key, ...(blockId ? { blockId } : {}) });
    place(block, blockId);
  });

/** Log hours, or change a worklog of the user's own: the form's button is their yes. */
export const saveWorklog = (draft: WorklogDraft, blockId: string): Promise<Outcome> =>
  doing(async () => {
    const { block } = await call<{ block: IssueBlock }>("POST", "/api/jira/pane/worklog", { ...draft, blockId });
    place({ ...block, id: blockId }, blockId);
    refreshIssue(block);
    void loadMine(draft.site);
  });

export const deleteWorklog = (draft: WorklogDraft, blockId: string): Promise<Outcome> =>
  doing(async () => {
    const { block } = await call<{ block: IssueBlock }>("DELETE", "/api/jira/pane/worklog", { ...draft, blockId });
    place({ ...block, id: blockId }, blockId);
    refreshIssue(block);
    void loadMine(draft.site);
  });

/** The card's button: write what it holds, as changed on the card — a worklog's fields, or a change's values by their names. */
export const confirmProposal = (id: string, edits: { time: string; date: string; comment: string } | { changes: Record<string, string> }): Promise<Outcome> =>
  doing(async () => {
    const done = await call<{ proposal: Card; issue: IssueBlock }>("POST", `/api/jira/pane/proposals/${encodeURIComponent(id)}`, edits);
    place(done.proposal, id);
    refreshIssue(done.issue);
    void loadMine(done.issue.site);
  });

export const dismissProposal = (id: string): Promise<Outcome> =>
  doing(async () => {
    const { proposal } = await call<{ proposal: Card }>("DELETE", `/api/jira/pane/proposals/${encodeURIComponent(id)}`);
    place(proposal, id);
  });

/** "New chat": the conversation is forgotten, here and on the device. */
export const newChat = (): Promise<Outcome> =>
  doing(async () => {
    stopAsking();
    await call("DELETE", "/api/jira/pane/thread");
    set({ items: [] });
  });

/** Take one event of the chat's answer into the thread. */
export function take(event: ChatEvent): void {
  if (event.type === "item") set({ items: [...state.items, event.item], working: null });
  else if (event.type === "text") {
    set({ items: state.items.map((i) => (i.kind === "text" && i.id === event.id ? { ...i, text: i.text + event.delta } : i)), working: null });
  } else if (event.type === "working") set({ working: event.tool });
}

/** Read a stream of JSON objects, one a line, handing each on as it is whole. */
export async function readLines(body: ReadableStream<Uint8Array>, each: (event: ChatEvent) => void): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  const give = (line: string) => {
    if (!line.trim()) return;
    try {
      each(JSON.parse(line) as ChatEvent);
    } catch {
      // Half a line, from a stream cut short.
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    rest += decoder.decode(value, { stream: true });
    const lines = rest.split("\n");
    rest = lines.pop() ?? "";
    lines.forEach(give);
  }
  give(rest);
}

const said = (text: string): ThreadItem => ({ kind: "error", id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`, text });

/** Ask the picked model. Its words and the views it asks for join the thread as they come. */
export async function ask(text: string): Promise<void> {
  const model = state.model;
  if (!model || state.asking || !text.trim()) return;
  const stop = new AbortController();
  hangUp = stop;
  set({ asking: true, working: null });
  try {
    const res = await fetch("/api/jira/pane/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.trim(), model }),
      signal: stop.signal,
    });
    if (!res.ok || !res.body) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      set({ items: [...state.items, said(data.error ?? `The app answered ${res.status}`)] });
    } else {
      await readLines(res.body, take);
    }
  } catch (e) {
    if (!stop.signal.aborted) set({ items: [...state.items, said(`The answer stopped: ${(e as Error).message}`)] });
  } finally {
    if (hangUp === stop) hangUp = null;
    set({ asking: false, working: null });
  }
}

/** Stop: the app hangs up on the model's server. */
export function stopAsking(): void {
  hangUp?.abort();
}
