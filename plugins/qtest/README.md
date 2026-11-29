# qTest

A feature's scenarios published as [qTest](https://www.tricentis.com/products/unified-test-management-qtest)
test cases. It was built into SpecDriven until 0.1.306 (from 0.1.306 as a
built-in plugin); later apps install it from this marketplace, and an app
that had qTest switched on installs it by itself at start.

What it adds to the app:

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

What stays in the app: the links themselves. `[qTest:TC-42](url)` lines on
a feature and its scenarios are part of the feature file and round-trip
whether or not this plugin is installed; the "Link qTest" chip and the
scenario field show while it is on.

## Layout

```
src/host.ts        the host half: token routes and the publish route
src/client.tsx     the browser half: the ⋯ menu items, the dialogs, the Settings section
src/server/        the qTest API client, scenario → test case steps, the token store
src/ui/            the publish dialogs, the token form, their store and styles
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
