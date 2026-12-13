// Runs before every test file (bunfig.toml): the app's own preload — a
// pinned PATH, no log files — and settings folders of the run's own, so a
// mounted plugin never reads the developer's ~/.specdriven, where their
// real links are kept, and never calls the ActivityWatch or the LM Studio
// that may be running on the developer's computer: every test points the
// plugin at servers of its own (test/fakes.ts).

import "@specdriven/app/tests/helpers/preload";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SPECDRIVEN_ROOT = mkdtempSync(join(tmpdir(), "specdriven-time-root-"));
process.env.SPECDRIVEN_HOME = mkdtempSync(join(tmpdir(), "specdriven-time-home-"));
