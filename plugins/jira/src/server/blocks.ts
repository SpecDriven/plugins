// The views the host half puts in the Jira pane
// (specs/jira-integration/jira-pane.feature.md "The chat shows views, never
// writes"): each a block of a known kind, made here from what the site's
// server answered — never from what a model wrote — and stamped with when
// Jira was read for it.

import { randomUUID } from "node:crypto";
import { BLOCK_VERSION, type Failure, type IssueBlock, type IssueRow, type IssuesBlock, type NoteBlock } from "../pane/protocol";
import { JiraError } from "./errors";
import type { IssueView } from "./hours";

const stamp = () => ({ v: BLOCK_VERSION, id: randomUUID(), asOf: new Date().toISOString() });

export const issuesBlock = (site: string, title: string, issues: IssueRow[]): IssuesBlock => ({ ...stamp(), kind: "issues", site, title, issues });

export const issueBlock = (site: string, view: IssueView): IssueBlock => ({ ...stamp(), kind: "issue", site, ...view });

export const noteBlock = (tone: NoteBlock["tone"], text: string, details?: Failure): NoteBlock => ({
  ...stamp(),
  kind: "note",
  tone,
  text,
  ...(details ? { details } : {}),
});

/** A failure as a route answers it: the sentence, what went wrong on the wire when that is known, and the status. */
export function failure(e: unknown): { status: number; body: { error: string; details?: Failure } } {
  const error = e instanceof Error ? e.message : String(e);
  if (e instanceof JiraError) return { status: e.status, body: { error, ...(e.details ? { details: e.details } : {}) } };
  return { status: 500, body: { error } };
}
