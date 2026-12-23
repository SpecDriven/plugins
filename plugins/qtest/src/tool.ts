// The tool the plugin claims in the app (the app's specs/app/plugins.feature
// .md "A plugin takes a tool's links as its own"), the same for both halves:
// `[qTest:TC-42](url)` lines are test cases and modules, never tickets.

/** The plugin's id, as its package.json names it; its record on a feature is kept under it. */
export const PLUGIN_ID = "qtest";

/** The tool as its link lines name it. */
export const QTEST_TOOL = "qTest";

/** What a ticket, or the project management tool, is refused with under that name. */
export const QTEST_REFUSAL = "qTest test cases have their own field — not a ticket tool.";
