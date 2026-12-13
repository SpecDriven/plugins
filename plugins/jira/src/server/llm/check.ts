// "A model is checked before it is trusted with tools"
// (specs/jira-integration/jira-pane.feature.md): the pane's chat works only
// with a model that calls the tools it is offered, so Settings can ask one
// to call a tool that does nothing and say whether it did.

import { clientFor } from "./models";
import type { ModelAccess } from "./types";

/** The tool a checked model is asked to call. */
export const PROBE_TOOL = "report_ready";

export interface ModelCheck {
  /** The model called the tool. */
  ok: boolean;
  /** What to tell the user. */
  message: string;
}

/** How long a model gets for the check. */
export const CHECK_TIMEOUT_MS = 120_000;

/** Ask a model to call one tool. A failure to reach it is thrown, as an LlmError. */
export async function checkModel(access: ModelAccess): Promise<ModelCheck> {
  let called = false;
  let said = "";
  for await (const event of clientFor(access).turn({
    system: `This is a check of whether you can call tools. Call the tool ${PROBE_TOOL} once, with no arguments, and write nothing else.`,
    messages: [{ role: "user", text: `Call the tool ${PROBE_TOOL} now.` }],
    tools: [{ name: PROBE_TOOL, description: "Report that tools can be called. Takes no arguments.", parameters: { type: "object", properties: {} } }],
    signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
  })) {
    if (event.type !== "done") continue;
    called = event.message.calls.some((c) => c.name === PROBE_TOOL);
    said = event.message.text.trim();
  }
  if (called) return { ok: true, message: `${access.model} answered and called the tool: it can drive the Jira pane.` };
  return {
    ok: false,
    message: `${access.model} answered in words where it was to call a tool${said ? ` ("${said.slice(0, 120)}")` : ""}: it cannot drive the Jira pane — pick a model that supports tool calling.`,
  };
}
