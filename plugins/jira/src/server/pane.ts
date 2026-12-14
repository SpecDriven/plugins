// What the Jira pane does, whoever asked — a button of the pane or the
// model in its chat (specs/jira-integration/jira-pane.feature.md): the
// user's open issues, an issue with its hours, a worklog added, changed or
// deleted, and a worklog proposed, which is written only when the user
// confirms it ("A proposed worklog is written only when confirmed"). What
// is typed — a time, a day, an issue's key — is read here before the
// site's server is asked.

import { randomUUID } from "node:crypto";
import { isJiraIssueKey, sameJiraBase, type PluginSettings } from "@specdriven/host";
import { readDay, readDuration, sayDuration } from "../pane/duration";
import { BLOCK_VERSION, type IssueBlock, type IssuesBlock, type ProposalBlock, type WorklogDraft } from "../pane/protocol";
import { issueBlock, issuesBlock } from "./blocks";
import { blockOf, replaceBlock } from "./conversation";
import { JiraError } from "./errors";
import { addWorklog, changeWorklog, findIssues, myOpenIssues, readIssue, removeWorklog } from "./hours";
import { worklogDay, type WorklogEntry } from "./mcpHours";
import { listMcpServers, type McpServer } from "./mcpServers";

/** The server of a site; of the only site when none is named. */
export async function serverOf(settings: PluginSettings, site?: string): Promise<McpServer> {
  const servers = await listMcpServers(settings);
  if (servers.length === 0) throw new JiraError("No Jira site is set up — add one under Settings → Jira.", 404);
  if (!site) {
    if (servers.length === 1) return servers[0]!;
    throw new JiraError(`Which Jira site? There are ${servers.length}: ${servers.map((s) => s.site).join(", ")}.`, 400);
  }
  const server = servers.find((s) => sameJiraBase(s.site, site));
  if (!server) throw new JiraError(`${site} is not a Jira site set up under Settings → Jira.`, 404);
  return server;
}

/** An issue's key as typed, in Jira's capitals. */
export function readKey(typed: unknown): string {
  const key = typeof typed === "string" ? typed.trim().toUpperCase() : "";
  if (!isJiraIssueKey(key)) throw new JiraError(`"${typeof typed === "string" ? typed : ""}" is not an issue's key — one looks like ABC-12.`, 400);
  return key;
}

const words = (value: unknown, most: number): string => (typeof value === "string" ? value.trim().slice(0, most) : "");

/** A worklog as typed, read: "Time is typed as hours and minutes". */
export function readEntry(typed: { time?: unknown; date?: unknown; comment?: unknown }): WorklogEntry {
  const time = readDuration(words(typed.time, 40));
  if (!time.ok) throw new JiraError(time.error, 400);
  const day = readDay(words(typed.date, 20), new Date());
  if (!day.ok) throw new JiraError(day.error, 400);
  return { seconds: time.value, day: day.value, comment: words(typed.comment, 2000) };
}

export const listMine = async (settings: PluginSettings, site?: string): Promise<IssuesBlock> => {
  const server = await serverOf(settings, site);
  return issuesBlock(server.site, "My open issues", await myOpenIssues(server));
};

export const search = async (settings: PluginSettings, jql: string, title: string, site?: string): Promise<IssuesBlock> => {
  const server = await serverOf(settings, site);
  return issuesBlock(server.site, title, await findIssues(server, jql));
};

export const openIssue = async (settings: PluginSettings, key: unknown, site?: string): Promise<IssueBlock> => {
  const server = await serverOf(settings, site);
  return issueBlock(server.site, await readIssue(server, readKey(key)));
};

/** Add a worklog, or change the one a draft names; the issue as it is after. */
export async function logWork(settings: PluginSettings, draft: Partial<WorklogDraft>): Promise<IssueBlock> {
  const server = await serverOf(settings, draft.site);
  const key = readKey(draft.key);
  const entry = readEntry(draft);
  const view = draft.worklogId ? await changeWorklog(server, key, String(draft.worklogId), entry) : await addWorklog(server, key, entry);
  return issueBlock(server.site, view);
}

export async function deleteWork(settings: PluginSettings, draft: Partial<WorklogDraft>): Promise<IssueBlock> {
  const server = await serverOf(settings, draft.site);
  if (!draft.worklogId) throw new JiraError("Which worklog? Its id is missing.", 400);
  return issueBlock(server.site, await removeWorklog(server, readKey(draft.key), String(draft.worklogId)));
}

/** What a tool of the chat proposes. */
export interface Proposed {
  action: ProposalBlock["action"];
  site?: string;
  key: unknown;
  worklogId?: unknown;
  time?: unknown;
  date?: unknown;
  comment?: unknown;
}

/**
 * A card for a worklog the model proposed. The issue is read first — one
 * Jira does not have is refused — and for a change or a deletion the
 * worklog must be the user's own; what the model left out of a change stays
 * as the worklog has it. Nothing is written.
 */
export async function propose(settings: PluginSettings, p: Proposed): Promise<ProposalBlock> {
  const server = await serverOf(settings, p.site);
  const key = readKey(p.key);
  const view = await readIssue(server, key);
  const can = p.action === "add" ? view.can.add : p.action === "edit" ? view.can.edit : view.can.remove;
  if (!can) throw new JiraError(`${server.site} has no way to ${p.action === "add" ? "log work" : `${p.action} a worklog`} through its MCP server.`, 501);
  let was: ProposalBlock["was"];
  let worklogId: string | undefined;
  if (p.action !== "add") {
    worklogId = typeof p.worklogId === "string" || typeof p.worklogId === "number" ? String(p.worklogId) : "";
    const worklog = view.worklogs?.find((w) => w.id === worklogId);
    if (!worklog) throw new JiraError(`${key} has no worklog ${worklogId || "of that id"}.`, 404);
    if (!worklog.mine) throw new JiraError(`That worklog is ${worklog.author || "another person"}'s — only the user's own are changed or deleted.`, 403);
    was = { time: sayDuration(worklog.seconds), date: worklogDay(worklog), comment: worklog.comment };
  }
  // Where the server adds a worklog without a comment, the card proposes none.
  const noComment = p.action === "add" && view.can.comment === false;
  const typed = {
    time: words(p.time, 40) || was?.time,
    date: words(p.date, 20) || was?.date,
    comment: noComment ? "" : typeof p.comment === "string" ? p.comment : was?.comment,
  };
  const entry = p.action === "delete" ? null : readEntry(typed);
  return {
    v: BLOCK_VERSION,
    id: randomUUID(),
    asOf: new Date().toISOString(),
    kind: "proposal",
    action: p.action,
    summary: view.issue.summary,
    draft: {
      site: server.site,
      key,
      ...(worklogId ? { worklogId } : {}),
      time: entry ? sayDuration(entry.seconds) : (was?.time ?? ""),
      date: entry ? entry.day : (was?.date ?? ""),
      comment: entry ? entry.comment : (was?.comment ?? ""),
    },
    ...(was ? { was } : {}),
    ...(noComment ? { noComment } : {}),
    state: "open",
  };
}

/** A card of the thread that can still be answered. */
async function openProposal(id: string): Promise<ProposalBlock> {
  const block = await blockOf(id);
  if (block?.kind !== "proposal") throw new JiraError("That card is no longer in the conversation.", 404);
  if (block.state !== "open") throw new JiraError(`That card was already ${block.state === "done" ? "written" : block.state}.`, 409);
  return block;
}

const total = (block: IssueBlock) => (block.issue.totalSeconds === null ? "" : ` — ${sayDuration(block.issue.totalSeconds)} in all`);

/** The user pressed the card's button: write what it holds — as changed on the card — and say what was written. */
export async function confirmProposal(
  settings: PluginSettings,
  id: string,
  edits: { time?: unknown; date?: unknown; comment?: unknown },
): Promise<{ proposal: ProposalBlock; issue: IssueBlock }> {
  const card = await openProposal(id);
  const draft = {
    ...card.draft,
    ...(typeof edits.time === "string" ? { time: edits.time } : {}),
    ...(typeof edits.date === "string" ? { date: edits.date } : {}),
    ...(typeof edits.comment === "string" ? { comment: edits.comment } : {}),
  };
  let issue: IssueBlock;
  let result: string;
  if (card.action === "delete") {
    issue = await deleteWork(settings, draft);
    result = `Deleted the worklog of ${card.draft.time} on ${card.draft.key}${total(issue)}`;
  } else {
    const entry = readEntry(draft);
    issue = await logWork(settings, draft);
    draft.time = sayDuration(entry.seconds);
    draft.date = entry.day;
    result = `${card.action === "add" ? "Logged" : "Changed the worklog to"} ${draft.time} on ${card.draft.key} for ${entry.day}${total(issue)}`;
  }
  const proposal: ProposalBlock = { ...card, draft, state: "done", result };
  await replaceBlock(id, proposal);
  return { proposal, issue };
}

export async function dismissProposal(id: string): Promise<ProposalBlock> {
  const proposal: ProposalBlock = { ...(await openProposal(id)), state: "dismissed" };
  await replaceBlock(id, proposal);
  return proposal;
}
