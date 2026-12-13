# Jira

Jira issues read into a new feature. It was built into SpecDriven until
0.1.324 (in 0.1.324 as a built-in plugin); later apps install it from this
marketplace, and an app that had Jira switched on installs it by itself at
start.

This version signs in to Jira Server / Data Center with a personal access
token, or — where Jira's own API takes no token — reads a site through a
Jira MCP server, signed in to at the browser. Jira Cloud's own API is
planned for the same plugin. Nothing is written to Jira.

What it adds to the app:

- **Reading issues for Import from Jira/Wiki.** The dialog, in a folder's ⋯
  menu, is the app's; while this plugin is on it takes Jira issue urls, and
  the plugin reads each issue with its site's token: the description, the
  other text fields by name, the sub-tasks and the comments, as markdown.
  A site with an MCP server is read through the server instead.
- **Settings → Jira**: one personal access token per Jira site, checked
  against Jira before it is kept, on this device only — a 0600
  `jira-tokens.json` under the app's home, or on the desktop an
  OS-encrypted `jira-tokens.enc` — never in the data repo. A token saved
  while Jira was built in still counts.
- **Jira through an MCP server**, in the same section: a Jira site's url
  and the url of the MCP server that reads it, reached over streamable HTTP
  (what an MCP client's configuration calls `"transport": "http"`). See
  below.
- **Pause between calls**, in the same section: calls to one site go one at
  a time, each waiting this long after the last one ended (1.5 seconds
  until you change it, 0 for none). When Jira answers "too many requests"
  and names a wait of a minute or less, the plugin waits and asks once
  more; otherwise the import ends saying Jira is busy and when to try
  again. A wait longer than a day is not said as a time: Jira's rate limit
  is turning the account away, which is a Jira administrator's to change.
  The app's log keeps what Jira said of its limit (`Retry-After` and the
  `X-RateLimit-*` headers).
- The routes behind them: `GET|POST|DELETE /api/jira/tokens`,
  `GET|PUT /api/jira/pause`, and for MCP servers `GET|POST|DELETE
  /api/jira/mcp`, `POST /api/jira/mcp/sign-in`, `PUT /api/jira/mcp/tool`
  and `GET /api/jira/mcp/callback`. Not in the demo or the hosted app.

What stays in the app: the import dialog and the agent that drafts the
feature, `[Jira:ABC-1](url)` ticket links, and what makes a url an issue's.

## Jira through an MCP server

For a Jira whose REST API is closed to personal access tokens. Under
Settings → Jira → "Jira through an MCP server", enter the Jira site's url
(or any issue url of it) and the MCP server's url, and press Connect.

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
- A site with both a token and an MCP server is read through the server.
  The pause between calls applies to both.

## Layout

```
src/host.ts        the host half: the token, pause and MCP routes, and the import's reader
src/client.tsx     the browser half: the Settings section
src/server/        the Jira REST client, the pause between calls, an issue as markdown, the token store;
                   mcp*.ts: the MCP client, its sign-in at the browser, what is kept of it, the tool and its answer
src/ui/            the token form, the MCP servers and the pause field
test/              bun test, against an app checkout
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
