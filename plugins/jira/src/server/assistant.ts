// The Jira pane's chat (specs/jira-integration/jira-pane.feature.md "The
// chat shows views, never writes", "A proposed worklog is written only when
// confirmed"): a message goes to the model with the tools below, and each
// tool the model asks for is answered by the plugin reading the site's
// server itself — a view goes in the pane, and the model is told in a few
// lines what the view holds. No tool writes: the three that propose a
// worklog put a card in the pane, and the write waits for the user. A model
// that keeps asking for tools is stopped after MOST_ROUNDS.

import { randomUUID } from "node:crypto";
import type { PluginSettings } from "@specdriven/host";
import { dayOf, sayDuration } from "../pane/duration";
import type { Block, ChatEvent, IssueBlock, IssueRow, IssuesBlock, ThreadItem } from "../pane/protocol";
import { failure } from "./blocks";
import { modelMessages, remember } from "./conversation";
import { JiraError } from "./errors";
import { signedInAs } from "./hours";
import { accessTo, clientFor } from "./llm/models";
import { LlmError, type LlmMessage, type LlmTool, type ToolCall } from "./llm/types";
import { worklogDay } from "./mcpHours";
import { listMcpServers } from "./mcpServers";
import { listMine, openIssue, propose, search } from "./pane";

/** The most rounds of tools one message gets. */
export const MOST_ROUNDS = 6;

const SITE = { type: "string", description: "The Jira site's url. Leave out when there is only one site." };
const KEY = { type: "string", description: "The issue's key, like ABC-12." };
const TIME = { type: "string", description: "The time worked, in hours and minutes: 1h 30m, 45m, 2h. Never days or weeks." };
const DATE = { type: "string", description: "The day the work was done, as yyyy-mm-dd. Leave out for today." };
const COMMENT = { type: "string", description: "What was done, in the user's words. Leave out when they gave none." };
const WORKLOG = { type: "string", description: "The worklog's id, from show_issue." };
const object = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required });

/** The tools the model is offered. None writes to Jira. */
export const TOOLS: LlmTool[] = [
  { name: "show_my_issues", description: "Show the user their open issues, each with the hours logged on it.", parameters: object({ site: SITE }) },
  {
    name: "find_issues",
    description: "Show the user the issues a JQL query finds, each with the hours logged on it.",
    parameters: object({ jql: { type: "string", description: "A Jira JQL query." }, title: { type: "string", description: "A few words to title the list with." }, site: SITE }, ["jql"]),
  },
  {
    name: "show_issue",
    description: "Show the user one issue: its logged hours, its sub-tasks' and its worklogs with their ids.",
    parameters: object({ key: KEY, site: SITE }, ["key"]),
  },
  {
    name: "propose_worklog",
    description: "Propose logging time on an issue. The user sees a card and decides; nothing is written by this tool.",
    parameters: object({ key: KEY, time: TIME, date: DATE, comment: COMMENT, site: SITE }, ["key", "time"]),
  },
  {
    name: "propose_worklog_edit",
    description: "Propose changing one of the user's own worklogs. Give only what changes. The user sees a card and decides; nothing is written by this tool.",
    parameters: object({ key: KEY, worklog_id: WORKLOG, time: TIME, date: DATE, comment: COMMENT, site: SITE }, ["key", "worklog_id"]),
  },
  {
    name: "propose_worklog_delete",
    description: "Propose deleting one of the user's own worklogs. The user sees a card and decides; nothing is written by this tool.",
    parameters: object({ key: KEY, worklog_id: WORKLOG, site: SITE }, ["key", "worklog_id"]),
  },
];

/** What the model is told of itself and of the pane. */
export async function systemPrompt(settings: PluginSettings, now = new Date()): Promise<string> {
  const sites = (await listMcpServers(settings)).map((s) => {
    const who = signedInAs(s.url);
    return `- ${s.site}${who ? ` (signed in as ${who})` : ""}`;
  });
  return [
    "You are the assistant in the Jira pane of SpecDriven. The user tracks the time they work on Jira issues here.",
    "You act through tools. Each tool puts a view in the pane that the user sees in full, and tells you briefly what it shows.",
    "After a view is shown, add one or two sentences at most; never repeat a view's rows or numbers as a list.",
    "Every number of hours you mention must come from a tool's answer. If you do not have it, show the issue first.",
    "You cannot write to Jira. To log, change or delete time, call the matching propose tool once: the user gets a card and presses its button themself. Never say that time was logged, changed or deleted; say the card is ready.",
    "To change or delete a worklog you need its id: call show_issue first when you do not have it.",
    "If an issue's key or the time is unclear, ask before proposing.",
    `Today is ${dayOf(now)}, ${now.toLocaleDateString("en-US", { weekday: "long" })}.`,
    sites.length > 0 ? `Jira sites:\n${sites.join("\n")}` : "No Jira site is set up yet: tell the user to add one under Settings → Jira.",
  ].join("\n");
}

const hours = (seconds: number | null) => (seconds === null ? "not given" : sayDuration(seconds));
const rowLine = (r: IssueRow) => `${r.key} | ${r.status || "?"} | logged ${hours(r.totalSeconds ?? r.spentSeconds)} | ${r.summary}`;

/** A view as the model is told of it. */
function digest(block: IssuesBlock | IssueBlock): string {
  if (block.kind === "issues") {
    if (block.issues.length === 0) return `Shown: "${block.title}" on ${block.site} — no issues.`;
    return `Shown: "${block.title}" on ${block.site}, ${block.issues.length} issues:\n${block.issues.map(rowLine).join("\n")}`;
  }
  const { issue, worklogs } = block;
  const lines = [
    `Shown: ${issue.key} "${issue.summary}" (${issue.status || "?"}) on ${block.site}.`,
    `Logged in all, with sub-tasks: ${hours(issue.totalSeconds)}. On the issue itself: ${hours(issue.spentSeconds)}.`,
    ...issue.subtasks.map((s) => `Sub-task ${rowLine(s)}`),
  ];
  if (worklogs === null) lines.push("Worklogs: this site's server has no tool that lists them.");
  else if (worklogs.length === 0) lines.push("Worklogs: none.");
  else {
    lines.push("Worklogs (id | day | time | who | comment):");
    for (const w of worklogs.slice(0, 40)) {
      lines.push(`${w.id} | ${worklogDay(w) || "?"} | ${sayDuration(w.seconds)} | ${w.author || "?"}${w.mine ? " (the user)" : ""} | ${w.comment.slice(0, 80)}`);
    }
  }
  return lines.join("\n");
}

const text = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);

/** Answer one tool the model asked for: the views for the pane, and what the model is told. */
export async function runTool(settings: PluginSettings, call: ToolCall): Promise<{ blocks: Block[]; said: string }> {
  if (call.bad) return { blocks: [], said: `Not done: ${call.bad}` };
  const a = call.args;
  const site = text(a.site);
  try {
    switch (call.name) {
      case "show_my_issues": {
        const block = await listMine(settings, site);
        return { blocks: [block], said: digest(block) };
      }
      case "find_issues": {
        const jql = text(a.jql);
        if (!jql) return { blocks: [], said: "Not done: jql is missing." };
        const block = await search(settings, jql, text(a.title)?.slice(0, 80) ?? jql.slice(0, 80), site);
        return { blocks: [block], said: digest(block) };
      }
      case "show_issue": {
        const block = await openIssue(settings, a.key, site);
        return { blocks: [block], said: digest(block) };
      }
      case "propose_worklog":
      case "propose_worklog_edit":
      case "propose_worklog_delete": {
        const action = call.name === "propose_worklog" ? "add" : call.name === "propose_worklog_edit" ? "edit" : "delete";
        const block = await propose(settings, { action, site, key: a.key, worklogId: a.worklog_id, time: a.time, date: a.date, comment: a.comment });
        const what = action === "delete" ? `delete the worklog of ${block.draft.time}` : `${action === "add" ? "log" : "change the worklog to"} ${block.draft.time} for ${block.draft.date}`;
        const bare = block.noComment ? " This site's server takes no comment with a worklog, so the card has none." : "";
        return { blocks: [block], said: `A card is shown to the user: ${what} on ${block.draft.key}.${bare} Nothing is written until they press its button; do not say it was done.` };
      }
      default:
        return { blocks: [], said: `Not done: there is no tool named ${call.name}.` };
    }
  } catch (e) {
    // What Jira or the plugin refused goes to the model, which says it or tries otherwise.
    if (e instanceof JiraError) return { blocks: [], said: `Not done: ${e.message}` };
    throw e;
  }
}

const item = {
  user: (said: string): ThreadItem => ({ kind: "user", id: randomUUID(), text: said }),
  block: (block: Block): ThreadItem => ({ kind: "block", id: randomUUID(), block }),
  error: (e: unknown): ThreadItem => {
    const { body } = failure(e);
    const details = e instanceof LlmError ? e.details : body.details;
    return { kind: "error", id: randomUUID(), text: body.error, ...(details ? { details } : {}) };
  },
};

/**
 * One message from the chat field: the model's answer, sent as it happens.
 * What the thread gained is kept when the answer ends — or is stopped, in
 * which case a round of tools not yet answered in full is left out of what
 * the model reads next.
 */
export async function chat(
  settings: PluginSettings,
  said: string,
  modelId: string,
  send: (event: ChatEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const items: ThreadItem[] = [];
  const messages: LlmMessage[] = [];
  const show = (next: ThreadItem) => {
    items.push(next);
    send({ type: "item", item: next });
  };
  show(item.user(said));
  messages.push({ role: "user", text: said });
  try {
    const access = await accessTo(settings, modelId);
    if (!access) throw new LlmError("That model is no longer saved — pick another in the chat field.", 404);
    const client = clientFor(access);
    const system = await systemPrompt(settings);
    const history = await modelMessages();
    for (let round = 0; ; round++) {
      let words: Extract<ThreadItem, { kind: "text" }> | null = null;
      let turn: Extract<LlmMessage, { role: "assistant" }> | null = null;
      for await (const event of client.turn({ system, messages: [...history, ...messages], tools: TOOLS, signal })) {
        if (event.type === "done") {
          turn = event.message;
          continue;
        }
        if (!words) {
          words = { kind: "text", id: randomUUID(), text: "" };
          show(words);
        }
        words.text += event.delta;
        send({ type: "text", id: words.id, delta: event.delta });
      }
      if (!turn) throw new LlmError("The model's server ended its answer without one.", 502);
      if (turn.calls.length === 0) {
        messages.push(turn);
        break;
      }
      if (round === MOST_ROUNDS) {
        // What it said stays; the tools it still asked for are not run.
        messages.push({ ...turn, calls: [], raw: undefined });
        show(item.error(new LlmError(`The model kept asking for views — stopped after ${MOST_ROUNDS} rounds. Ask again, more narrowly.`, 508)));
        break;
      }
      const answers: LlmMessage[] = [];
      for (const call of turn.calls) {
        send({ type: "working", tool: call.name });
        const { blocks, said: told } = await runTool(settings, call);
        if (signal?.aborted) throw signal.reason;
        for (const block of blocks) show(item.block(block));
        answers.push({ role: "tool", callId: call.id, name: call.name, text: told });
      }
      messages.push(turn, ...answers);
    }
  } catch (e) {
    if (!signal?.aborted) show(item.error(e));
  }
  // Nothing the model wrote stays unanswered in what it reads next: a turn's words with no text are dropped.
  await remember(
    items.filter((i) => i.kind !== "text" || i.text.trim() !== ""),
    messages,
  );
  send({ type: "done" });
}
