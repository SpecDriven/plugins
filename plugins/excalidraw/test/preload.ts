// Runs before every test file (bunfig.toml): the app's own preload — a
// pinned PATH, no log files — and settings folders of the run's own, so the
// app's loader never reads the developer's ~/.specdriven.

import "@specdriven/app/tests/helpers/preload";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SPECDRIVEN_ROOT = mkdtempSync(join(tmpdir(), "specdriven-excalidraw-root-"));
process.env.SPECDRIVEN_HOME = mkdtempSync(join(tmpdir(), "specdriven-excalidraw-home-"));
