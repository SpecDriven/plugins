// The tasks an activity can be linked to: the Tasks plugin's own, asked of
// its list route (`GET /api/tasks`) the way its tab asks — so the order, the
// projects and what counts as a task are the Tasks plugin's to decide, and
// while it is switched off there are none. What the model is told about a
// task beyond its name is the start of the task's own text, read from its
// markdown in the data folder.

import { join } from "node:path";
import { readTextFile, type RouteRegistry } from "@specdriven/host";

export interface TaskInfo {
  /** `tasks/ship.md`, `tasks/website/hero.md`: what a link names. */
  fileName: string;
  name: string;
  /** The project the task is in, by the name its page is headed with. */
  project?: string;
  done?: boolean;
  /** The estimate in minutes, when the task carries one. */
  estimate?: number;
  /** The start of the task's text, on one line; empty for a task that is only a name. */
  excerpt: string;
}

const TASKS_ROUTE = "/api/tasks";
export const EXCERPT_CHARS = 240;

/** A file the tasks' list names is under `tasks/` and never climbs out of it. */
const isTaskFile = (fileName: string) =>
  fileName.startsWith("tasks/") && fileName.endsWith(".md") && !fileName.split("/").includes("..");

/**
 * A task's text for the model: its body without the heading and the
 * metadata lines under it (`**Assigned:** …`, `**Status:** Done`), markdown
 * links as their words, on one line, cut at a word.
 */
export function taskExcerpt(markdown: string, max = EXCERPT_CHARS): string {
  const body = markdown
    .split("\n")
    .filter((line) => !/^\s*#\s/.test(line) && !/^\s*\*\*[^*:]+:\*\*/.test(line))
    .join(" ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]+/g, "")
    .replace(/[>#|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (body.length <= max) return body;
  const cut = body.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

interface Listing {
  pages?: unknown;
  projects?: unknown;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** The project a task's file is in: the listed project whose folder holds it most closely. */
function projectOf(fileName: string, projects: { folder: string; name: string }[]): string | undefined {
  const folder = fileName.slice(0, fileName.lastIndexOf("/"));
  return projects
    .filter((p) => folder === p.folder || folder.startsWith(`${p.folder}/`))
    .sort((a, b) => b.folder.length - a.folder.length)[0]?.name;
}

/**
 * The tasks, in the Tasks tab's order — or null while the Tasks plugin is
 * off, when its route is not there. `req` is the request being answered:
 * the list is asked on its behalf, in the same folder.
 */
export async function readTasks(routes: RouteRegistry, req: Request, dir: string): Promise<TaskInfo[] | null> {
  const match = routes.match("GET", TASKS_ROUTE);
  if (!match) return null;
  const res = await match.handler(new Request(new URL(TASKS_ROUTE, req.url), { headers: req.headers }), match.params);
  if (!res.ok) return null;
  const listing = (await res.json().catch(() => null)) as Listing | null;
  const projects = (Array.isArray(listing?.projects) ? listing.projects : []).flatMap((p) => {
    const row = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    return text(row.folder) && text(row.name) ? [{ folder: text(row.folder), name: text(row.name) }] : [];
  });
  const pages = Array.isArray(listing?.pages) ? listing.pages : [];
  const tasks: TaskInfo[] = [];
  for (const raw of pages) {
    const page = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const fileName = text(page.fileName);
    if (!isTaskFile(fileName)) continue;
    const project = projectOf(fileName, projects);
    const markdown = (await readTextFile(join(dir, fileName)).catch(() => null)) ?? "";
    tasks.push({
      fileName,
      name: text(page.name) || fileName.slice(fileName.lastIndexOf("/") + 1, -3),
      ...(project ? { project } : {}),
      ...(page.done === true ? { done: true } : {}),
      ...(typeof page.estimate === "number" ? { estimate: page.estimate } : {}),
      excerpt: taskExcerpt(markdown),
    });
  }
  return tasks;
}
