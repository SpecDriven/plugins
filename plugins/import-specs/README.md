# Import specs

Features made from what a team already wrote: Jira issues and Confluence pages turned into proposed scenarios by a model, and Aha! features read with their requirements. It was built into SpecDriven until 0.1.338; later apps install it from this marketplace at start.

What it adds to the app:

- **"Import here…"** in a folder's ⋯ menu, and **"Import…"** in the command palette, while the Jira or the Confluence plugin is on. You collect up to five Jira issues and five Confluence pages, a model proposes a title and up to fifteen scenarios, and you keep the ones you want before a file is written.
- **"Import from Aha! here…"** beside it, while the switch in Settings is on. An Aha! feature comes in as it is, its requirements as scenarios, each linking its Aha! record. No model is asked.
- **Settings → Import specs**: the Aha! switch, and one API key per Aha! site, checked against the site before it is kept, on this device only — a 0600 `aha-tokens.json` under the app's home, or on the desktop an OS-encrypted `aha-tokens.enc` — never in the data repo. A switch set and a key saved while the import was built in still count.
- The routes behind them, under `/api/import/` and `/api/aha/`. None of it in the demo or the hosted app.

It is on in every folder once installed. Switch it off in **Settings → Plugins**.

## What it needs

- The **Jira** and **Confluence** plugins read the issues and the pages, with the tokens they keep. Without either, "Import here…" is not offered.
- The model that proposes the scenarios is the one picked in the dialog, kept in **Settings → AI** as "Import from Jira/Wiki".

What stays in the app: what makes a url an issue's or a page's, the ticket and Aha! links on a feature and the switch that shows them, and the imports from OpenSpec and from code.

## Layout

```
src/host.ts        the host half: the routes
src/client.tsx     the browser half: menu items, palette commands, dialogs, the Settings section
src/server/        the sources read, the model's turn and the feature file; the Aha! client, its import and its keys
src/ui/            the dialogs, the key form, the styles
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
