# qTest

Links from features and scenarios to
[qTest](https://www.tricentis.com/products/unified-test-management-qtest)
test cases, and a feature's scenarios published as test cases. It was built
into SpecDriven until 0.1.306 (from 0.1.306 as a built-in plugin); later apps
install it from this marketplace, and an app that had qTest switched on
installs it by itself at start. From 2.0.0 the link chip and field are the
plugin's too, which needs SpecDriven 0.1.344.

What it adds to the app:

- **Link qTest**, a chip in a feature's header, and the **qTest test case**
  field in the scenario editor: a test case's url and its id, written as
  `[qTest:TC-42](url)` in the feature file. The plugin claims the tool
  `qTest`, so a ticket can't be entered under it.
- **Publish qTest Test Cases…** in a feature's ⋯ menu: one module named
  after the feature, under a parent module you name by its url, and one
  test case per scenario — created the first time, updated after that, and
  test cases left in the module for no scenario deleted. Each test case is
  linked to the qTest requirement of every Jira issue the feature links.
- **Publish to Wiki & qTest…**, while Confluence is on: the Confluence page
  first, then the test cases, which link their scenarios on it.
- **Settings → qTest token**: one qTest token kept on this device — a 0600
  `qtest-tokens.json` under the app's home, or on the desktop an
  OS-encrypted `qtest-tokens.enc` — never in the data repo.
- The routes behind them: `GET|POST|DELETE /api/qtest/tokens` and
  `POST /api/features/:file/qtest`. Not in the demo or the hosted app.

What stays in the app: how a link line is read, stored and merged.
`[qTest:TC-42](url)` lines are part of the feature file and round-trip
whether or not this plugin is installed. The plugin reads and writes them,
and the parent module it keeps with a feature, through the SDK
(`linkOfProgram`, `withLinkOfProgram`, `featurePluginRecord`,
`saveFeaturePluginRecord`), never by the document's own field names, which
the app may change.

## Layout

```
src/host.ts        the host half: token routes and the publish route
src/client.tsx     the browser half: the ⋯ menu items, the dialogs, the Settings section
src/tool.ts        the tool the plugin claims, for both halves
src/qtestUrl.ts    which site, project, module or test case a qTest url names
src/server/        the qTest API client, scenario → test case steps, the token store
src/ui/            the link chip and field, the publish dialogs, the token form, their store and styles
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
