# Claude agent

Claude Code in SpecDriven's coding agent pane: the chat the app drives over
the Claude Agent SDK, with its permission cards, slash commands, modes and
the account chip — and, in Settings, how the Claude the app starts signs in:
your Claude account (the claude.ai login driven from Settings), or an API
proxy with a token kept in the plugin's secret store on this device. It was
built into SpecDriven through 0.1.184; this plugin takes it over, installed
by the app itself where it finds `claude` on PATH.

It needs no `claude` command. Without one, the first email sign-in in
Settings → Claude downloads the Claude Code binary the Agent SDK publishes
for this platform from the npm registry, keeps it only if it matches the
integrity pinned in `src/binaries.json`, and stores it under
`~/.specdriven/claude-code/<sdk version>/<platform>/`. A `claude` on PATH
still comes first. After bumping `@anthropic-ai/claude-agent-sdk`, run
`bun scripts/pin-binaries.ts` to pin the new version's binaries and the
Claude Code release the SDK is at parity with (a test fails until the pins
match the dependency), then `bun scripts/check-sdk-parity.ts`, which checks
that the SDK, the pins and the SDK's release notes ("Updated to parity with
Claude Code v…") name the same Claude Code. The repository's
`agent-sdk-update` workflow does all of this every day and opens a pull
request when a newer SDK is out.

Each SDK release drives the Claude Code release it is at parity with, so
when the plugin is activated, and whenever Settings → Claude opens, it asks
the local Claude Code for its version (`claude --version`). A `claude`
older than the SDK's release is logged, and Settings → Claude asks to
update it with `claude update`. The binary the plugin fetches is the SDK's
own, so it always matches.

What it keeps: its settings under `pluginSettings["agent-claude"]` in the
app's settings.json (the sign-in mode, the proxy url, the pane's
first-response wait, the default model), adopting the top-level keys they had while built in;
the proxy token in the app's secret store (`~/.specdriven/secrets/`, or the
OS keychain in the desktop app); the downloaded Claude Code, when there was
no `claude`.

What it adds to the app: the `claude` provider on the agent registry; the
`/api/claude/*` routes behind Settings → Claude; the Claude section of the
Settings page.

An earlier session opened from the pane's Earlier sessions list is carried
on by its next message: the provider says it resumes conversations
(`capabilities.resume`), and a start that names one (`resume`, the id Claude
Code gave the conversation) runs Claude Code on it, in the folder and on
the model it ran in. An app from before that list never asks.

## Layout

```
src/host.ts            the host half: the provider, the settings adoption, the routes
src/client.tsx         the browser half: the Settings section
src/provider.ts        the AgentProvider over the Claude Agent SDK
src/auth.ts            how Claude signs in: proxy detection, the login, the --settings override
src/settings.ts        the plugin's settings values and the PUT body's validation
src/cli.ts             the Claude Code to run, and a test seam for its availability
src/binary.ts          Claude Code fetched from npm when there is no claude command
src/binaries.json      the pinned integrity of each platform's package and the SDK's Claude Code release (scripts/pin-binaries.ts)
src/claudeVersion.ts   the local Claude Code's version against the SDK's
src/ui/                the Settings section's React
test/                  bun test, against an app checkout
```

`@specdriven/host` and `@specdriven/client` are the app's own modules
(`src/plugins/sdk/` in the app); the build points them, and React, at shims
over what the running app publishes. `bun install` leaves the SDK's optional
per-platform packages out (bunfig.toml): the host bundle carries nothing
native, and a machine without `claude` fetches its binary at sign-in
instead (src/binary.ts).

## Tests

`bun test` runs against the app checkout beside this repository
(`../specdriven-app`, see tsconfig.json); `bun test --tsconfig-override
<a tsconfig extending it>` points at another. The tests mount the plugin on
the app's kernel the way the loader mounts an installed one (test/app.ts).
