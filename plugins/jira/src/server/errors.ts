// A call to Jira that failed, as the plugin says it: one sentence a person
// can act on, the HTTP status a route answers with, and — when the plugin
// knows what went wrong on the wire — the details for the error's box.

import type { FailureDetails } from "@specdriven/host";

/** A failed call, with the HTTP status so the route can pass it on. */
export class JiraError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: FailureDetails,
  ) {
    super(message);
  }
}
