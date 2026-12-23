// The qTest link fields' rules (specs/external-links/qtest-test-cases
// .feature.md "Link a qTest test case to a feature", "The test case id comes
// from the url when the url gives it away"): a url and a test case id make
// one link under the tool qTest. A qTest url names the test case by its
// internal number, not by the TC-42 people know it by, so the id is read off
// the url only when the url spells it out. No DOM, so the rules are tested
// on their own.

import { isExternalLink, type ExternalLink } from "@specdriven/client";
import { QTEST_TOOL } from "../tool";

/** The two fields as typed, before they make a link. */
export interface CaseDraft {
  ticket: string;
  url: string;
}

export const EMPTY_DRAFT: CaseDraft = { ticket: "", url: "" };

export function draftOf(link: ExternalLink | null | undefined): CaseDraft {
  return link ? { ticket: link.ticket, url: link.url } : EMPTY_DRAFT;
}

export function isBlankDraft(draft: CaseDraft): boolean {
  return !draft.ticket.trim() && !draft.url.trim();
}

/** A qTest test case id: TC-42, as qTest mints them. */
const CASE_ID = /\b(TC-\d+)\b/i;

/** The TC-42 id a qTest url gives away, or "" when it names none. */
export function caseIdFromUrl(url: string): string {
  let text = url.trim();
  try {
    text = decodeURIComponent(text);
  } catch {
    // A malformed escape: read the url as typed.
  }
  return text.match(CASE_ID)?.[1]?.toUpperCase() ?? "";
}

/**
 * The draft with a new url: the test case id follows the url while it is
 * still empty or still the one the old url gave — an id typed by hand stays.
 */
export function withUrl(draft: CaseDraft, url: string): CaseDraft {
  const followed = !draft.ticket.trim() || draft.ticket === caseIdFromUrl(draft.url);
  return { url, ticket: followed ? caseIdFromUrl(url) : draft.ticket };
}

export interface ResolvedDraft {
  /** The link the fields hold; null when both are empty (no link). */
  link: ExternalLink | null;
  /** Set when the fields hold something that is not a link yet. */
  error?: string;
}

/** The link a draft makes. Anything partial is an error, which blocks a save rather than being written half-done. */
export function resolveDraft(draft: CaseDraft): ResolvedDraft {
  const ticket = draft.ticket.trim();
  const url = draft.url.trim();
  if (!ticket && !url) return { link: null };
  if (!url) return { link: null, error: "Enter the test case's url." };
  if (!ticket) return { link: null, error: "Enter the test case id (TC-42)." };
  if (!/^https?:\/\/\S+$/.test(url)) return { link: null, error: `Not a web link: "${url}"` };
  const link = { program: QTEST_TOOL, ticket, url };
  if (!isExternalLink(link)) {
    return {
      link: null,
      error: "The test case id can't contain brackets, and the url can't contain spaces or parentheses.",
    };
  }
  return { link };
}
