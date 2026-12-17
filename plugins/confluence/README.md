# Confluence

A feature, or a folder of them, published as pages of a Confluence wiki, and wiki pages read into a new feature. It was built into SpecDriven until 0.1.328 (in 0.1.328 as a built-in plugin); later apps install it from this marketplace, and an app that had Confluence switched on installs it by itself at start.

It signs in to Confluence Server / Data Center (REST API 7.19) with a personal access token.

What it adds to the app:

- **"Publish to Confluence…"** in a feature's ⋯ menu and in a folder's: each feature becomes a page under the parent page you name, and publishing again updates it. A page changed in Confluence since the last publish is not overwritten until you say so.
- **Publishing to a file**, from the same dialog, for a wiki the app cannot reach: an HTML file per feature, a zip for a folder, to copy into Confluence by hand. No token needed.
- **Reading pages for Import from Jira/Wiki.** The dialog, in a folder's ⋯ menu, is the app's; while this plugin is on it takes wiki page urls, and the plugin reads each page as markdown.
- **Settings → Confluence**: one personal access token per wiki, checked against the wiki before it is kept, on this device only — a 0600 `confluence-tokens.json` under the app's home, or on the desktop an OS-encrypted `confluence-tokens.enc` — never in the data repo. A token saved while Confluence was built in still counts. Under it the pause between a publish's calls to the wiki (1.5 seconds until you change it, 0 for none), and the page's template, kept in the data repo as `.specdriven/confluence-page-template.xhtml`.
- The routes behind them, under `/api/confluence/`, `/api/features/:file/confluence` and `/api/folders/:path/confluence`. Not in the hosted app; the demo offers none of it.

What stays in the app: the `[Confluence:99999](url)` link a published feature carries and its chip, what makes a url a wiki page's, the import dialog and the agent that drafts the feature. The qTest plugin's "Publish to Wiki & qTest…" publishes the page through this plugin's routes, and is offered only while this plugin is on.

## Layout

```
src/host.ts        the host half: the routes and the import's reader
src/client.tsx     the browser half: the two menu items, their dialogs and the Settings section
src/server/        the Confluence REST client, a feature as a page and as a file, the template, the pause, the token store
src/ui/            the dialogs, the token form, the pause field and the template editor
test/              bun test, against an app checkout
```

`@specdriven/host` and `@specdriven/client` are the app's own modules (`src/plugins/sdk/` in the app). The build points them — and React — at shims over what the running app publishes.

## Develop

With the app checked out beside this repository (`../specdriven-app`):

```sh
bun install
bun test                                   # against ../specdriven-app
bunx tsc --noEmit
bun ../specdriven-app/src/index.ts plugin build .   # writes dist/
```

Against another checkout, pass a tsconfig that extends this one with other `paths`: `bun test --tsconfig-override <file>` and `tsc -p <file>`.
