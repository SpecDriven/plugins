// The composer bar's contract: the app's pane (SpecDriven 0.1.223 and later)
// asks an agent for its model menu and defaults and switches a running
// session's model and effort. Declared here rather than imported from
// @specdriven/host so the plugin still type-checks against the older apps
// it runs in — they lack these types and simply never call these methods.

import type {
  AgentHost,
  AgentOutput,
  AgentProvider,
  AgentStartOptions,
  AssistantBlock,
  ChatAccount,
} from "@specdriven/host";
import type { ClaudeEffort } from "./settings";

export interface AgentModelOption {
  value: string;
  resolvedModel?: string;
  displayName: string;
  description?: string;
  efforts?: ClaudeEffort[];
}

export interface AgentChoices {
  models: AgentModelOption[];
  model: string | null;
  effort: ClaudeEffort | null;
  /** The sign-in a new session would start under, for the pane header's
      API / ACNT chip before any session has said (SpecDriven 0.1.249 and
      later read it; an older app ignores it). */
  account?: ChatAccount;
}

export interface AgentDefaultsPatch {
  model?: string | null;
  effort?: ClaudeEffort | null;
}

/** An image pasted into the pane's message (SpecDriven 0.1.230 and later):
    its bytes, base64, and the copy the app keeps on disk. */
export interface PastedImage {
  mediaType: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
  data: string;
  path: string;
}

/** An MCP server the app hands every session (SpecDriven 0.1.237 and later;
    the Confluence server while a wiki token is saved), run over stdio. */
export interface AgentMcpServer {
  /** The server's name as the agent lists its tools (`mcp__<name>__<tool>`). */
  name: string;
  command: string;
  args: string[];
  env: Record<string, string>;
}

export type PaneStartOptions = AgentStartOptions & {
  model?: string;
  effort?: ClaudeEffort;
  images?: PastedImage[];
  mcpServers?: AgentMcpServer[];
  /** Carry an earlier conversation on instead of starting a new one
      (earlier sessions, below): Claude Code's id of it. */
  resume?: string;
};

export type PaneCapabilities = AgentProvider["capabilities"] & {
  canChangeModelMidSession?: boolean;
  effort?: boolean;
  images?: boolean;
  contextUsage?: "breakdown" | "totals";
  /** Whether the agent reports its thinking (the transcript views, below). */
  thinking?: boolean;
  /** Whether a session lists its MCP servers and acts on them (below). */
  mcpServers?: boolean;
  /** Whether the agent manages its MCP servers before a session, and
      where it can add one (below). */
  mcpManage?: McpManageCapability;
  /** Whether the agent carries an earlier conversation on in a new run
      (earlier sessions, below). */
  resume?: boolean;
};

// --- Earlier sessions (the app that lists them, and later) -------------------
//
// The pane lists the sessions that are closed and opens one as a tab; a
// message to it starts the agent again with `resume` — the id the session
// reported as `agentSessionId` — and `prompt` as that conversation's next
// turn, in the folder it ran in (Claude Code keeps conversations by
// folder). An older app never passes `resume`, and ignores the capability.

export type PaneProvider = Omit<AgentProvider, "capabilities" | "start"> & {
  capabilities: PaneCapabilities;
  start(opts: PaneStartOptions): ReturnType<AgentProvider["start"]>;
  choices(ctx: { dataRepo: string | null }): Promise<AgentChoices>;
  setDefaults(patch: AgentDefaultsPatch): Promise<void>;
  /** The MCP servers before a session (below); set by withMcpAdmin. */
  mcp?: AgentMcpAdmin;
};

// --- The session popover's context meter (SpecDriven 0.1.243 and later) ----
//
// The pane shows how full a session's context window is: the plugin counts
// it and hands the count to `host.context`, and answers the popover's
// Refresh through `AgentSession.contextUsage`. An older app's host has no
// `context`, so the plugin calls it as optional.

export interface ContextItem {
  name: string;
  detail?: string;
  tokens: number;
}

export interface ContextSlice {
  id: string;
  label: string;
  tokens: number;
  kind: "used" | "buffer" | "free" | "deferred";
  items?: ContextItem[];
}

export interface ChatContextUsage {
  at: string;
  model?: string;
  totalTokens: number;
  maxTokens: number | null;
  autoCompactAt?: number;
  slices?: ContextSlice[];
  detail: "estimate" | "measured";
}

export type ContextDetail = "summary" | "full";

/** The host as an app with the context meter lends it. */
export type PaneHost = AgentHost & { context?(usage: Omit<ChatContextUsage, "at"> & { at?: string }): void };

// --- The transcript views' thinking (SpecDriven after 0.1.267) -------------
//
// The pane's Thinking and Verbose transcript views show what the agent
// reasoned before it answered: the plugin passes it on as it streams
// (`thinking_delta`) and then whole, as a `thinking` block of the message it
// belongs to. A delta may also name the subagent call it streams under. An
// older app knows neither the event nor the block and ignores both, in its
// log and in its pane, so they are sent whatever the app.

/** What Claude thought, whole: one block of an assistant message. */
export interface ThinkingBlock {
  type: "thinking";
  text: string;
}

/** A block as the plugin sends it: the app's own, or thinking. */
export type PaneBlock = AssistantBlock | ThinkingBlock;

/** What the plugin puts in a session's log: the app's own events, with the
    thinking an app from before the transcript views has no type for. */
export type PaneOutput =
  | Exclude<AgentOutput, { kind: "assistant" | "text_delta" }>
  | { kind: "text_delta"; messageId: string; index: number; text: string; parentToolUseId?: string | null }
  | { kind: "thinking_delta"; messageId: string; index: number; text: string; parentToolUseId?: string | null }
  | { kind: "assistant"; messageId: string; turn: number; blocks: PaneBlock[]; parentToolUseId: string | null };

// --- The session popover's MCP servers (SpecDriven after 0.1.286) ----------
//
// The popover lists a session's MCP servers and acts on them: the app asks
// `AgentSession.mcpServers` for the list and `setMcpServerEnabled`,
// `reconnectMcpServer` and `authenticateMcpServer` for its switch and its
// buttons, when `capabilities.mcpServers` says they are there. An older app
// knows none of it and never asks.

export type McpServerStatus = "connected" | "connecting" | "needs-auth" | "failed" | "disabled";

export interface ChatMcpServer {
  /** The server's name as the agent lists it; what the actions take. */
  name: string;
  status: McpServerStatus;
  /** Where it is configured: "project", "user", "local", "claude.ai", "SpecDriven". */
  source?: string;
  /** Why it failed. */
  error?: string;
  /** How many tools it gives, once connected. */
  tools?: number;
  canToggle: boolean;
  canAuthenticate: boolean;
}

/** A sign-in the agent started: the page the app opens in the browser. */
export interface McpSignIn {
  url?: string;
}

// --- MCP servers before a session (SpecDriven after 0.1.300) ----------------
//
// The pane's "MCP servers…" dialog asks the agent itself, with no session
// running, for the servers a session started in a folder would get: the app
// calls `AgentProvider.mcp` when `capabilities.mcpManage` says it is there —
// list, act (the popover's four actions), add and remove, and release once
// the dialog is shut. An older app knows none of it and never asks.

export type McpServerAction = "enable" | "disable" | "reconnect" | "authenticate";

/** Where a server is kept: for this folder only, for every folder of the
    user, or in the file the repo shares (.mcp.json). */
export type McpScope = "local" | "user" | "project";

export type McpTransport = "stdio" | "http" | "sse";

export interface McpManageCapability {
  scopes: readonly McpScope[];
  transports: readonly McpTransport[];
}

/** One tool of a server: its own name, and what its definition takes of
    the context window — from a session's start, or only once loaded. */
export interface McpToolInfo {
  name: string;
  description?: string;
  tokens?: number;
  loaded?: boolean;
}

/** A server as the dialog shows it. Never a secret: the environment and
    the headers are given by name only. */
export interface McpServerDetail extends ChatMcpServer {
  /** Where it is kept, when that is a place it can be deleted from. */
  scope?: McpScope;
  transport?: string;
  command?: string;
  args?: string[];
  url?: string;
  envNames?: string[];
  headerNames?: string[];
  serverName?: string;
  version?: string;
  toolList?: McpToolInfo[];
  context?: { loaded: number; deferred: number };
  canDelete: boolean;
}

/** A server the dialog's form asks to add; the app has checked it. */
export interface McpServerDraft {
  name: string;
  scope: McpScope;
  transport: McpTransport;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  url?: string;
  headers?: Record<string, string>;
}

export interface AgentMcpList {
  servers: McpServerDetail[];
  contextWindow?: number;
}

/** The folder the dialog is about, and the servers the app would hand a session there. */
export interface AgentMcpContext {
  cwd: string;
  dataRepo: string | null;
  mcpServers?: AgentMcpServer[];
}

export interface AgentMcpAdmin {
  list(ctx: AgentMcpContext): Promise<AgentMcpList>;
  act(ctx: AgentMcpContext, name: string, action: McpServerAction): Promise<McpSignIn | void>;
  add(ctx: AgentMcpContext, draft: McpServerDraft): Promise<void>;
  remove(ctx: AgentMcpContext, name: string, scope: McpScope): Promise<void>;
  release?(ctx: AgentMcpContext): void | Promise<void>;
}
