# GitHub issues

The issues of the project's code repository on a tab of their own, read and written on GitHub as the signed-in user. It was built into SpecDriven until 0.1.346.

What it adds to the app:

- The **Issues** tab (`g i`, at `/issues`): the open, closed or all issues, and one issue with its comments.
- Create an issue, edit its title and description, comment, close it (as completed or as not planned) and reopen it. A new issue that was not created yet is kept as a draft on this device.
- An image pasted into an issue is committed to the code repository, under `.specdriven/issue-images`, so GitHub can show it.
- "New GitHub issue" in the command palette, and the search over the loaded issues.
- The routes behind them, under `/api/issues`.

It is off until you switch it on in **Settings → Plugins**, for each folder. The tab shows only when the default code repo in Project settings pushes to GitHub: github.com, or the GitHub Enterprise host you are signed in to.

Nothing is stored in the data folder: GitHub has the issues. Reading a public repository's issues works without a sign-in, within GitHub's anonymous rate limit; changing one needs the GitHub sign-in from the app's Settings.

## Layout

```
src/host.ts        the host half: the routes
src/client.tsx     the browser half: the tab, the shortcut, the palette
src/route.ts       the tab's urls
src/server/        the calls to GitHub
src/ui/            the sidebar and the pane, their store, the drafts, the styles
test/              bun test, against an app checkout
```

Which repository it is, the sign-in and the request to GitHub are the app's: the plugin takes them from `@specdriven/host` (`readIssuesRepo`, `githubApi`), which is `src/plugins/sdk/` in the app.

The plugin was called `issues` while it was built in. The app reads that id in a saved plugin list as this one.

## Develop

With the app checked out beside this repository (`../specdriven-app`):

```sh
bun install
bun test                                   # against ../specdriven-app
bunx tsc --noEmit
bun ../specdriven-app/src/index.ts plugin build .   # writes dist/
```

Against another checkout, pass a tsconfig that extends this one with other `paths`: `bun test --tsconfig-override <file>` and `tsc -p <file>`.
