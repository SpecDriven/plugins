// Runs before every test file (bunfig.toml): the app's own preload — a
// pinned PATH, no log files — and settings folders of the run's own, so a
// mounted plugin never reads the developer's ~/.specdriven, where the real
// sessions and their browser profiles live. The ports start far from 8888
// for the same reason: a developer's own sessions may be open.

import "@specdriven/app/tests/helpers/preload";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SPECDRIVEN_ROOT = mkdtempSync(join(tmpdir(), "specdriven-tokenless-root-"));
process.env.SPECDRIVEN_HOME = mkdtempSync(join(tmpdir(), "specdriven-tokenless-home-"));
process.env.TOKENLESS_PROXY_BASE_PORT = "48880";
delete process.env.TOKENLESS_PROXY_PLAYWRIGHT;
delete process.env.TOKENLESS_PROXY_REGISTRY;
