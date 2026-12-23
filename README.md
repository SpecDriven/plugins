# plugins

The SpecDriven plugin marketplace: a git repository with `marketplace.json`
at its root, which the app reads from Settings → Plugins → Marketplaces
(it is the default index). Each row names a plugin, a description, a
version, a category, tags and a source — a git url pinned to a `ref`, or a
subdirectory of this repository. Plugins listed here are released in
versions: each has a `release/` folder holding one zip per version, which
the app installs from, so any version in it can be installed and an older
one put back. They also still commit `dist/`, built with
`specdriven plugin build`, for apps from before release folders.

Installing one is a consent step first: the app shows the plugin's name,
version, description and the permissions its manifest declares, and notes
that it runs in the app's own process with the app's rights.

## Rows

A row's `name` is the plugin's manifest id (`specdriven.id` in its
package.json): the app installs by that name and refuses a clone whose
manifest says otherwise. `version`, `category` and `api` are what the index
claims; the manifest is checked again after the clone.

## Tags

A row may carry `tags`: words that classify the plugin across categories.

```json
"category": "integrations",
"tags": ["atlassian", "mcp", "experimental"],
```

A tag is lowercase letters and digits, words joined by dashes, at most 32
characters. The app shows a row's tags in the marketplace list, each tag in
a colour of its own, and puts every tag the marketplaces use above the list
as a filter: picking tags narrows the list to the plugins that carry all of
them. Tags live in the index alone, not in the plugin's package.json, so
changing them is not a release.

One tag means more than its word. A plugin tagged **`experimental`**:

- is not listed in the app until the user picks the `experimental` tag —
  unless it is installed already, so it can still be updated and removed;
- is not installed on its own for a command found on PATH, nor offered in
  the agent pane's empty state (see Coding agents);
- is not built by CI for every change (see CI and publishing).

An app from before tags ignores them and lists every row.

## Releases

`plugins/<name>/release/` holds what the plugin has released:

- `<name>-<version>.zip`, one per version: what runs — `package.json`,
  `dist/` without its source maps, the README — and none of the sources.
- `releases.json`, newest first: each version's zip, its SHA-256 and size,
  the day, the plugin `api` it speaks, the oldest app it runs in
  (`minAppVersion`) and a note.

An app that reads release folders installs the newest version it can run,
checking the zip against its checksum first, and offers the others on the
plugin's version chip. A version picked there stays until the user updates;
an older one is unpacked from the app's own copy of this repository, with
no network. `marketplace.json` does not mention the folder: having one is
what makes a plugin released, and the row's `version` is its newest.

To release a plugin, raise `version` in its package.json and run, with the
app checked out at `../specdriven-app` (or `SPECDRIVEN_APP` naming it):

```bash
bun scripts/release.ts plugins/event-model --notes "What changed, in a line"
```

That rebuilds `dist/`, writes the zip and its row, keeps the newest ten
versions and puts the version on the plugin's row in `marketplace.json`.
Commit `dist/`, `release/` and `marketplace.json` in the same pull request
as the change.

Lockfiles and release bundles must be produced with the Bun version CI
pins: `BUN_VERSION` in `.github/workflows/ci.yml`. CI rebuilds each plugin
with that Bun and compares the result with the committed `dist/`, and it
installs with `--frozen-lockfile`; another Bun bundles differently and may
write a lockfile the pinned one cannot read. `scripts/release.ts` therefore
refuses to run under any other version, and says how to get the pinned one
without changing the Bun the computer has: install it in a scratch folder
and put it first on `PATH`.

```bash
mkdir -p /tmp/bun-1.4.5 && (cd /tmp/bun-1.4.5 && bun add --exact bun@1.4.5)
```

```bash
PATH="/tmp/bun-1.4.5/node_modules/.bin:$PATH" bun scripts/release.ts plugins/event-model --notes "…"
```

Raising the pin is a release of its own: every plugin whose bundle the new
Bun builds differently needs a new version, released with the new Bun in
the same pull request (`scripts/check-dist.ts` names them).

A released version is never written again. A change to a plugin's code or
manifest therefore needs a new version: CI refuses a zip that differs from
the one `main` has, and a newest zip that is not the plugin as committed.
To take a bad version back, add `"yanked": "<why>"` to its row: the app
stops offering it and moves the plugins on it to the newest good version.

## Coding agents

The `agents` category holds the plugins that put a coding agent in the
app's agent pane — `agent-claude`, `agent-codex` and `agent-pi`. Each row
also carries `agent: { id, command }`: the provider id the plugin registers
and the command it needs on PATH. The app looks for those commands on this
machine and installs the plugin for each it finds, so a developer with
`codex` installed gets Codex in the pane without a visit to the marketplace;
the pane's empty state offers the rest.

## CI and publishing

Every released app reads `marketplace.json` from this repository's `main`
and installs a plugin from it — the newest zip in its `release/` folder,
or, an app from before release folders, its `dist/` as committed — so
merging to `main` is publishing. CI (`.github/workflows/ci.yml`) checks each listed plugin inside
the app, checked out beside this repository at three refs:

- **floor**: the app at `v<minAppVersion>`. If this fails, the plugin needs a
  newer app than it claims, so raise `minAppVersion`. A row can't name an app
  that hasn't been released yet, so merge after the app release it needs.
- **release**: the newest app release. Also checks that `dist/` is what
  `src/` builds to now, and that the newest zip in `release/` is the plugin
  as committed.
- **main**: the app's `main`. On pull requests this is only a warning; the
  nightly run requires it, so an app change that breaks a plugin is caught
  before it ships.

At each ref the committed `dist/client.js`, and every part the plugin loads
on demand, is also loaded over the React and the SDK that app publishes: a
bundle can match its source and still throw as it loads.

A plugin tagged `experimental` is not built for every change. On a pull
request or a push to `main`, `scripts/ci-matrix.ts` puts it in the matrix
only when the change touches its folder — or when it cannot tell what
changed. The nightly run and a run started from the Actions tab build every
plugin, experimental or not, and so does `bun scripts/ci-matrix.ts` on your
own machine. The index check below covers every row and release folder in
every run, and the load check every built browser half.

`scripts/check-index.ts` checks each row against its package.json with the
app's own parsers: id, version and api must match, `dist/` must exist, and
every folder under `plugins/` must be listed, and a row's tags must be well
formed. It checks each `release/`
folder too: every zip `releases.json` lists is there with the checksum and
size it claims and holds the plugin and version its row says, nothing
unlisted is in the folder, the newest version is the one package.json
names, and no zip differs from the one `main` has.
`scripts/check-release.ts` checks that a plugin's newest zip holds the
manifest and the bundles in the tree. `scripts/check-load.ts` loads the
built browser halves, of every listed plugin or of the one named. Run the
scripts locally with the app checked out at `../specdriven-app`, or point
`SPECDRIVEN_APP` at another checkout:

```bash
bun scripts/check-index.ts
bun scripts/check-load.ts
bun scripts/check-dist.ts plugins/event-model
bun scripts/check-release.ts plugins/event-model
bun test scripts
```

Against an app from before release folders the release checks say they
were skipped: that app has no reader for them and installs `dist/`.

After changing a plugin's `src/`, raise its version and release it (see
Releases), which rebuilds `dist/` as `specdriven plugin build` does. The
scaffold's `.gitignore` leaves `dist/` out; a plugin listed here must not,
until every app that could install it reads release folders.

## Claude Agent SDK updates

`agent-claude` bundles the Claude Agent SDK. `.github/workflows/agent-sdk-update.yml`
runs every day (and from the Actions tab). When the SDK has a newer
[release](https://github.com/anthropics/claude-agent-sdk-typescript/releases),
it updates the dependency, pins the new binaries, checks that the SDK and
its release notes agree on the Claude Code version it is at parity with,
runs the type check and the tests, and releases a new patch version of
`agent-claude`. It then opens a pull request on `automation/claude-agent-sdk`,
or updates the one already open there, with the SDK's release notes in the
body.

The workflow opens its pull requests with the `SDK_UPDATE_TOKEN` secret: a
fine-grained personal access token for this repository only, with Contents
and Pull requests read and write (or a GitHub App token). Its pull requests
start CI, and it needs no Actions setting. Without the secret the workflow
falls back to its own `GITHUB_TOKEN`, which can open a pull request only
where "Allow GitHub Actions to create and approve pull requests" is on —
for this repository the SpecDriven organization holds that setting
(Organization settings → Actions → General) — and whose pull requests do
not start CI. The workflow is this repository's own: a new marketplace
gets `ci.yml` only.

## Your own marketplace

A company can keep its plugins in a marketplace of its own, a private
repository say. Create the repository on its git host first, empty, then in
the app go to Settings → Plugins → Marketplaces and choose Initialize
marketplace… with its git url. The app clones it, writes one commit to
`main` and pushes it, then adds the marketplace to the list. That commit holds:

- `marketplace.json` named after the repository, with no plugins yet
- a `README.md` for that marketplace (a README the host already put there
  is kept)
- `.github/workflows/ci.yml`, `scripts/` and `.gitignore`, copied from this
  repository as the app's copy of it has them

So the CI and scripts here are also the template every new marketplace
starts from: they must keep working with no plugins listed, which is why the
plugin job is skipped when the CI matrix is empty. A marketplace initialized
earlier keeps the copies it got; take later changes over by hand.

The SpecDriven marketplace (this repository) is always on the list and
cannot be removed; every other marketplace can.

## License

Apache License 2.0. See [LICENSE](LICENSE).
