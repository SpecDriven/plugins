// What the Jira pane's two halves say to each other
// (specs/jira-integration/jira-pane.feature.md): the sites and what each
// lets the pane do, an issue with its hours, a worklog, a change to an
// issue, and the thread — the user's messages, the model's words, and the
// views the plugin put in the pane. A view is a block of a known kind, filled by the host half with
// what Jira gave it; the model only ever names which view it wants ("The
// chat shows views, never writes"). Types only: both halves import this
// file, and neither brings the other's code along.

/** What a site lets the pane do: an action its MCP server has no tool for is false. */
export interface Can {
  /** List the issues assigned to the user, and search. */
  list: boolean;
  /** Read an issue's hours. */
  read: boolean;
  add: boolean;
  edit: boolean;
  remove: boolean;
  /**
   * Whether a worklog that is added can carry a comment: false where the
   * server's tool has no place for one. Absent in a view an earlier version
   * kept, which is read as true.
   */
  comment?: boolean;
  /**
   * Whether an issue can be changed — its fields, its status, a comment:
   * true where the server has a tool that does it. Absent in a view an
   * earlier version kept, which is read as false.
   */
  change?: boolean;
}

/** A Jira site the pane reads. */
export interface PaneSite {
  base: string;
  /** Who is signed in, when the plugin knows. */
  user: string;
  can: Can;
  /** Why the site cannot be read just now: its MCP server asks for a sign-in, say. */
  problem?: string;
}

/** An issue as a list shows it. A time is null where the site did not give one. */
export interface IssueRow {
  key: string;
  url: string;
  summary: string;
  status: string;
  type: string;
  /** Logged on the issue itself, in seconds. */
  spentSeconds: number | null;
  /** Logged on the issue and its sub-tasks: Jira's Σ Time Spent. */
  totalSeconds: number | null;
}

/** An issue open in the pane: its own row, and its sub-tasks'. */
export interface IssueHours extends IssueRow {
  subtasks: IssueRow[];
}

export interface Worklog {
  id: string;
  author: string;
  /** Logged by whoever is signed in: only such a worklog is edited or deleted. */
  mine: boolean;
  /** When the work started, ISO 8601; empty when the site did not say. */
  started: string;
  seconds: number;
  comment: string;
}

/** A worklog as a form holds it, before it is read: the time as typed, the day as `yyyy-mm-dd`. */
export interface WorklogDraft {
  site: string;
  key: string;
  /** The worklog changed or deleted; absent for a new one. */
  worklogId?: string;
  time: string;
  date: string;
  comment: string;
}

/** What went wrong on the wire, as the app's failure details (`FailureDetails` in both SDKs). */
export interface Failure {
  method: string;
  url: string;
  requestBody?: string;
  status?: number;
  statusText?: string;
  contentType?: string;
  location?: string;
  body?: string;
  cause?: string;
  time: string;
}

/** The protocol's version, on every block: a pane meeting a later one shows what it knows. */
export const BLOCK_VERSION = 1;

interface BlockBase {
  v: number;
  id: string;
  /** When Jira was read for it, ISO 8601. */
  asOf: string;
}

export interface IssuesBlock extends BlockBase {
  kind: "issues";
  site: string;
  title: string;
  issues: IssueRow[];
}

export interface IssueBlock extends BlockBase {
  kind: "issue";
  site: string;
  issue: IssueHours;
  /** Null where the site's server has no tool that lists them. */
  worklogs: Worklog[] | null;
  can: Can;
}

/** A worklog the model proposed: nothing is written until the user says so. */
export interface ProposalBlock extends BlockBase {
  kind: "proposal";
  action: "add" | "edit" | "delete";
  draft: WorklogDraft;
  /** The issue's summary, for the card. */
  summary: string;
  /** For a change or a deletion: the worklog as it is now. */
  was?: { time: string; date: string; comment: string };
  /** The site's server has no place for a comment on a worklog it adds: the card has no field for one. */
  noComment?: true;
  state: "open" | "done" | "dismissed" | "expired";
  /** What was written, once it was: "Logged 2h on ABC-12 — 16h 30m in all". */
  result?: string;
}

/** One thing a change hands the site's tool that changes an issue: an argument of the tool, and its value as text. */
export interface ChangeValue {
  /** The argument's name, as the tool has it: `fields`, `transition`. */
  name: string;
  /** Its value as the card shows it: words as they are, JSON indented. */
  value: string;
  /** The value is JSON — fields by their ids, above all. */
  json?: true;
}

/**
 * A change to an issue the model proposed — fields, a transition, a
 * comment: whatever the site's tool that changes an issue takes. Nothing is
 * written until the user says so.
 */
export interface ChangeBlock extends BlockBase {
  kind: "change";
  site: string;
  key: string;
  /** The issue's summary, for the card. */
  summary: string;
  /** What the tool would be handed beside the issue, in the tool's own order. */
  changes: ChangeValue[];
  state: "open" | "done" | "dismissed" | "expired";
  /** What was written, once it was: "Changed ABC-12: fields (labels), transition". */
  result?: string;
}

export interface NoteBlock extends BlockBase {
  kind: "note";
  tone: "info" | "error";
  text: string;
  details?: Failure;
}

export type Block = IssuesBlock | IssueBlock | ProposalBlock | ChangeBlock | NoteBlock;

/** A card: something proposed that is written only when its button is pressed. */
export type Card = ProposalBlock | ChangeBlock;

/** One thing in the pane's thread, in the order it happened. */
export type ThreadItem =
  | { kind: "user"; id: string; text: string }
  | { kind: "text"; id: string; text: string }
  | { kind: "block"; id: string; block: Block }
  | { kind: "error"; id: string; text: string; details?: Failure };

/** What the chat's answer streams, one JSON object a line. */
export type ChatEvent =
  /** A whole item joins the thread. */
  | { type: "item"; item: ThreadItem }
  /** More of the model's words, for the text item of this id. */
  | { type: "text"; id: string; delta: string }
  /** The model asked for a view; the plugin is reading Jira for it. */
  | { type: "working"; tool: string }
  | { type: "done" };

/** A model saved for the chat, as the browser sees it: never its key. */
export interface AssistantModel {
  id: string;
  kind: "openai" | "anthropic";
  /** The server's address: `http://localhost:1234/v1`. */
  baseUrl: string;
  model: string;
  /** Whether a key is kept for it. */
  hasKey: boolean;
  /** The address is not on this machine: what is asked of it leaves the device. */
  remote: boolean;
}

/** What `GET /api/jira/pane` answers. */
export interface PaneState {
  sites: PaneSite[];
  models: AssistantModel[];
  /** The model picked last. */
  model: string | null;
}
