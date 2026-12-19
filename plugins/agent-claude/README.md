# Claude agent

Claude Code in SpecDriven's coding agent pane: the chat the app drives over
the Claude Agent SDK, with its permission cards, slash commands, modes and
the account chip. Where its API calls go is not the plugin's to keep: it is
the Anthropic API server picked for "Claude Code" in Settings → AI (the
app's AI service, `requires: { "ai": "1" }`), whose address and key the
service hands over each time a Claude starts. With none picked, Claude Code
signs in on its own — as `claude` in a terminal set it up, with whatever its
own settings files say. Settings → Claude shows the same pick, and the model
and effort a new Claude starts on. It was built into SpecDriven through
0.1.184; this plugin takes it over, installed by the app itself where it
finds `claude` on PATH.

Before 2.0.0 the plugin kept an API proxy of its own (a url in its settings,
a token in its secret store) and drove the claude.ai email sign-in from
Settings. On its first start the kept proxy is handed to Settings → AI once —
a server with the token as its key, picked for Claude Code; the old values
stay where they were for a release.

It needs no `claude` command. Without one, the first Claude started
downloads the Claude Code binary the Agent SDK publishes for this platform
from the npm registry, keeps it only if it matches the integrity pinned in
`src/binaries.json`, and stores it under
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
app's settings.json (the default model and effort; a first-response wait
kept before 2.0.0 still counts), adopting the top-level keys they had while
built in; the downloaded Claude Code, when there was no `claude`. No address
and no key: those are Settings → AI's.

What it adds to the app: the `claude` provider on the agent registry; the
use "Claude Code" (`agent-claude.api`) on the AI service, answered only by an
Anthropic API server picked for it; the `/api/claude/*` routes behind
Settings → Claude; the Claude section of the Settings page.

An earlier session opened from the pane's Earlier sessions list is carried
on by its next message: the provider says it resumes conversations
(`capabilities.resume`), and a start that names one (`resume`, the id Claude
Code gave the conversation) runs Claude Code on it, in the folder and on
the model it ran in. An app from before that list never asks.

## Layout

```
src/host.ts            the host half: the provider, the use on the AI service, the settings adoption, the routes
src/aiServer.ts        the server Settings → AI picks for Claude Code, and the old proxy handed over
src/client.tsx         the browser half: the Settings section
src/provider.ts        the AgentProvider over the Claude Agent SDK
src/auth.ts            how Claude signs in: the --settings override for a server, Claude Code's own settings, auth status
src/settings.ts        the plugin's settings values and the PUT body's validation
src/cli.ts             the Claude Code to run, and a test seam for its availability
src/binary.ts          Claude Code fetched from npm when there is no claude command (src/cli.ts ensureClaude)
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
