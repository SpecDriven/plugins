# Jira

Jira issues read into a new feature. It was built into SpecDriven until
0.1.324 (in 0.1.324 as a built-in plugin); later apps install it from this
marketplace, and an app that had Jira switched on installs it by itself at
start.

This version signs in to Jira Server / Data Center with a personal access
token. Jira Cloud is planned for the same plugin. Nothing is written to
Jira.

What it adds to the app:

- **Reading issues for Import from Jira/Wiki.** The dialog, in a folder's ⋯
  menu, is the app's; while this plugin is on it takes Jira issue urls, and
  the plugin reads each issue with its site's token: the description, the
  other text fields by name, the sub-tasks and the comments, as markdown.
- **Settings → Jira**: one personal access token per Jira site, checked
  against Jira before it is kept, on this device only — a 0600
  `jira-tokens.json` under the app's home, or on the desktop an
  OS-encrypted `jira-tokens.enc` — never in the data repo. A token saved
  while Jira was built in still counts.
- **Pause between calls**, in the same section: calls to one site go one at
  a time, each waiting this long after the last one ended (1.5 seconds
  until you change it, 0 for none). When Jira answers "too many requests"
  and names a wait of a minute or less, the plugin waits and asks once
  more; otherwise the import ends saying Jira is busy and when to try
  again. A wait longer than a day is not said as a time: Jira's rate limit
  is turning the account away, which is a Jira administrator's to change.
  The app's log keeps what Jira said of its limit (`Retry-After` and the
  `X-RateLimit-*` headers).
- The routes behind them: `GET|POST|DELETE /api/jira/tokens` and
  `GET|PUT /api/jira/pause`. Not in the demo or the hosted app.

What stays in the app: the import dialog and the agent that drafts the
feature, `[Jira:ABC-1](url)` ticket links, and what makes a url an issue's.

## Layout

```
src/host.ts        the host half: the token and pause routes, and the import's reader
src/client.tsx     the browser half: the Settings section
src/server/        the Jira REST client, the pause between calls, an issue as markdown, the token store
src/ui/            the token form and the pause field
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
