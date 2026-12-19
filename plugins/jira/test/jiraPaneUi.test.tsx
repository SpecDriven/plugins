// The Jira plugin's browser half, for the Jira tab
// (specs/jira-integration/jira-pane.feature.md): the tab there while the
// plugin is on and not in the demo or the hosted app; the views as static
// markup — the issues with their hours, an issue with its worklogs and its
// form, a proposed worklog's card, the chat field with and without a model
// that takes tools, its picker the AI service's — and the store taking the
// chat's answer a line at a time.

import { afterEach, describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { tabs } from "@specdriven/app/src/plugins/client/loader";
import type { AiDescription, AiPick } from "@specdriven/client";
import type { Block, Can, ChangeBlock, ChatEvent, IssueBlock, IssueRow, IssuesBlock, PaneSite, ProposalBlock } from "../src/pane/protocol";
import { JiraMcp, putJiraMcpTool, type JiraMcpServer } from "../src/ui/JiraMcp";
import { JiraSettings } from "../src/ui/JiraSettings";
import { BlockView, changeProblem, draftProblem, hours } from "../src/ui/pane/Blocks";
import { Composer, MineView, ThreadItemView, abilities, followsSettings } from "../src/ui/pane/JiraPane";
import { ask, confirmProposal, loadPane, paneStore, readLines, take } from "../src/ui/pane/store";
import { mountJiraClient } from "./app";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const SITE = "https://jira.acme.com";
const ALL: Can = { list: true, read: true, add: true, edit: true, remove: true };
const stamp = { v: 1, id: "b1", asOf: "2026-12-12T10:00:00.000Z" };
const row = (key: string, more: Partial<IssueRow> = {}): IssueRow => ({ key, url: `${SITE}/browse/${key}`, summary: `Summary of ${key}`, status: "Open", type: "Story", spentSeconds: 3600, totalSeconds: 3600, ...more });
const issues: IssuesBlock = { ...stamp, kind: "issues", site: SITE, title: "My open issues", issues: [row("ABC-1", { totalSeconds: 16200 }), row("ABC-3", { spentSeconds: null, totalSeconds: null })] };
const issue = (can: Can = ALL): IssueBlock => ({
  ...stamp,
  kind: "issue",
  site: SITE,
  can,
  issue: { ...row("ABC-1", { spentSeconds: 10800, totalSeconds: 16200 }), subtasks: [row("ABC-2", { spentSeconds: 5400, totalSeconds: 5400 })] },
  worklogs: [
    { id: "101", author: "David V", mine: true, started: "2026-12-10T09:00:00.000+0100", seconds: 7200, comment: "Pricing rules" },
    { id: "102", author: "Pat Example", mine: false, started: "2026-12-09T09:00:00.000+0100", seconds: 3600, comment: "" },
  ],
});
const proposal = (more: Partial<ProposalBlock> = {}): ProposalBlock => ({
  ...stamp,
  kind: "proposal",
  action: "add",
  draft: { site: SITE, key: "ABC-3", time: "2h", date: "2026-12-11", comment: "Pairing" },
  summary: "Nothing logged yet",
  state: "open",
  ...more,
});

/**
 * A connection's capabilities, naming every need. SpecDriven 0.1.333 added
 * `anthropic` (an Anthropic API server); the floor, 0.1.332, has only `schema`
 * and `tools`, so the fixture names all three and each app takes the ones it
 * knows.
 */
type Caps = AiDescription["connections"][number]["capabilities"];
const caps = (c: { schema: boolean; tools: boolean; anthropic: boolean }): Caps => c as Caps;

/** What the AI service says of itself: an agent, which takes no tools, two servers that do, and the chat's use. */
const LOCAL = "endpoint:aaaa1111";
const REMOTE = "endpoint:bbbb2222";
const aiWith = (chat: { override?: AiPick | null; resolved?: string | null; problem?: string } = {}, servers = true): AiDescription => {
  const labels: Record<string, string> = { [LOCAL]: "qwen-coder (localhost:1234)", [REMOTE]: "claude-opus-5-5 (api.anthropic.com)" };
  const resolved = chat.resolved === undefined ? (servers ? LOCAL : null) : chat.resolved;
  return {
    connections: [
      { id: "agent:claude", label: "Claude", kind: "agent", available: true, capabilities: caps({ schema: true, tools: false, anthropic: false }), agent: "claude" },
      ...(servers
        ? [
            { id: LOCAL, label: labels[LOCAL]!, kind: "endpoint" as const, available: true, capabilities: caps({ schema: true, tools: true, anthropic: false }), remote: false },
            { id: REMOTE, label: labels[REMOTE]!, kind: "endpoint" as const, available: true, capabilities: caps({ schema: true, tools: true, anthropic: true }), remote: true },
          ]
        : []),
    ],
    endpoints: servers
      ? [
          { id: LOCAL, kind: "openai", baseUrl: "http://localhost:1234/v1", model: "qwen-coder", label: labels[LOCAL]!, hasKey: false, remote: false },
          { id: REMOTE, kind: "anthropic", baseUrl: "https://api.anthropic.com", model: "claude-opus-5-5", label: labels[REMOTE]!, hasKey: true, remote: true },
        ]
      : [],
    default: null,
    uses: [
      {
        id: "jira.chat",
        label: "Jira chat",
        needs: ["tools"],
        override: chat.override ?? null,
        resolved: resolved ? { connection: resolved, label: labels[resolved]! } : null,
        ...(chat.problem ? { problem: chat.problem } : {}),
      },
    ],
  };
};

const realFetch = globalThis.fetch;
let unmount: (() => Promise<void>) | null = null;
afterEach(async () => {
  globalThis.fetch = realFetch;
  await unmount?.();
  unmount = null;
  paneStore.reset();
});

/** Let what the plugin started on mounting — asking whether its routes are refused — finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const status = (code: number, body: unknown = {}) => (async () => Response.json(body, { status: code })) as unknown as typeof fetch;

describe("the Jira tab is the plugin's", () => {
  const tab = () => tabs.list().find((t) => t.id === "jira");

  test("there while the plugin is on, at /jira, and gone with it", async () => {
    globalThis.fetch = status(200, { items: [] });
    unmount = await mountJiraClient({ demo: false });
    // At once, so a link to /jira opens it.
    expect(tab()?.title).toBe("Jira");
    await settle();
    expect(tab()?.title).toBe("Jira");
    expect(tab()!.route.match("/jira")).toEqual({});
    expect(tab()!.route.match("/jira/x")).toBeNull();
    expect(tab()!.route.path({})).toBe("/jira");
    await unmount();
    unmount = null;
    expect(tab()).toBeUndefined();
  });

  test("Not in the demo or the hosted app", async () => {
    let asked = 0;
    globalThis.fetch = (async () => {
      asked++;
      return Response.json({ error: "Not in the hosted app" }, { status: 403 });
    }) as unknown as typeof fetch;
    unmount = await mountJiraClient({ demo: true });
    await settle();
    expect(tab()).toBeUndefined();
    // The demo is known without asking.
    expect(asked).toBe(0);
    await unmount();
    // The hosted app is known by its refusal.
    unmount = await mountJiraClient({ demo: false });
    await settle();
    expect(asked).toBe(1);
    expect(tab()).toBeUndefined();
  });
});

describe("The Jira tab lists my open issues with their logged hours", () => {
  const site: PaneSite = { base: SITE, user: "David V", can: ALL };

  test("each issue is a row with its key, summary, status and the time logged with its sub-tasks", () => {
    const markup = html(<MineView site={site} mine={{ block: issues }} />);
    expect(markup).toContain("My open issues");
    expect(markup).toContain("David V");
    expect(markup).toContain('aria-label="Show the hours of ABC-1"');
    expect(markup).toContain("Summary of ABC-1");
    expect(markup).toMatch(/<td class="jira-num">4h 30m<\/td>/);
    // Nothing given is a dash, not a zero.
    expect(markup).toMatch(/<td class="jira-num">—<\/td>/);
    expect(hours(0)).toBe("0h");
  });

  test("a site that cannot be read says why, and one still being read says so", () => {
    expect(html(<MineView site={{ ...site, can: { ...ALL, list: false }, problem: "Its MCP server asks for a sign-in — sign in under Settings → Jira." }} mine={undefined} />)).toContain("asks for a sign-in");
    expect(html(<MineView site={{ ...site, can: { ...ALL, list: false } }} mine={undefined} />)).toContain("no tool that searches issues");
    expect(html(<MineView site={site} mine={{ loading: true }} />)).toContain("Reading Jira…");
    expect(html(<MineView site={site} mine={{ error: "Jira answered 500" }} />)).toContain("Jira answered 500");
    expect(abilities(site)).toBe("hours: read, log, edit, delete");
    expect(abilities({ ...site, can: { ...ALL, add: false, edit: false, remove: false } })).toBe("hours: read only");
  });
});

describe("An issue shows its hours, its sub-tasks' and its worklogs", () => {
  test("the time in all, the issue's own, its sub-tasks, and each worklog", () => {
    const markup = html(<BlockView block={issue()} />);
    expect(markup).toMatch(/<strong>4h 30m<\/strong> logged/);
    expect(markup).toContain("3h on ABC-1 itself, the rest on its sub-tasks");
    expect(markup).toContain(`href="${SITE}/browse/ABC-1"`);
    expect(markup).toContain('aria-label="Show the hours of ABC-2"');
    expect(markup).toMatch(/<span class="jira-worklog-time">2h<\/span>/);
    expect(markup).toContain("2026-12-10 · David V");
    expect(markup).toContain("Pricing rules");
    expect(markup).toContain("Pat Example");
  });

  test("Only my own worklogs are edited or deleted: another person's carries neither button", () => {
    const markup = html(<BlockView block={issue()} />);
    expect(markup.match(/aria-label="Edit my worklog/g)).toHaveLength(1);
    expect(markup.match(/aria-label="Delete my worklog/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Edit my worklog of 2h on 2026-12-10"');
    // And mine carry none where the site's server cannot change one.
    const readOnly = html(<BlockView block={issue({ ...ALL, edit: false, remove: false })} />);
    expect(readOnly).not.toContain("Edit my worklog");
    expect(readOnly).not.toContain("Delete my worklog");
  });

  test("Hours are logged from an issue's form: a time, a day — today — and a comment, and a button naming the issue", () => {
    const markup = html(<BlockView block={issue()} />);
    expect(markup).toContain('aria-label="Time spent on ABC-1"');
    expect(markup).toContain('aria-label="Day of the work on ABC-1"');
    expect(markup).toContain('aria-label="Comment on the work on ABC-1"');
    // Nothing to log until a time is typed.
    expect(markup).toMatch(/<button class="btn btn-secondary" type="submit" disabled="">Log on ABC-1<\/button>/);
    const noAdd = html(<BlockView block={issue({ ...ALL, add: false })} />);
    expect(noAdd).not.toContain("Log on ABC-1");
    expect(noAdd).toContain("no tool that adds a worklog");
    expect(html(<BlockView block={{ ...issue(), worklogs: null }} />)).toContain("no tool that lists worklogs");
  });

  test("the form has no comment field where the site's server takes none with a worklog, and says so", () => {
    const markup = html(<BlockView block={issue({ ...ALL, edit: false, remove: false, comment: false })} />);
    expect(markup).toContain('aria-label="Time spent on ABC-1"');
    expect(markup).not.toContain('aria-label="Comment on the work on ABC-1"');
    expect(markup).toContain("logs the time without one");
    // A view kept by an earlier version says nothing of comments: the field is there.
    expect(html(<BlockView block={issue(ALL)} />)).toContain('aria-label="Comment on the work on ABC-1"');
    // And a card the chat proposed for such a site has none either.
    expect(html(<BlockView block={proposal({ noComment: true, draft: { site: SITE, key: "ABC-3", time: "2h", date: "2026-12-11", comment: "" } })} />)).not.toContain("Comment on the work");
  });

  test("Time is typed as hours and minutes: the form says what is wrong before the plugin is asked", () => {
    expect(draftProblem("1h 30m", "2026-12-11")).toBeNull();
    expect(draftProblem("2d", "2026-12-11")).toBeTruthy();
    expect(draftProblem("1h", "2026-02-31")).toBeTruthy();
  });
});

describe("A proposed worklog is written only when confirmed", () => {
  test("an open card holds what would be written, its fields the user's to change, and the two buttons", () => {
    const markup = html(<BlockView block={proposal()} />);
    expect(markup).toContain("Log time on ABC-3");
    expect(markup).toContain("Nothing logged yet");
    expect(markup).toContain('value="2h"');
    expect(markup).toContain('value="2026-12-11"');
    expect(markup).toContain('value="Pairing"');
    expect(markup).toMatch(/<button class="btn btn-primary">Log in Jira<\/button>/);
    expect(markup).toContain("Dismiss");
    expect(markup).toContain("Nothing is written until you press the button.");
  });

  test("a deletion shows the worklog as it is, and a card that is done, dismissed or expired has no button", () => {
    const del = html(<BlockView block={proposal({ action: "delete", draft: { site: SITE, key: "ABC-1", worklogId: "101", time: "2h", date: "2026-12-10", comment: "" }, was: { time: "2h", date: "2026-12-10", comment: "Pricing rules" } })} />);
    expect(del).toContain("Delete a worklog on ABC-1");
    expect(del).toContain("As it is now: 2h on 2026-12-10 — Pricing rules");
    expect(del).toMatch(/<button class="btn btn-danger">Delete in Jira<\/button>/);
    expect(del).not.toContain('aria-label="Time spent');
    const done = html(<BlockView block={proposal({ state: "done", result: "Logged 2h on ABC-3 for 2026-12-11 — 2h in all" })} />);
    expect(done).toContain("Logged 2h on ABC-3 for 2026-12-11 — 2h in all.");
    for (const [state, says] of [
      ["dismissed", "Dismissed — nothing was written."],
      ["expired", "nothing was written. Ask again."],
    ] as const) {
      const markup = html(<BlockView block={proposal({ state })} />);
      expect(markup).toContain(says);
      expect(markup).not.toContain("in Jira</button>");
      expect(markup).not.toContain("<input");
    }
    expect(done).not.toContain("<button");
  });

  test("a view of a kind this version does not know is one quiet line", () => {
    const markup = html(<BlockView block={{ ...stamp, kind: "timesheet" } as unknown as Block} />);
    expect(markup).toContain("cannot show (timesheet)");
  });
});

describe("The chat is off until a model that takes tools answers it", () => {
  test("with no model that takes tools the field is disabled and says where one is added", () => {
    // An agent answers one-shot turns only: it is not offered to the chat.
    const markup = html(<Composer pane={{ asking: false }} ai={aiWith({}, false)} onOpenSettings={noop} />);
    expect(markup).toMatch(/<textarea[^>]*disabled=""/);
    expect(markup).toContain("Add a model in Settings → AI");
    expect(markup).not.toContain("<select");
    expect(markup).not.toContain("Claude");
    expect(markup).toMatch(/<button class="btn btn-primary" disabled="">Send<\/button>/);
  });

  test("until the service has answered the field waits, with no picker", () => {
    const markup = html(<Composer pane={{ asking: false }} ai={null} onOpenSettings={noop} />);
    expect(markup).toMatch(/<textarea[^>]*disabled=""/);
    expect(markup).not.toContain("<select");
    expect(markup).not.toContain("Add a model");
  });

  test("a model picked in Settings → AI that takes no tools is said, and the picker is there to choose one that does", () => {
    const problem = "Claude takes no tools — pick another model for Jira chat in Settings → AI";
    const markup = html(<Composer pane={{ asking: false }} ai={aiWith({ resolved: null, problem })} onOpenSettings={noop} />);
    expect(markup).toMatch(/<textarea[^>]*disabled=""/);
    expect(markup).toContain(problem);
    expect(markup).toContain('<select aria-label="Jira chat — answered by">');
    expect(markup).toContain("Pick a model that takes tools");
  });
});

describe("The chat's model is picked in the chat field", () => {
  test("the picker offers the connections that take tools, on what Settings → AI says until the chat has a pick of its own", () => {
    const markup = html(<Composer pane={{ asking: false }} ai={aiWith()} onOpenSettings={noop} />);
    expect(markup).not.toMatch(/<textarea[^>]*disabled/);
    expect(markup).toContain('<option value="" selected="">As in Settings → AI — qwen-coder (localhost:1234)</option>');
    expect(markup).toContain(`<option value="${LOCAL}">qwen-coder (localhost:1234)</option>`);
    expect(markup).toContain(`<option value="${REMOTE}">claude-opus-5-5 (api.anthropic.com)</option>`);
    expect(markup).not.toContain("agent:claude");
    expect(markup).not.toContain("go to");
    expect(followsSettings(aiWith({ override: { connection: REMOTE }, resolved: REMOTE }))).toBe("As in Settings → AI");
  });

  test("the chat's own pick is the one chosen, and Stop while it answers", () => {
    const picked = aiWith({ override: { connection: REMOTE }, resolved: REMOTE });
    const markup = html(<Composer pane={{ asking: false }} ai={picked} onOpenSettings={noop} />);
    expect(markup).toContain(`<option value="${REMOTE}" selected="">claude-opus-5-5 (api.anthropic.com)</option>`);
    // "A model outside this device is said to be one"
    expect(markup).toContain("go to api.anthropic.com");
    const answering = html(<Composer pane={{ asking: true }} ai={picked} onOpenSettings={noop} />);
    expect(answering).toMatch(/<button class="btn btn-secondary">Stop<\/button>/);
    expect(answering).toMatch(/<select aria-label="Jira chat — answered by" disabled="">/);
  });
});

describe("the thread", () => {
  test("what the user said, the model's words, a view and a refusal each show as what they are", () => {
    expect(html(<ThreadItemView item={{ kind: "user", id: "1", text: "log 2h" }} />)).toBe('<p class="jira-said">log 2h</p>');
    expect(html(<ThreadItemView item={{ kind: "text", id: "2", text: "The card is ready." }} />)).toBe('<p class="jira-answer">The card is ready.</p>');
    expect(html(<ThreadItemView item={{ kind: "text", id: "2", text: "" }} />)).toBe("");
    expect(html(<ThreadItemView item={{ kind: "block", id: "3", block: issues }} />)).toContain("My open issues");
    expect(html(<ThreadItemView item={{ kind: "error", id: "4", text: "The model's server answered 401" }} />)).toContain("answered 401");
    // What a model wrote is text, never markup.
    expect(html(<ThreadItemView item={{ kind: "text", id: "5", text: "<img src=x onerror=alert(1)>" }} />)).not.toContain("<img");
  });

  test("the chat's answer is read a line at a time, across chunks, and joins the thread as it comes", async () => {
    const events: ChatEvent[] = [
      { type: "item", item: { kind: "user", id: "u", text: "show ABC-1" } },
      { type: "working", tool: "show_issue" },
      { type: "item", item: { kind: "block", id: "b", block: issue() } },
      { type: "item", item: { kind: "text", id: "t", text: "" } },
      { type: "text", id: "t", delta: "There " },
      { type: "text", id: "t", delta: "it is." },
      { type: "done" },
    ];
    const wire = new TextEncoder().encode(events.map((e) => JSON.stringify(e)).join("\n"));
    // Cut anywhere — mid-line, mid-character of the dash in a title.
    const cuts = [0, 17, 18, 400, 401, wire.length];
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 1; i < cuts.length; i++) controller.enqueue(wire.slice(cuts[i - 1], cuts[i]));
        controller.close();
      },
    });
    const seen: string[] = [];
    await readLines(body, (event) => {
      take(event);
      seen.push(`${event.type}:${paneStore.get().working ?? ""}`);
    });
    expect(seen).toEqual(["item:", "working:show_issue", "item:", "item:", "text:", "text:", "done:"]);
    expect(paneStore.get().items.map((i) => (i.kind === "text" ? i.text : i.kind))).toEqual(["user", "block", "There it is."]);
  });

  test("a message goes to the app with no model named, and what the app refuses joins the thread as an error", async () => {
    const sent: { url: string; body: unknown }[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url === "/api/jira/pane") return Response.json({ sites: [] });
      if (url === "/api/jira/pane/thread") return Response.json({ items: [] });
      return Response.json({ error: "Write a message, of 8000 characters at most" }, { status: 400 });
    }) as unknown as typeof fetch;
    // Nothing is sent for no words.
    await ask("   ");
    expect(sent).toEqual([]);
    await loadPane();
    expect(paneStore.get()).toMatchObject({ loaded: true, sites: [] });
    await ask("  log 2h on ABC-3 ");
    expect(sent.at(-1)).toEqual({ url: "/api/jira/pane/chat", body: { text: "log 2h on ABC-3" } });
    expect(paneStore.get().items).toMatchObject([{ kind: "error", text: "Write a message, of 8000 characters at most" }]);
    expect(paneStore.get().asking).toBe(false);
  });

  test("where the app refuses the pane, the store says it is off", async () => {
    globalThis.fetch = status(403, { error: "Not in the hosted app" });
    await loadPane();
    expect(paneStore.get()).toMatchObject({ loaded: "off", problem: "Not in the hosted app" });
  });
});

describe("The chat asks the app's AI service", () => {
  test("Settings → Jira keeps no model: it says the chat's is picked in Settings → AI", () => {
    const markup = html(<JiraSettings />);
    expect(markup).toContain("Model for the chat");
    expect(markup).toContain("Settings → AI");
    expect(markup).not.toContain("Model server key");
    expect(markup).not.toContain("List models");
  });
});

describe("The tools for hours can be chosen", () => {
  const server: JiraMcpServer = {
    site: SITE,
    url: "https://mcp.acme.com/jira/mcp",
    signedIn: true,
    tools: ["jira_search", "jira_get_issue", "tempo_book"],
    reads: "jira_get_issue",
    chosen: { add: "tempo_book" },
    hours: { search: "jira_search", worklogs: null, add: "tempo_book", edit: null, remove: null, whoami: null, update: null, fields: null },
  };

  test("Settings lists each action with the tool found by its name, the one chosen, or that none was found", () => {
    const markup = html(<JiraMcp servers={[server]} onChange={noop} />);
    expect(markup).toContain("Tools for the Jira tab — some are missing");
    expect(markup).toContain(`aria-label="The tool that searches issues on ${SITE}"`);
    expect(markup).toContain("jira_search (found by its name)");
    expect(markup).toContain('<option value="tempo_book" selected="">tempo_book</option>');
    expect(markup).toContain("none found — not available");
    // Before the server was asked, there is nothing to choose from.
    expect(html(<JiraMcp servers={[{ site: SITE, url: server.url, signedIn: false }]} onChange={noop} />)).not.toContain("Tools for the Jira tab");
  });

  test("a choice is sent with its action; the tool that reads an issue is sent without one", async () => {
    const sent: unknown[] = [];
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init!.body)));
      return Response.json({ servers: [server] });
    }) as unknown as typeof fetch;
    await putJiraMcpTool(SITE, "tempo_book", "add");
    await putJiraMcpTool(SITE, "jira_get_issue");
    expect(sent).toEqual([
      { site: SITE, tool: "tempo_book", action: "add" },
      { site: SITE, tool: "jira_get_issue" },
    ]);
  });
});

describe("An issue is changed only when confirmed", () => {
  const change = (more: Partial<ChangeBlock> = {}): ChangeBlock => ({
    ...stamp,
    kind: "change",
    site: SITE,
    key: "ABC-3",
    summary: "Nothing logged yet",
    changes: [
      { name: "fields", value: '{\n  "customfield_10100": "ABC-1"\n}', json: true },
      { name: "transition", value: "In Progress" },
    ],
    state: "open",
    ...more,
  });

  test("an open card holds each thing the tool would be handed, by its name, the user's to change, and the two buttons", () => {
    const markup = html(<BlockView block={change()} />);
    expect(markup).toContain("Change ABC-3");
    expect(markup).toContain("Nothing logged yet");
    expect(markup).toContain("<dt>fields</dt>");
    expect(markup).toMatch(/<textarea aria-label="fields of the change to ABC-3" class="jira-change-json" rows="3"[^>]*>\{\n  &quot;customfield_10100&quot;: &quot;ABC-1&quot;\n\}<\/textarea>/);
    expect(markup).toMatch(/<textarea aria-label="transition of the change to ABC-3" rows="1"[^>]*>In Progress<\/textarea>/);
    expect(markup).toMatch(/<button class="btn btn-primary">Change in Jira<\/button>/);
    expect(markup).toContain("Dismiss");
    expect(markup).toContain("Nothing is written until you press the button.");
  });

  test("a card that is done says what was written, and one done, dismissed or expired has no field and no button", () => {
    const done = html(<BlockView block={change({ state: "done", result: "Changed ABC-3: fields (customfield_10100), transition" })} />);
    expect(done).toContain("Changed ABC-3: fields (customfield_10100), transition.");
    expect(done).toContain('<pre class="jira-change-json">');
    for (const [state, says] of [
      ["dismissed", "Dismissed — nothing was written."],
      ["expired", "nothing was written. Ask again."],
    ] as const) {
      const markup = html(<BlockView block={change({ state })} />);
      expect(markup).toContain(says);
      expect(markup).not.toContain("<textarea");
      expect(markup).not.toContain("<button");
    }
    expect(done).not.toContain("<button");
  });

  test("what is typed on the card is checked before the plugin is asked: JSON that is JSON, and something left to change", () => {
    const { changes } = change();
    expect(changeProblem(changes, { fields: '{"labels": ["a"]}', transition: "" })).toBeNull();
    expect(changeProblem(changes, { fields: '{"labels": [', transition: "Done" })).toStartWith("fields is not JSON:");
    expect(changeProblem(changes, { fields: " ", transition: "" })).toBe("Nothing is left to change — dismiss the card instead.");
    // A transition is words, whatever they are.
    expect(changeProblem(changes, { fields: "", transition: "{Done" })).toBeNull();
  });

  test("the card's button sends its values by their names, and the card and the issue take what the plugin answers", async () => {
    const sent: { url: string; body: unknown }[] = [];
    const done = change({ state: "done", result: "Changed ABC-3: transition" });
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      sent.push({ url: String(url), body: JSON.parse(String(init!.body)) });
      return Response.json(String(url).includes("/proposals/") ? { proposal: done, issue: issue() } : { block: issues });
    }) as unknown as typeof fetch;
    take({ type: "item", item: { kind: "block", id: "t1", block: change() } });
    expect(await confirmProposal("b1", { changes: { fields: "", transition: "Done" } })).toBeNull();
    expect(sent[0]).toEqual({ url: "/api/jira/pane/proposals/b1", body: { changes: { fields: "", transition: "Done" } } });
    expect(paneStore.get().items).toEqual([{ kind: "block", id: "t1", block: done }]);
  });

  test("a site that changes issues says so in the sidebar, and Settings offers the two tools for it", () => {
    expect(abilities({ base: SITE, user: "", can: { ...ALL, change: true } })).toBe("hours: read, log, edit, delete · issues: change, in the chat");
    const server: JiraMcpServer = {
      site: SITE,
      url: "https://mcp.acme.com/jira/mcp",
      signedIn: true,
      tools: ["jira_search", "jira_update_issue", "jira_search_fields"],
      reads: null,
      hours: { search: "jira_search", worklogs: null, add: "jira_update_issue", edit: null, remove: null, whoami: null, update: "jira_update_issue", fields: "jira_search_fields" },
    };
    const markup = html(<JiraMcp servers={[server]} onChange={noop} />);
    expect(markup).toContain(`aria-label="The tool that changes an issue on ${SITE}"`);
    expect(markup).toContain(`aria-label="The tool that finds a field by its name on ${SITE}"`);
    expect(markup).toContain("jira_search_fields (found by its name)");
    expect(markup).toContain("the changes to an issue its chat proposed");
  });
});
