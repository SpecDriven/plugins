// Which task an activity was work on, as a language model sees it: the
// model is shown the tasks (name, project, the start of their text) and a
// handful of activities (app, window title, time), and answers, for each
// activity, the one task it relates to or none — with a few words on why.
//
// The answer is held to a JSON schema whose only allowed values are the
// tasks and activities that were shown, so the model cannot name a task
// that is not there. It is asked for its reason before its choice, so the
// choice follows from what it noticed in the title rather than the other
// way round. Activities go a few at a time: a local model's context is
// small, and a step that fails loses little.
//
// Pure but for the one call it is handed: the prompt, the schema and the
// reading of the answer are tested without a model.

import { formatDuration } from "../shared";
import { activityKey, type Activity } from "./activities";
import type { ChatMessage, JsonRequest } from "./lmstudio";
import type { TaskInfo } from "./tasks";

/** Activities per call to the model. */
export const BATCH_SIZE = 12;
/** The most tasks a prompt lists: open ones first, then done ones, in the Tasks tab's order. */
export const MAX_TASKS = 80;
/** Characters the tasks' names and texts may take together; their texts are cut to fit. */
const TASK_TEXT_BUDGET = 6000;
const MAX_EXCERPT = 200;
const MAX_TITLE = 160;
/** Links the person made by hand that day, shown to the model as examples to follow. */
export const MAX_EXAMPLES = 8;
const MAX_REASON = 200;

const NONE = "none";

/** What the model decided for one activity. */
export interface Decision {
  /** The task's file, or null for none. */
  task: string | null;
  reason?: string;
}

export interface Example {
  activity: Pick<Activity, "app" | "title">;
  /** The task's file, or null when the person said it was no task. */
  task: string | null;
}

export interface Prompt {
  request: Omit<JsonRequest, "model">;
  /** The prompt's ids back to what they stand for. */
  activities: Map<string, Activity>;
  tasks: Map<string, TaskInfo>;
}

/** The tasks a prompt lists: every open one before any done one, the Tasks tab's order within each. */
export function tasksForPrompt(tasks: TaskInfo[]): TaskInfo[] {
  return [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)].slice(0, MAX_TASKS);
}

const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

const SYSTEM = [
  "You work out which task a person was working on from what was on their screen.",
  "You are given their tasks and a list of activities: the app that was in front, its window title, and how long it was there that day.",
  "For each activity, decide which one task it was most likely work on.",
  "",
  "How to decide:",
  "- Look for a relationship between the window title and a task: the same project, repository, file, document, ticket number, site, person or subject.",
  "- Reading about something a task's name or text mentions is work on that task: documentation, a search or an article about a tool, library, API or product the task names.",
  "- An app alone is not a relationship. A browser, an editor or a terminal belongs to a task only when its title points at that task.",
  `- Answer "${NONE}" when nothing in the activity points at a task: general browsing, chat, mail, music, system windows, an empty title. A wrong link is worse than no link.`,
  "- A done task can still be the answer: it may have been finished that day.",
  "- Give your reason first, in at most 12 words: what in the title relates to the task's subject. Write it for the person, in the task's own words; never mention an id like T1 or A1. Then the task.",
  "Answer every activity exactly once.",
].join("\n");

function taskLine(id: string, task: TaskInfo, excerpt: number): string {
  const tags = [task.project ? `project: ${task.project}` : "", task.done ? "done" : ""].filter(Boolean).join(", ");
  const text = excerpt > 0 && task.excerpt ? ` — ${clip(task.excerpt, excerpt)}` : "";
  return `${id}: ${task.name}${tags ? ` (${tags})` : ""}${text}`;
}

const activityLine = (a: Pick<Activity, "app" | "title">) => `${a.app} | ${a.title ? clip(a.title, MAX_TITLE) : "(no title)"}`;

/**
 * The prompt for a handful of activities, and the schema its answer is held
 * to. Tasks and activities are named by short ids (`T3`, `A7`): fewer
 * tokens than file names, and the only values the schema allows.
 */
export function buildPrompt(tasks: TaskInfo[], batch: Activity[], examples: Example[] = []): Prompt {
  const listed = tasksForPrompt(tasks);
  const taskIds = new Map(listed.map((task, i) => [`T${i + 1}`, task]));
  const activityIds = new Map(batch.map((activity, i) => [`A${i + 1}`, activity]));
  const idOfTask = new Map([...taskIds].map(([id, task]) => [task.fileName, id]));

  // The tasks' texts share what room their names leave.
  const names = listed.reduce((sum, t) => sum + t.name.length + (t.project?.length ?? 0) + 12, 0);
  const excerpt = Math.max(0, Math.min(MAX_EXCERPT, Math.floor((TASK_TEXT_BUDGET - names) / Math.max(1, listed.length))));

  const shown = examples
    .filter((e) => e.task === null || idOfTask.has(e.task))
    .slice(0, MAX_EXAMPLES)
    .map((e) => `${activityLine(e.activity)} -> ${e.task === null ? NONE : idOfTask.get(e.task)}`);

  const user = [
    "Tasks:",
    ...[...taskIds].map(([id, task]) => taskLine(id, task, excerpt < 24 ? 0 : excerpt)),
    "",
    ...(shown.length
      ? ["The person already linked these activities themselves. Follow their lead for similar ones:", ...shown, ""]
      : []),
    "Activities (app | window title | time that day):",
    ...[...activityIds].map(([id, a]) => `${id}: ${activityLine(a)} | ${formatDuration(a.seconds)}`),
  ].join("\n");

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ];
  const schema = {
    type: "object",
    properties: {
      links: {
        type: "array",
        minItems: batch.length,
        maxItems: batch.length,
        items: {
          type: "object",
          properties: {
            activity: { type: "string", enum: [...activityIds.keys()] },
            reason: { type: "string" },
            task: { type: "string", enum: [...taskIds.keys(), NONE] },
          },
          required: ["activity", "reason", "task"],
          additionalProperties: false,
        },
      },
    },
    required: ["links"],
    additionalProperties: false,
  };
  return {
    request: { messages, schemaName: "activity_task_links", schema, maxTokens: 90 * batch.length + 200 },
    activities: activityIds,
    tasks: taskIds,
  };
}

/**
 * A reason as the person reads it: on one line, and with any id the model
 * used after all (`T3`, `A7`) put back as what it stands for — the ids mean
 * nothing outside the prompt.
 */
function plainReason(prompt: Prompt, reason: string): string {
  return reason
    .replace(/\b([TA])(\d+)\b/g, (id: string) => {
      const task = prompt.tasks.get(id);
      if (task) return `“${task.name}”`;
      const activity = prompt.activities.get(id);
      return activity ? `“${activity.title || activity.app}”` : id;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * What the model's answer decides, by activity key. Only what the prompt
 * showed counts: an id it did not hold is skipped, as is a second answer
 * for the same activity. An activity the model left out is decided as no
 * task — so every step settles its whole batch and the next one moves on.
 */
export function readAnswer(prompt: Prompt, answer: unknown): Map<string, Decision> {
  const decisions = new Map<string, Decision>();
  const links = (answer as { links?: unknown } | null)?.links;
  for (const raw of Array.isArray(links) ? links : []) {
    const link = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const activity = typeof link.activity === "string" ? prompt.activities.get(link.activity.trim()) : undefined;
    if (!activity) continue;
    const key = activityKey(activity);
    if (decisions.has(key)) continue;
    const id = typeof link.task === "string" ? link.task.trim() : "";
    const task = prompt.tasks.get(id);
    const reason = typeof link.reason === "string" ? clip(plainReason(prompt, link.reason), MAX_REASON) : "";
    // A task the prompt did not list is no decision for a task: no link.
    decisions.set(key, { task: task ? task.fileName : null, ...(reason && (task || id === NONE) ? { reason } : {}) });
  }
  for (const activity of prompt.activities.values()) {
    const key = activityKey(activity);
    if (!decisions.has(key)) decisions.set(key, { task: null });
  }
  return decisions;
}

/** One step: ask the model about a batch and read what it decided. */
export async function inferBatch(
  ask: (request: Omit<JsonRequest, "model">) => Promise<unknown>,
  tasks: TaskInfo[],
  batch: Activity[],
  examples: Example[] = [],
): Promise<Map<string, Decision>> {
  const prompt = buildPrompt(tasks, batch, examples);
  return readAnswer(prompt, await ask(prompt.request));
}
