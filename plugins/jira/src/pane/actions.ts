// What the Jira pane asks a site's MCP server for, beyond reading an issue
// (specs/jira-integration/jira-pane.feature.md "The tools for hours can be
// chosen", "An issue is changed only when confirmed"): the hours, and — for
// the chat — changing an issue and finding a field by its name. Named here
// for both halves: the host half finds a tool for each, Settings offers the
// choice.

export const HOURS_ACTIONS = ["search", "worklogs", "add", "edit", "remove", "whoami", "update", "fields"] as const;
export type HoursAction = (typeof HOURS_ACTIONS)[number];

/** What each action is, as Settings says it. */
export const ACTION_LABELS: Record<HoursAction, string> = {
  search: "Searches issues",
  worklogs: "Lists an issue's worklogs",
  add: "Adds a worklog",
  edit: "Changes a worklog",
  remove: "Deletes a worklog",
  whoami: "Says who is signed in",
  update: "Changes an issue",
  fields: "Finds a field by its name",
};
