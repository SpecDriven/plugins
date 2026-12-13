// The links as they are kept: which task each of a day's activities was
// work on, on this computer only.
//
//   ~/.specdriven/time-tracking/links.json
//
// Outside every data repository on purpose: a link is keyed by an app and a
// window title — the name of a document, a page, a chat — which is the
// person's own and must never be committed or pushed. Links are kept per
// data folder, since a link names a task's file in that folder.

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { Day, LinkSource } from "../shared";

export interface StoredLink {
  /** The task's file, or null: decided, and it is no task. */
  task: string | null;
  source: LinkSource;
  reason?: string;
  /** The model that decided an inferred link. */
  model?: string;
}

/** A day's links, by activity key (activities.ts). */
export type DayLinks = Record<string, StoredLink>;

interface LinksFile {
  version: 1;
  /** By data folder, then by day. */
  folders: Record<string, Record<Day, DayLinks>>;
}

/** The plugin's folder on this computer. */
export function timeTrackingHome(): string {
  return join(process.env.SPECDRIVEN_HOME || join(homedir(), ".specdriven"), "time-tracking");
}

const linksFile = () => join(timeTrackingHome(), "links.json");

const EMPTY = (): LinksFile => ({ version: 1, folders: {} });

function isLink(value: unknown): value is StoredLink {
  if (!value || typeof value !== "object") return false;
  const link = value as Record<string, unknown>;
  return (link.task === null || typeof link.task === "string") && (link.source === "inferred" || link.source === "manual");
}

/** The file as it reads; anything in it that is not a link is left out, and a file that does not parse is empty. */
async function load(): Promise<LinksFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(linksFile(), "utf8"));
  } catch {
    return EMPTY();
  }
  const folders = (parsed as { folders?: unknown } | null)?.folders;
  const file = EMPTY();
  if (!folders || typeof folders !== "object") return file;
  for (const [folder, days] of Object.entries(folders as Record<string, unknown>)) {
    if (!days || typeof days !== "object") continue;
    for (const [day, links] of Object.entries(days as Record<string, unknown>)) {
      if (!links || typeof links !== "object") continue;
      const kept = Object.fromEntries(Object.entries(links as Record<string, unknown>).filter(([, link]) => isLink(link)));
      if (Object.keys(kept).length > 0) ((file.folders[folder] ??= {})[day] = kept as DayLinks);
    }
  }
  return file;
}

/** Written beside itself and moved into place, so a crash mid-write leaves the old file. */
async function save(file: LinksFile): Promise<void> {
  const path = linksFile();
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(file, null, 2)}\n`, { mode: 0o600 });
  await rename(temp, path);
}

// One change at a time: each reads the file as the one before left it.
let queue: Promise<unknown> = Promise.resolve();

function change<T>(work: (file: LinksFile) => T): Promise<T> {
  const next = queue.then(async () => {
    const file = await load();
    const result = work(file);
    await save(file);
    return result;
  });
  queue = next.catch(() => {});
  return next;
}

/** A day's links in a data folder; none is `{}`. */
export async function dayLinks(folder: string, day: Day): Promise<DayLinks> {
  await queue;
  return (await load()).folders[folder]?.[day] ?? {};
}

/** The days of a data folder that hold a link, newest first, each with how many activities are linked to a task. */
export async function linkedDays(folder: string): Promise<{ day: Day; linked: number }[]> {
  await queue;
  const days = (await load()).folders[folder] ?? {};
  return Object.entries(days)
    .map(([day, links]) => ({ day, linked: Object.values(links).filter((l) => l.task !== null).length }))
    .sort((a, b) => b.day.localeCompare(a.day));
}

/**
 * Put links on a day. A link the person made is never replaced by the
 * model's: `keepManual` leaves those as they are.
 */
export function putLinks(
  folder: string,
  day: Day,
  links: Record<string, StoredLink>,
  opts: { keepManual?: boolean } = {},
): Promise<DayLinks> {
  return change((file) => {
    const kept = ((file.folders[folder] ??= {})[day] ??= {});
    for (const [key, link] of Object.entries(links)) {
      if (opts.keepManual && kept[key]?.source === "manual") continue;
      kept[key] = link;
    }
    return kept;
  });
}

/** Take links off a day: the named activity's, or every one of a source; a day left with none is dropped. */
export function removeLinks(folder: string, day: Day, which: { key: string } | { source: LinkSource }): Promise<DayLinks> {
  return change((file) => {
    const days = file.folders[folder];
    const kept = days?.[day];
    if (!days || !kept) return {};
    for (const [key, link] of Object.entries(kept)) {
      if ("key" in which ? key === which.key : link.source === which.source) delete kept[key];
    }
    if (Object.keys(kept).length === 0) delete days[day];
    if (Object.keys(days).length === 0) delete file.folders[folder];
    return kept;
  });
}
