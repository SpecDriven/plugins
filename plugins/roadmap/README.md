# Roadmap

Roadmap pages on a tab of their own, kept as markdown in the data repo's `roadmap` folder. It was built into SpecDriven until 0.1.340.

What it adds to the app:

- The **Roadmap** tab (`g r`, at `/roadmap`): the pages, grouped by subfolder, in the order you drag them into, with "+ New page" and "+ New folder".
- The page editor: autosave, an assignee, and edits from two people merged like the specifications are.
- **Archive**: a page you are done with leaves the folder and is kept under Archived, from where it can be restored.
- The pages in the command palette's search while the tab is open.
- The routes behind them, under `/api/roadmap`.

It is off until you switch it on in **Settings → Plugins**, for each folder.

## Where the data is

Each page is a markdown file in `roadmap/`, with its document beside the specifications' under `.specdriven/`. The format is the app's own. Switching the plugin off or removing it leaves both where they are, and the pages are back when the plugin is.

## Layout

```
src/host.ts        the host half: the folder's routes and its sync
src/client.tsx     the browser half: the tab
src/tab.ts         what the tab is called and what its pages can do
test/              bun test, against an app checkout
```

The page list, the editor and the routes are the app's, shared with its other page folders: the plugin takes them from `@specdriven/host` (`pageFolderHost`) and `@specdriven/client` (`pageFolderClient`), which are `src/plugins/sdk/` in the app.

## Develop

With the app checked out beside this repository (`../specdriven-app`):

```sh
bun install
bun test                                   # against ../specdriven-app
bunx tsc --noEmit
bun ../specdriven-app/src/index.ts plugin build .   # writes dist/
```

Against another checkout, pass a tsconfig that extends this one with other `paths`: `bun test --tsconfig-override <file>` and `tsc -p <file>`.
