// A row's tags in marketplace.json, and what CI does with one of them.
//
// A row may carry `"tags": ["atlassian", "experimental"]`: words that
// classify the plugin across categories. The app shows them on the row in
// the marketplace list, each in its own colour, and filters the list by
// them. One tag means something to the app and to CI:
//
//   experimental  the plugin is not listed until the user picks the tag,
//                 and CI does not build it on every pull request and push —
//                 only when the change touches its folder, and in the
//                 nightly and manually started runs.
//
// Read here from the raw index rather than with the app's parser, so the
// checks also hold against an app from before tags.

/** A tag: lowercase letters and digits, words joined by dashes. */
export const TAG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** The longest tag a row may carry: it is drawn as a chip on the row. */
export const TAG_MAX_LENGTH = 32;
/** The tag that keeps a plugin out of the list and out of the everyday CI run. */
export const EXPERIMENTAL = "experimental";

/** Why a row's `tags` cannot be used, one line per problem; empty when they can. */
export function tagProblems(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return ['"tags" is not a list'];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const tag of raw) {
    if (typeof tag !== "string") {
      problems.push(`the tag ${JSON.stringify(tag)} is not a string`);
    } else if (!TAG_PATTERN.test(tag)) {
      problems.push(`the tag "${tag}" is not lowercase words joined by dashes`);
    } else if (tag.length > TAG_MAX_LENGTH) {
      problems.push(`the tag "${tag}" is longer than ${TAG_MAX_LENGTH} characters`);
    } else if (seen.has(tag)) {
      problems.push(`the tag "${tag}" is listed twice`);
    }
    if (typeof tag === "string") seen.add(tag);
  }
  return problems;
}

/** A row's usable tags, in the order the index has them. */
export function rowTags(row: { tags?: unknown }): string[] {
  if (!Array.isArray(row.tags)) return [];
  const tags: string[] = [];
  for (const tag of row.tags) {
    if (typeof tag === "string" && TAG_PATTERN.test(tag) && !tags.includes(tag)) tags.push(tag);
  }
  return tags;
}

/** The CI run a matrix is made for. */
export interface CiRun {
  /** `GITHUB_EVENT_NAME`; absent for a run on a developer's machine. */
  event?: string;
  /** The files the change touches, relative to the repository; null when that is not known. */
  changed?: readonly string[] | null;
}

/** The events that run for every change, where an experimental plugin is left out. */
const EVERY_CHANGE = ["pull_request", "push"];

/**
 * Whether a run builds the plugin in `dir`. Every run builds a plugin that
 * is not experimental. An experimental one is built by the nightly run, by
 * a run started by hand or on a developer's machine, and by a pull request
 * or push that touches its folder — or whose files cannot be told, since
 * leaving out a plugin that did change would let it merge unchecked.
 */
export function builtBy(run: CiRun, tags: readonly string[], dir: string): boolean {
  if (!tags.includes(EXPERIMENTAL)) return true;
  if (!run.event || !EVERY_CHANGE.includes(run.event)) return true;
  if (!run.changed) return true;
  const folder = `${dir.replace(/\/+$/, "")}/`;
  return run.changed.some((file) => file.startsWith(folder));
}
