# Tasks

A simple task list for a small team, kept as markdown pages in the data folder's `tasks` folder. It was built into SpecDriven up to 0.1.345.

What it adds to the app:

- The **Tasks** tab (`g t`, at `/tasks`): the tasks, all of them, the open ones or the done, in the order you drag them into.
- **A task** is a markdown page with an assignee and a **Done** button. Both are lines in the page: `**Assigned:** Ada` and `**Status:** Done`.
- **Projects**: a subfolder of `tasks` groups tasks under a page of its own, `project.md`, with an owner and a count of the tasks done.
- **Add to calendar**, while **Settings → Tasks → Google Calendar** is on: an estimate of the time the task takes, proposed by the model set in Settings → AI or picked by you, and a prefilled Google Calendar event. The estimate is kept on the task as `**Estimate:** 1h 30m`. Nothing is sent to Google until you save the event there.
- The routes behind them, under `/api/tasks`.

It is off until you switch it on in **Settings → Plugins**, for each folder.

## Where the data is

The pages, their documents, their order (`order.txt`) and their sync are the app's, which the Roadmap and the Notebook share. Switching the plugin off or removing it leaves the `tasks` folder as it is, and the tasks are back when the plugin is.

## Layout

```
src/host.ts        the host half: the app's page routes, the estimate, the switch
src/client.tsx     the browser half: the tab, the calendar chip, the Settings section
src/tab.ts         what the tab is called and what its pages can do
src/server/        the estimate asked of a model
src/ui/            the calendar chip and its form, the switch, the styles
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
