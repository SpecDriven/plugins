// A day's report: its activities with the links kept for them, and the
// time those links add up to per task. Pure — the activities, the links and
// the tasks are read elsewhere and joined here.

import type { ActivityRow, AfkUse, Day, DayReport, TaskTotal, TimelineSpan } from "../shared";
import { activityKey, type Listed } from "./activities";
import type { DayLinks } from "./store";
import type { TaskInfo } from "./tasks";

/** What to call a task the Tasks tab no longer lists: its file's name, as words. */
const nameFromFile = (fileName: string) =>
  fileName
    .slice(fileName.lastIndexOf("/") + 1)
    .replace(/\.md$/, "")
    .replace(/-/g, " ");

/**
 * Join a day. `tasks` is null while the Tasks plugin is off: links made
 * earlier still count their time, under the names their files give.
 */
export function buildReport(
  day: Day,
  activities: Listed,
  links: DayLinks,
  tasks: TaskInfo[] | null,
  recorded: { timeline: TimelineSpan[]; afk: AfkUse } = { timeline: [], afk: "used" },
): DayReport {
  const byFile = new Map((tasks ?? []).map((t) => [t.fileName, t]));
  const totals = new Map<string, TaskTotal>();
  let linked = 0;
  let pending = 0;
  const rows: ActivityRow[] = activities.listed.map((activity) => {
    const link = links[activityKey(activity)];
    if (!link) {
      pending += 1;
      return activity;
    }
    if (link.task !== null) {
      linked += activity.seconds;
      const known = totals.get(link.task);
      if (known) {
        known.seconds += activity.seconds;
        known.activities += 1;
      } else {
        const task = byFile.get(link.task);
        totals.set(link.task, {
          fileName: link.task,
          name: task?.name ?? nameFromFile(link.task),
          ...(task?.project ? { project: task.project } : {}),
          ...(task?.done ? { done: true } : {}),
          ...(task?.estimate !== undefined ? { estimate: task.estimate } : {}),
          seconds: activity.seconds,
          activities: 1,
          ...(tasks !== null && !task ? { missing: true } : {}),
        });
      }
    }
    return {
      ...activity,
      link: { task: link.task, source: link.source, ...(link.reason ? { reason: link.reason } : {}) },
    };
  });
  return {
    day,
    total: activities.total,
    timeline: recorded.timeline,
    afk: recorded.afk,
    activities: rows,
    short: activities.short,
    tasks: [...totals.values()].sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name)),
    linked,
    pending,
    taskList: (tasks ?? []).map((t) => ({
      fileName: t.fileName,
      name: t.name,
      ...(t.project ? { project: t.project } : {}),
      ...(t.done ? { done: true } : {}),
    })),
    tasksOn: tasks !== null,
  };
}
