// The Time tracking tab: its sidebar of days and the pane of the one that
// is open — how long the day was, the time its linked activities add up to
// per task, and the activities themselves, each with the task the model (or
// the person) linked it to and a picker to say otherwise.

import { useEffect, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Sparkles, Square } from "lucide-react";
import { Breadcrumbs, PageSkeleton, Tooltip } from "@specdriven/client";
import {
  dayLabel,
  dayOf,
  formatDuration,
  isDay,
  recentDays,
  shiftDay,
  type ActivityRow,
  type Day,
  type DayReport,
  type Status,
  type TaskOption,
  type TaskTotal,
} from "../shared";
import { taskHref, timePath } from "../route";
import { ActivityWatchSetup } from "./Setup";
import { Timeline } from "./Timeline";
import { useSetup } from "./setupStore";
import { time, useTime } from "./store";

const TITLE = "Time tracking";
/** The days the sidebar always lists, today first. */
export const RECENT_DAYS = 14;

/** A plain click navigates in the page; a modified one is the browser's (new tab, new window). */
function spaClick(e: MouseEvent, go: () => void) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go();
}

// ---- The picker: which task an activity was ----

const UNDECIDED = "";
const NO_TASK = "none";

/** The tasks grouped as the Tasks tab groups them: those in no project first, then each project's. */
export function taskGroups(tasks: TaskOption[]): { project: string | null; tasks: TaskOption[] }[] {
  const groups = new Map<string | null, TaskOption[]>();
  for (const task of tasks) {
    const key = task.project ?? null;
    groups.set(key, [...(groups.get(key) ?? []), task]);
  }
  return [...groups].map(([project, list]) => ({ project, tasks: list })).sort((a, b) => Number(a.project !== null) - Number(b.project !== null));
}

const optionLabel = (task: TaskOption) => (task.done ? `${task.name} (done)` : task.name);

function TaskPicker({
  day,
  activity,
  tasks,
  tasksOn,
  disabled,
}: {
  day: Day;
  activity: ActivityRow;
  tasks: TaskOption[];
  /** Whether the Tasks plugin answered: off, a link's task is not gone, only not listed. */
  tasksOn: boolean;
  disabled: boolean;
}) {
  const link = activity.link;
  const value = !link ? UNDECIDED : link.task === null ? NO_TASK : link.task;
  // A link to a task the Tasks tab no longer lists still shows what it names.
  const gone = link?.task && !tasks.some((t) => t.fileName === link.task) ? link.task : null;
  const pick = (next: string) => {
    const ref = { app: activity.app, title: activity.title };
    if (next === UNDECIDED) void time.unlink(day, ref);
    else void time.link(day, ref, next === NO_TASK ? null : next);
  };
  return (
    <select
      className={`tt-picker${value === UNDECIDED ? " tt-picker-undecided" : ""}`}
      aria-label={`Task for ${activity.app}${activity.title ? `: ${activity.title}` : ""}`}
      value={value}
      disabled={disabled}
      onChange={(e) => pick(e.target.value)}
    >
      <option value={UNDECIDED}>Not decided</option>
      <option value={NO_TASK}>No task</option>
      {gone && (
        <option value={gone}>
          {gone.replace(/^tasks\//, "").replace(/\.md$/, "")}
          {tasksOn ? " (no longer a task)" : ""}
        </option>
      )}
      {taskGroups(tasks).map(({ project, tasks: list }) =>
        project === null ? (
          list.map((t) => (
            <option key={t.fileName} value={t.fileName}>
              {optionLabel(t)}
            </option>
          ))
        ) : (
          <optgroup key={project} label={project}>
            {list.map((t) => (
              <option key={t.fileName} value={t.fileName}>
                {optionLabel(t)}
              </option>
            ))}
          </optgroup>
        ),
      )}
    </select>
  );
}

// ---- The pane: one day ----

function Stat({ label, seconds, hint }: { label: string; seconds: number; hint?: string }) {
  return (
    <div className="tt-stat">
      <span className="tt-stat-value">{formatDuration(seconds)}</span>
      <span className="tt-stat-label">{label}</span>
      {hint && <span className="tt-stat-hint">{hint}</span>}
    </div>
  );
}

function TaskTotals({ tasks, total }: { tasks: TaskTotal[]; total: number }) {
  const longest = Math.max(1, ...tasks.map((t) => t.seconds));
  return (
    <ul className="tt-tasks">
      {tasks.map((task) => (
        <li key={task.fileName} className="tt-task">
          <span className="tt-task-head">
            {task.missing ? (
              <span className="tt-task-name">{task.name}</span>
            ) : (
              <a className="tt-task-name" href={taskHref(task.fileName)}>
                {task.name}
              </a>
            )}
            {task.project && <span className="tt-chip">{task.project}</span>}
            {task.done && <span className="tt-chip">Done</span>}
            {task.missing && <span className="tt-chip tt-chip-warn">No longer a task</span>}
            <span className="tt-task-time">{formatDuration(task.seconds)}</span>
          </span>
          <span className="tt-bar" aria-hidden="true">
            <span style={{ width: `${Math.max(2, Math.round((task.seconds / longest) * 100))}%` }} />
          </span>
          <span className="tt-task-sub">
            {task.activities === 1 ? "1 activity" : `${task.activities} activities`}
            {total > 0 && ` · ${Math.round((task.seconds / total) * 100)}% of the day`}
            {task.estimate !== undefined && ` · estimated ${formatDuration(task.estimate * 60)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Said above a day whose AFK watcher was left out. */
export const AFK_STUCK_NOTE =
  "ActivityWatch’s AFK watcher saw nobody at the keyboard all day while the window in front kept changing, so it is stuck and was left out: the day counts every window that was in front, except the lock screen.";

/** What stands between the day and its links, said once above the lists; null when nothing does. */
export function linkingNote(report: DayReport, status: Status | null): string | null {
  if (!report.tasksOn) return "Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks.";
  if (report.taskList.length === 0) return "There are no tasks to link to yet. Add one on the Tasks tab.";
  if (status && !status.lmStudio.ok && report.pending > 0) {
    return `${status.lmStudio.error ?? "LM Studio is not answering."} You can still link activities by hand below.`;
  }
  return null;
}

function DayBody({ report, status, busy }: { report: DayReport; status: Status | null; busy: boolean }) {
  const note = linkingNote(report, status);
  const inferred = report.activities.filter((a) => a.link?.source === "inferred").length;
  if (report.total === 0) {
    return <p className="empty">ActivityWatch recorded nothing on this day.</p>;
  }
  return (
    <>
      {report.afk === "stuck" && <p className="hint tt-afk-note">{AFK_STUCK_NOTE}</p>}
      <Timeline spans={report.timeline} />

      <section className="tt-stats" aria-label="The day">
        <Stat label="At the computer" seconds={report.total} />
        <Stat label="Linked to tasks" seconds={report.linked} />
        <Stat
          label="Not linked"
          seconds={Math.max(0, report.total - report.linked)}
          {...(report.pending > 0 ? { hint: `${report.pending} not decided yet` } : {})}
        />
      </section>

      {note && <p className="hint tt-note">{note}</p>}

      <section aria-label="Time per task">
        <h2 className="tt-heading">Time per task</h2>
        {report.tasks.length > 0 ? (
          <TaskTotals tasks={report.tasks} total={report.total} />
        ) : (
          <p className="empty">
            No activity is linked to a task yet.
            {report.tasksOn && report.taskList.length > 0 && " “Link to tasks” asks the model in LM Studio which task each activity was work on."}
          </p>
        )}
      </section>

      <section aria-label="Activities">
        <div className="tt-heading-row">
          <h2 className="tt-heading">Activities</h2>
          {inferred > 0 && (
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void time.forgetInferred(report.day)}>
              Forget the model’s links
            </button>
          )}
        </div>
        <table className="tt-table">
          <thead>
            <tr>
              <th scope="col">Activity</th>
              <th scope="col" className="tt-col-time">
                Time
              </th>
              <th scope="col" className="tt-col-task">
                Task
              </th>
            </tr>
          </thead>
          <tbody>
            {report.activities.map((activity) => (
              <tr key={`${activity.app}\n${activity.title}`}>
                <td className="tt-activity">
                  <span className="tt-app">{activity.app}</span>
                  <span className="tt-title" title={activity.title}>
                    {activity.title || "(no title)"}
                  </span>
                </td>
                <td className="tt-col-time">{formatDuration(activity.seconds)}</td>
                <td className="tt-col-task">
                  <span className="tt-link">
                    <TaskPicker day={report.day} activity={activity} tasks={report.taskList} tasksOn={report.tasksOn} disabled={busy} />
                    {activity.link?.source === "inferred" ? (
                      <Tooltip label={activity.link.reason ? `The model: ${activity.link.reason}` : "Linked by the model"}>
                        <span className="tt-by" role="img" aria-label="Linked by the model">
                          <Sparkles size={13} aria-hidden="true" />
                        </span>
                      </Tooltip>
                    ) : (
                      <span className="tt-by" aria-hidden="true" />
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.short.count > 0 && (
          <p className="hint tt-short">
            {report.short.count === 1 ? "1 shorter activity" : `${report.short.count} shorter activities`}, {formatDuration(report.short.seconds)}{" "}
            together, are not listed and count as not linked.
          </p>
        )}
      </section>
    </>
  );
}

export interface TimePaneProps {
  /** The day on screen. */
  day: Day;
  onNavigate: (day: Day | null, opts?: { push?: boolean }) => void;
  /** Today, for the tests; the clock's otherwise. */
  today?: Day;
}

export function TimePane({ day, onNavigate, today = dayOf(new Date()) }: TimePaneProps) {
  const store = useTime();
  useEffect(() => {
    void time.loadDay(day);
  }, [day]);
  useEffect(() => {
    void time.loadStatus();
    void time.loadDays();
  }, []);

  const report = store.reports[day];
  const error = store.errors[day];
  const running = store.run?.day === day ? store.run : null;
  // What a check found wrong stays on screen over a day that reads all the same (no window titles, say).
  const { validation } = useSetup();
  // An empty today is looked into as well: ActivityWatch may be running and still count no time.
  const setupOpen = (!!validation && !validation.ok) || (day === today && report?.total === 0);
  const go = (to: Day) => onNavigate(to === today ? null : to, { push: true });
  const canLink = !!report && report.tasksOn && report.taskList.length > 0 && report.pending > 0 && !store.run;

  return (
    <div className="app-page tt-pane">
      <header className="editor-bar page-header">
        <Breadcrumbs items={[{ label: TITLE }]} tail={<span className="crumb current plain">{dayLabel(day, today)}</span>} />
        <div className="editor-actions page-actions">
          <Tooltip label="The day before">
            <button type="button" className="ibtn" aria-label="The day before" onClick={() => go(shiftDay(day, -1))}>
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip label="The day after">
            <button type="button" className="ibtn" aria-label="The day after" disabled={day >= today} onClick={() => go(shiftDay(day, 1))}>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip label="Read the day again">
            <button
              type="button"
              className="ibtn"
              aria-label="Read the day again"
              disabled={!!store.loading[day] || !!running}
              onClick={() => {
                void time.loadDay(day);
                void time.loadStatus();
              }}
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </Tooltip>
          {running ? (
            <button type="button" className="btn btn-secondary" disabled={running.stopping} onClick={() => time.stop()}>
              <Square size={13} aria-hidden="true" /> {running.stopping ? "Stopping…" : "Stop"}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={!canLink} onClick={() => void time.infer(day)}>
              <Sparkles size={14} aria-hidden="true" /> Link to tasks
            </button>
          )}
        </div>
      </header>
      <div className="app-page-body">
        <div className="tt-content">
          {running && (
            <p className="tt-progress" role="status">
              <Sparkles size={13} aria-hidden="true" /> Asking {store.status?.lmStudio.model ?? "the model"} which task each activity was work on…{" "}
              {report ? `${report.pending} to go.` : ""}
            </p>
          )}
          {(error || setupOpen) && (
            <div className="tt-problem">
              {error && <p className="error">{error}</p>}
              {error && (
                <p className="hint">
                  The day’s activity is read from ActivityWatch on this computer, which has to be running; its address is in Settings → Time
                  tracking.
                </p>
              )}
              <ActivityWatchSetup
                key={day}
                onReady={() => {
                  void time.loadDay(day);
                  void time.loadStatus();
                }}
              />
            </div>
          )}
          {report ? <DayBody report={report} status={store.status} busy={!!store.run} /> : !error && <PageSkeleton cards={2} />}
        </div>
      </div>
    </div>
  );
}

// ---- The sidebar: the days, listed ----

/** The days the sidebar lists, newest first: the recent ones, and any older day that holds links. */
export function sidebarDays(today: Day, linked: { day: Day }[], active: Day | null): Day[] {
  const days = new Set(recentDays(today, RECENT_DAYS));
  for (const { day } of linked) days.add(day);
  if (active) days.add(active);
  return [...days].sort((a, b) => b.localeCompare(a));
}

export interface TimeSidebarProps {
  /** The day on screen, when the tab has the pane. */
  active: Day | null;
  onNavigate: (day: Day | null, opts?: { push?: boolean }) => void;
  today?: Day;
}

export function TimeSidebar({ active, onNavigate, today = dayOf(new Date()) }: TimeSidebarProps) {
  const store = useTime();
  useEffect(() => {
    void time.loadDays();
  }, []);
  const linked = new Map(store.linkedDays.map((d) => [d.day, d.linked]));
  const go = (day: Day) => onNavigate(day === today ? null : day, { push: true });

  return (
    <div className="side-panel page-list" role="tabpanel" id="side-panel-time-tracking" aria-labelledby="side-tab-time-tracking">
      <div className="sidebar-actions tt-jump">
        <input
          type="date"
          aria-label="Go to a day"
          max={today}
          value={active ?? today}
          onChange={(e) => {
            if (isDay(e.target.value) && e.target.value <= today) go(e.target.value);
          }}
        />
      </div>
      <div className="page-rows">
        {sidebarDays(today, store.linkedDays, active).map((day) => {
          const report = store.reports[day];
          const count = linked.get(day) ?? 0;
          return (
            <div key={day} className="page-row">
              <a
                href={timePath({ day: day === today ? null : day })}
                className={`page-entry tt-entry${day === active ? " active" : ""}`}
                aria-current={day === active ? "page" : undefined}
                title={count > 0 ? `${count === 1 ? "1 activity" : `${count} activities`} linked to tasks` : undefined}
                onClick={(e) => spaClick(e, () => go(day))}
              >
                <span className={`tt-dot${count > 0 ? " tt-dot-linked" : ""}`} aria-hidden="true" />
                <span className="tt-entry-name">{dayLabel(day, today)}</span>
                {report && <span className="tt-entry-time">{formatDuration(report.total)}</span>}
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
