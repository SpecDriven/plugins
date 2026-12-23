# Test management

Test cases, test plans and test runs on a tab of their own, kept in the data repo beside the specifications they check. It was built into SpecDriven until 0.1.339.

What it adds to the app:

- The **Tests** tab (`g e`, at `/tests`): the plans with their latest run, and the library of cases.
- **Cases**: a title, a priority, steps in markdown, and the features and scenarios the case checks, each at the version it was written for.
- **Plans** that group cases in order, with an assignee, and **runs** that take a copy of a plan and record one result per case — passed, failed, blocked or skipped, with a comment and who recorded it.
- "New test plan" and "New test case" in the command palette, and the module's own search.
- The routes behind them, under `/api/tests`.

It is **experimental**, and off until you switch it on in **Settings → Plugins**, for each folder.

## Where the data is

Everything is in one Automerge document in the data repo, with no markdown copy, so two people's edits merge like the specifications do. The document's format is the app's own; switching the plugin off or removing it leaves the document where it is, and the cases are back when the plugin is.

## Layout

```
src/host.ts        the host half: the routes
src/client.tsx     the browser half: the tab, the shortcut, the palette
src/route.ts       the tab's urls
src/server/        the cases, plans and runs in the document
src/ui/            the sidebar and the pane, their store, the styles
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
