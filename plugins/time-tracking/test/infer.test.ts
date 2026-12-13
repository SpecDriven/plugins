// How the model is asked which task an activity was work on, and how its
// answer is read (src/server/infer.ts, src/server/lmstudio.ts) — without a
// model: the prompt, the schema, and what a good or a careless answer
// decides.

import { expect, test } from "bun:test";
import type { Activity } from "../src/server/activities";
import { activityKey } from "../src/server/activities";
import { UpstreamError } from "../src/server/http";
import { BATCH_SIZE, MAX_TASKS, buildPrompt, inferBatch, readAnswer, tasksForPrompt } from "../src/server/infer";
import { chooseModel, jsonIn, lmJson, lmModels } from "../src/server/lmstudio";
import { taskExcerpt, type TaskInfo } from "../src/server/tasks";
import { fakeLmStudio } from "./fakes";

const TASKS: TaskInfo[] = [
  { fileName: "tasks/rate-limit.md", name: "Wait when Jira rate limits", excerpt: "When Jira answers 429, wait once and retry." },
  { fileName: "tasks/website/pricing.md", name: "Pricing page copy", project: "Website relaunch", excerpt: "Three tiers and an FAQ." },
  { fileName: "tasks/expenses.md", name: "File expenses", done: true, excerpt: "" },
];

const ACTIVITIES: Activity[] = [
  { app: "Code", title: "jiraPace.test.ts — plugins", seconds: 4200 },
  { app: "Chrome", title: "Pricing (draft) - Google Docs", seconds: 1500 },
  { app: "Spotify", title: "", seconds: 700 },
];

const key = (i: number) => activityKey(ACTIVITIES[i]!);

test("the prompt lists the tasks and the activities under short ids", () => {
  const { request, tasks, activities } = buildPrompt(TASKS, ACTIVITIES);
  const [system, user] = request.messages;
  expect(system!.role).toBe("system");
  expect(system!.content).toContain("An app alone is not a relationship.");
  expect(system!.content).toContain("Reading about something a task's name or text mentions is work on that task");
  expect(system!.content).toContain("never mention an id like T1 or A1");
  expect(system!.content).toContain('Answer "none" when nothing in the activity points at a task');
  expect(user!.content).toBe(
    [
      "Tasks:",
      "T1: Wait when Jira rate limits — When Jira answers 429, wait once and retry.",
      "T2: Pricing page copy (project: Website relaunch) — Three tiers and an FAQ.",
      "T3: File expenses (done)",
      "",
      "Activities (app | window title | time that day):",
      "A1: Code | jiraPace.test.ts — plugins | 1h 10m",
      "A2: Chrome | Pricing (draft) - Google Docs | 25m",
      "A3: Spotify | (no title) | 12m",
    ].join("\n"),
  );
  expect([...tasks].map(([id, t]) => [id, t.fileName])).toEqual([
    ["T1", "tasks/rate-limit.md"],
    ["T2", "tasks/website/pricing.md"],
    ["T3", "tasks/expenses.md"],
  ]);
  expect([...activities.keys()]).toEqual(["A1", "A2", "A3"]);
});

test("the answer is held to the tasks and activities shown, reason before task", () => {
  const { request } = buildPrompt(TASKS, ACTIVITIES);
  expect(request.schemaName).toBe("activity_task_links");
  const links = (request.schema.properties as { links: Record<string, unknown> }).links;
  expect(links.minItems).toBe(3);
  expect(links.maxItems).toBe(3);
  const item = links.items as { properties: Record<string, { enum?: string[] }>; required: string[] };
  expect(Object.keys(item.properties)).toEqual(["activity", "reason", "task"]);
  expect(item.properties.activity!.enum).toEqual(["A1", "A2", "A3"]);
  expect(item.properties.task!.enum).toEqual(["T1", "T2", "T3", "none"]);
  expect(item.required).toEqual(["activity", "reason", "task"]);
  expect(request.maxTokens).toBeGreaterThan(3 * 60);
});

test("open tasks come before done ones, and a long list is cut after them", () => {
  const many: TaskInfo[] = Array.from({ length: MAX_TASKS + 10 }, (_, i) => ({
    fileName: `tasks/t${i}.md`,
    name: `Task ${i}`,
    excerpt: "x".repeat(300),
    ...(i % 2 === 0 ? { done: true } : {}),
  }));
  const listed = tasksForPrompt(many);
  expect(listed).toHaveLength(MAX_TASKS);
  expect(listed.slice(0, 45).every((t) => !t.done)).toBe(true);
  expect(listed.slice(45).every((t) => t.done)).toBe(true);
  // The tasks' texts share the room their names leave, so a long list stays within a small model's context.
  const { request } = buildPrompt(many, ACTIVITIES);
  expect(request.messages[1]!.content.length).toBeLessThan(8000);
  expect(request.messages[1]!.content).toContain("T1: Task 1 — xxx");
});

test("what the person linked by hand that day is shown to the model as its lead", () => {
  const { request } = buildPrompt(TASKS, ACTIVITIES.slice(0, 1), [
    { activity: { app: "iTerm2", title: "bun test — plugins/jira" }, task: "tasks/rate-limit.md" },
    { activity: { app: "Slack", title: "general" }, task: null },
    { activity: { app: "Notes", title: "old" }, task: "tasks/gone.md" },
  ]);
  const user = request.messages[1]!.content;
  expect(user).toContain("The person already linked these activities themselves. Follow their lead for similar ones:");
  expect(user).toContain("iTerm2 | bun test — plugins/jira -> T1");
  expect(user).toContain("Slack | general -> none");
  // A link to a task that is no longer listed teaches nothing.
  expect(user).not.toContain("Notes | old");
  expect(buildPrompt(TASKS, ACTIVITIES).request.messages[1]!.content).not.toContain("already linked");
});

test("a good answer decides each activity: a task's file, or none, with the reason", () => {
  const prompt = buildPrompt(TASKS, ACTIVITIES);
  const decisions = readAnswer(prompt, {
    links: [
      { activity: "A1", reason: "The file is the  Jira plugin's pace test", task: "T1" },
      { activity: "A2", reason: "A pricing draft, like T2", task: "T2" },
      { activity: "A3", reason: "Music", task: "none" },
    ],
  });
  expect(decisions.get(key(0))).toEqual({ task: "tasks/rate-limit.md", reason: "The file is the Jira plugin's pace test" });
  // An id the model used in its reason after all reads as what it stands for.
  expect(decisions.get(key(1))).toEqual({ task: "tasks/website/pricing.md", reason: "A pricing draft, like “Pricing page copy”" });
  expect(decisions.get(key(2))).toEqual({ task: null, reason: "Music" });
});

test("a careless answer still settles the whole batch, and never names a task that was not shown", () => {
  const prompt = buildPrompt(TASKS, ACTIVITIES);
  const decisions = readAnswer(prompt, {
    links: [
      { activity: "A1", reason: "made up", task: "T9" },
      { activity: "A1", reason: "second thoughts", task: "T2" },
      { activity: "A7", reason: "no such activity", task: "T1" },
      { activity: "A2", task: "T2" },
      "junk",
    ],
  });
  expect(decisions.size).toBe(3);
  // A task that is not on the list is no link, and its reason is not kept; the first answer for an activity stands.
  expect(decisions.get(key(0))).toEqual({ task: null });
  expect(decisions.get(key(1))).toEqual({ task: "tasks/website/pricing.md" });
  // An activity the model left out is decided as no task, so the next step moves on.
  expect(decisions.get(key(2))).toEqual({ task: null });
  for (const answer of [null, {}, { links: "none" }, []]) {
    expect([...readAnswer(prompt, answer).values()]).toEqual([{ task: null }, { task: null }, { task: null }]);
  }
});

test("one step asks about its batch and reads what was decided", async () => {
  const asked: unknown[] = [];
  const decisions = await inferBatch(
    async (request) => {
      asked.push(request);
      return { links: [{ activity: "A1", reason: "Jira", task: "T1" }] };
    },
    TASKS,
    ACTIVITIES.slice(0, 1),
  );
  expect(asked).toHaveLength(1);
  expect([...decisions]).toEqual([[key(0), { task: "tasks/rate-limit.md", reason: "Jira" }]]);
  expect(BATCH_SIZE).toBeGreaterThan(1);
});

test("a task's text for the model is its body on one line, without the heading and the lines under it", () => {
  const markdown = [
    "# Wait when Jira rate limits",
    "",
    "**Assigned:** David",
    "**Estimate:** 1h 30m",
    "**Status:** Done",
    "",
    "When Jira answers `429` with [Retry-After](https://example.com/doc), the import",
    "should **wait once**.",
    "",
    "![shot](img/a.png)",
    "- then retry",
  ].join("\n");
  expect(taskExcerpt(markdown)).toBe("When Jira answers 429 with Retry-After, the import should wait once. - then retry");
  expect(taskExcerpt("# Only a name\n")).toBe("");
  const long = taskExcerpt(`# T\n\n${"word ".repeat(100)}`, 50);
  expect(long.length).toBeLessThanOrEqual(51);
  expect(long.endsWith("word…")).toBe(true);
});

test("the JSON a model wrote is read through whatever it put around it", () => {
  expect(jsonIn('{"links":[]}')).toEqual({ links: [] });
  expect(jsonIn('<think>\nlet me see {x}\n</think>\n{"links":[]}')).toEqual({ links: [] });
  expect(jsonIn('```json\n{"links":[{"activity":"A1"}]}\n```')).toEqual({ links: [{ activity: "A1" }] });
  expect(() => jsonIn("I cannot say.")).toThrow("The model's answer was not JSON.");
  expect(() => jsonIn('{"links":[')).toThrow(UpstreamError);
});

test("LM Studio's chat models are listed, loaded ones first, and the one asked is Settings' or the first", async () => {
  const lm = fakeLmStudio();
  try {
    const models = await lmModels(lm.url);
    expect(models).toEqual([
      { id: "loaded-model", loaded: true },
      { id: "small-model", loaded: false },
    ]);
    expect(chooseModel(models, "")).toBe("loaded-model");
    expect(chooseModel(models, "small-model")).toBe("small-model");
    expect(chooseModel([], "")).toBeNull();
  } finally {
    lm.stop();
  }
});

test("the model is asked through the OpenAI-compatible route, held to the schema", async () => {
  const lm = fakeLmStudio(() => ({ links: [{ activity: "A1", reason: "r", task: "none" }] }));
  try {
    const { request } = buildPrompt(TASKS, ACTIVITIES.slice(0, 1));
    expect(await lmJson(lm.url, { ...request, model: "loaded-model" })).toEqual({ links: [{ activity: "A1", reason: "r", task: "none" }] });
    const sent = lm.chats[0]!;
    expect(sent.model).toBe("loaded-model");
    expect(sent.messages).toEqual(request.messages);
    expect(sent.response_format).toEqual({
      type: "json_schema",
      json_schema: { name: "activity_task_links", strict: true, schema: request.schema },
    });
    expect([sent.temperature, sent.stream, sent.max_tokens]).toEqual([0, false, request.maxTokens]);

    // What LM Studio refuses is said in its own words.
    lm.failNext = { status: 400, body: { error: { message: "No models loaded. Please load a model." } } };
    await expect(lmJson(lm.url, { ...request, model: "x" })).rejects.toThrow("LM Studio answered 400: No models loaded. Please load a model.");
    lm.answer = () => "  ";
    await expect(lmJson(lm.url, { ...request, model: "x" })).rejects.toThrow("LM Studio answered without any text. Is x a chat model?");
    lm.answer = () => "Sure! Here you go.";
    await expect(lmJson(lm.url, { ...request, model: "x" })).rejects.toThrow("The model's answer was not JSON.");
  } finally {
    lm.stop();
  }
});
