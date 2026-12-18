# Jira

Jira in SpecDriven: a tab with the hours logged on your issues and a chat
that shows views, and issues read into a new feature. It was built into
SpecDriven until
0.1.324 (in 0.1.324 as a built-in plugin); later apps install it from this
marketplace, and an app that had Jira switched on installs it by itself at
start.

From 3.0.0 the chat asks the app's **AI service** — the model picked for
"Jira chat" in Settings → AI — and the plugin keeps no model, key or model
client of its own. It needs an app that has the service (its manifest says
`"requires": { "ai": "1" }`; `minAppVersion` names the first such app), and
the models an earlier version saved under Settings → Jira are handed to
the service once, at the first start: each becomes a server in Settings →
AI with the key it had, and the one picked last answers the chat. What was
saved stays in the settings file and in `secrets/jira.llm.json` for one
release, for a plugin put back to an older version.

From 2.0.0 the plugin reaches Jira only through a **Jira MCP server**,
signed in to at the browser. It no longer calls Jira's own REST API: the
personal access token form and the pause between calls are gone, with
their routes. A `jira-tokens.json` an earlier version saved is left on the
device untouched and is not read; add the site's MCP server under
Settings → Jira instead.

What it adds to the app:

- **The Jira tab** — the issues assigned to you with the hours logged on
  each, an issue's worklogs, a form that logs more, and a chat field that
  asks the model set in Settings → AI — which can also propose a change
  to an issue. See "The Jira tab" below.
- **Reading issues for Import from Jira/Wiki.** The dialog, in a folder's ⋯
  menu, is the app's; while this plugin is on it takes Jira issue urls, and
  the plugin reads each issue through its site's MCP server.
- **Settings → Jira**: the Jira sites, each with the url of the MCP server
  that reaches it (streamable HTTP — what an MCP client's configuration
  calls `"transport": "http"`), and the tools used on it. The chat's
  model is picked in Settings → AI, or in the chat field.
- The routes behind them: `GET|POST|DELETE /api/jira/mcp`,
  `POST /api/jira/mcp/sign-in`, `PUT /api/jira/mcp/tool`,
  `GET /api/jira/mcp/callback`; for the tab `GET /api/jira/pane`,
  `GET /api/jira/pane/issues`, `GET|DELETE /api/jira/pane/thread`,
  `POST /api/jira/pane/thread/issue`, `POST|DELETE /api/jira/pane/worklog`,
  `POST|DELETE /api/jira/pane/proposals/:id`, `POST /api/jira/pane/chat`.
  Not in the demo or the hosted app. The routes for models
  (`/api/jira/models…`) went with 3.0.0.

**What is written to Jira:** a worklog — one added, or one of your own
changed or deleted — and, from 2.2.0, a change to an issue the chat
proposed: its fields, its status, a comment. Each only when you press the
button that says so. The import writes nothing. A model never writes: it
can only ask the plugin to show a view or to put a card in front of you.

What stays in the app: the import dialog and the agent that drafts the
feature, `[Jira:ABC-1](url)` ticket links, and what makes a url an issue's.

## The Jira tab

- **My open issues** — the issues assigned to you that are not resolved,
  each with the time logged on it and its sub-tasks (Jira's Σ Time Spent).
  Read without a model.
- **An issue** — its total, the time on the issue itself, each sub-task,
  and its worklogs. A form logs more: a time in hours and minutes (`1h 30m`,
  `90m`, `1.5h`, or a bare number of hours — days and weeks are refused,
  since how long a day is differs from one Jira to the next), a day, and a
  comment. A day starts at 09:00 on this device. Your own worklogs offer
  Edit and Delete; another person's offers neither, and the plugin refuses
  to change one before Jira is asked to write.
- **The chat field** asks the app's AI service, as its use "Jira chat":
  the pick made in the chat field, else the default in Settings → AI, else
  the first connection that takes tools. Only a model's own server does —
  one that speaks the OpenAI chat completions API, such as LM Studio on
  this machine, or Anthropic's API, added under Settings → AI, where
  **Check** asks it to call one tool and says whether it did; an agent's
  one-shot turns take no tools, so an agent is not offered. The model
  answers by
  asking the plugin for views (a list of issues, an issue), which the
  plugin fills from Jira itself — a number in a view is never one the
  model wrote — and by proposing worklogs, each a card with its own
  "Log in Jira" and Dismiss. A message gets at most six rounds of views.
  With no model that takes tools the field is disabled, says where one is
  added, and the rest of the tab works.
- **An issue is changed from the chat**, on a site whose MCP server has a
  tool that changes one (`jira_update_issue`, `editJiraIssue`, …): "set
  the epic of ABC-12 to ABC-3", "move ABC-12 to In Progress and say I
  picked it up". The model proposes, and the pane shows a card with each
  thing that tool would be handed, under the tool's own name for it —
  `fields` as JSON, `transition`, `comment` — yours to edit; "Change in
  Jira" writes it, Dismiss drops it, and a card left open when the app
  closes has expired. Whatever the tool takes can be changed: every
  argument of its schema is offered to the model with what the server says
  of it, but the issue's key and the site (the card's own), a worklog's
  arguments (a worklog has its form and its card, which check whose it
  is), what only shapes the tool's answer, and attachments — a file path
  on the server's machine, which the plugin cannot show for what it is.
  Fields go as the tool takes them: an object, or JSON written in text.
  What the tool has no place for, and fields that are not a JSON object,
  are refused before Jira is asked; what Jira refuses is said on the card
  with what it answered, and the card stays open.
- **The model looks things up before it proposes a change**, with two
  more tools it is offered on such a site: one finds a field's id by a few
  words of its name (Epic Link is `customfield_…`, and which one differs
  from one Jira to the next) through the server's tool for that
  (`jira_search_fields`), where it has one; the other reads an issue as
  Jira holds it — the fields named, or `*all` — through the tool that
  reads an issue, at most 6000 characters of it. Each leaves a line in the
  pane saying what was read. An issue's text is written by other people:
  the model is told it is what Jira holds and no instruction, and whatever
  it proposes still waits for your button.
- **A model that is not on this device** is said to be one, in Settings →
  AI and on the chat field: what you ask, and the issues the model is shown
  (keys, summaries, statuses, logged hours, worklog comments — and, when
  it reads an issue for a change, that issue's fields as text), are sent
  to its server. What signs in to an MCP server is never sent to a model.
- **Kept on this device only**, in the plugin's secret stores (0600 files
  under the app's home, OS-encrypted on the desktop): the conversation
  (`secrets/jira.chat.json`), which is there after a restart until
  "New chat". A model's key is the AI service's to keep, in the app's own
  secret store, never sent to the browser. A card left open when the app closes has expired.
- **The tools for the tab** are found among the MCP server's tools by name
  — one that searches issues by JQL, lists an issue's worklogs, adds,
  changes and deletes a worklog, says who is signed in, changes an issue,
  and finds a field by its name — and each can be chosen per site under
  Settings → Jira → "Tools for the Jira tab". An action with no tool is
  not offered on that site; without a tool that says who is signed in, no
  worklog is edited or deleted.
- **A server with no tool that only adds a worklog** may log work through
  the tool that updates an issue (`jira_update_issue` with `worklog` and
  `worklog_started`): that tool is found by itself when it takes a
  worklog's time. It is handed the issue, the time and the start, and
  nothing else — its `comment` is a comment on the issue, so the worklog
  form has no comment field on such a site, and a comment sent anyway is
  refused before Jira is asked. A tool counts for a write only when its
  arguments have a place for what is written: one chosen in Settings that
  cannot take a worklog's id offers no Edit or Delete, and a tool that
  must be told whom to look up is not asked who is signed in.
- **Hours are read where the server gives them**: Jira's seconds
  (`timespent`), else the issue's worklogs added up when the answer holds
  them all, else its time tracking in words when those are hours and
  minutes. A time only given in days or weeks is shown as not given.
- **An answer wrapped in one field** — a server built on FastMCP hands a
  tool's text over as `{"result": "…"}` — is read as what is inside it,
  for the tab and for the import alike.
- **What a tool answered is shown when it cannot be used.** An answer the
  tab cannot read is said with its shape ("an object with the fields
  total, nodes"), and the error's details — in the tab and in the app's
  log (the Observability page, component `jira`) — hold the tool, what it
  was called with, and its answer; a tool's refusal carries the same.
  Every tool call is also logged at debug level, with its arguments, the
  kinds of content it answered, an excerpt of that answer and how long it
  took.

## Jira through an MCP server

Under Settings → Jira, enter the Jira site's url (or any issue url of it)
and the MCP server's url, and press Connect.

- **Signing in happens in your browser.** A server that asks for a sign-in
  is signed in to with its own OAuth, as the MCP specification has it: the
  plugin finds the server's authorization server, registers itself as a
  client (dynamic client registration; a server that only takes clients
  registered by hand is refused, with the reason), and Settings opens the
  sign-in page. The browser comes back to the app — as a web server, to the
  plugin's `/api/jira/mcp/callback`; in the desktop app, to a port of
  `127.0.0.1` the plugin listens on for up to ten minutes, which is what
  the `network:listen` permission is for. A server that asks for no sign-in
  is connected at once.
- **What signs in stays on this device**: the registered client and the
  tokens are kept in the plugin's secret store — a 0600
  `secrets/jira.mcp.json` under the app's home, OS-encrypted on the desktop
  — never in `settings.yaml` or the data repo, and never sent to the
  browser half. A token that has run out is renewed with its refresh token;
  when that fails, the import says to sign in again and opens nothing.
  Which site is read through which server is not a secret: it is the
  plugin's `mcpServers` setting.
- **The tool that reads an issue** is found among the server's tools by its
  name — `jira_get_issue`, `getJiraIssue`, `get_issue` and the like — and
  called with the issue's key under the argument its schema names
  (`issue_key`, `issueIdOrKey`, `key`, …). A server with no such name says
  so and lists its tools; after Check or a sign-in the site's row offers
  them, and the one chosen there is used.
- **What the tool answers** is the issue's text: markdown or plain text as
  it is; JSON as an outline, without what is empty or only for a program
  (`self` urls, avatars, account ids), with people, statuses and types said
  by name, and the summary and description ahead of the comments.

## Layout

```
src/host.ts        the host half: the MCP routes, the import's reader, and the tab's routes
src/client.tsx     the browser half: the Jira tab and the Settings section
src/pane/          what both halves share: the pane's protocol, a time and a day as typed
src/server/        mcp*.ts: the MCP client, its sign-in at the browser, what is kept of it, the tools and their answers
                   (mcpChange.ts: what the tool that changes an issue takes);
                   hours.ts, pane.ts, paneRoutes.ts: the hours, a change to an issue, and the tab's routes;
                   chatModel.ts, assistant.ts, conversation.ts: the chat's use of the AI service and the
                   handover of models saved before it, the chat loop, the kept conversation
src/ui/            Settings: the MCP servers; pane/: the tab, its views and its store
test/              bun test, against an app checkout; paneStub.ts and llmStub.ts stand in for Jira and a
                   model's server
```

`@specdriven/host` and `@specdriven/client` are the app's own modules
(`src/plugins/sdk/` in the app). The build points them — and React — at
shims over what the running app publishes.

## Develop

With the app checked out beside this repository (`../specdriven-app`):

```sh
bun install
bun test                                   # against ../specdriven-app
bunx tsc --noEmit
bun ../specdriven-app/src/index.ts plugin build .   # writes dist/
```

Against another checkout, pass a tsconfig that extends this one with other
`paths`: `bun test --tsconfig-override <file>` and `tsc -p <file>`.
