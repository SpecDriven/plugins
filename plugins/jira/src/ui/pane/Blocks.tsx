// The views of the Jira pane (specs/jira-integration/jira-pane.feature.md):
// a list of issues with their logged hours, an issue with its sub-tasks,
// its worklogs and the form that logs more, a worklog the model proposed
// and a change to an issue it proposed — each written only when its button
// is pressed — and a note. Each shows what the plugin's host half read from
// Jira; a kind this version does not know is one quiet line.

import { useState } from "react";
import { FailureLine } from "@specdriven/client";
import { dayOf, dayStarted, readDay, readDuration, sayDuration } from "../../pane/duration";
import type { Block, ChangeBlock, ChangeValue, Failure, IssueBlock, IssueRow, IssuesBlock, NoteBlock, ProposalBlock, Worklog, WorklogDraft } from "../../pane/protocol";
import { confirmProposal, deleteWorklog, dismissProposal, openIssue, saveWorklog, type Outcome } from "./store";

/** A logged time as a cell shows it: "—" where the site gave none. */
export const hours = (seconds: number | null): string => (seconds === null ? "—" : seconds === 0 ? "0h" : sayDuration(seconds));

/** When Jira was read, as a view's foot says it. */
function asOf(when: string): string {
  const at = new Date(when);
  return Number.isNaN(at.getTime()) ? "" : at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function Refusal({ problem }: { problem: Outcome }) {
  if (!problem) return null;
  return <FailureLine service="Jira" error={problem.error} details={problem.details ?? null} />;
}

/** Run a button's work, keeping which one is busy and what was refused. */
function useAct() {
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<Outcome>(null);
  const act = async (what: string, run: () => Promise<Outcome>): Promise<boolean> => {
    setBusy(what);
    setProblem(null);
    const outcome = await run();
    setBusy(null);
    setProblem(outcome);
    return outcome === null;
  };
  return { busy, problem, setProblem, act };
}

/** "The Jira tab lists my open issues with their logged hours": a row an issue, its Σ time, and the way into it. */
export function IssueTable({ site, issues, onOpen }: { site: string; issues: IssueRow[]; onOpen?: (site: string, key: string) => void }) {
  if (issues.length === 0) return <p className="hint jira-pane-empty">No issues.</p>;
  return (
    <table className="jira-issues">
      <thead>
        <tr>
          <th>Issue</th>
          <th>Summary</th>
          <th>Status</th>
          <th className="jira-num" title="Logged on the issue and its sub-tasks">
            Logged
          </th>
        </tr>
      </thead>
      <tbody>
        {issues.map((issue) => (
          <tr key={issue.key}>
            <td>
              <button className="link" onClick={() => onOpen?.(site, issue.key)} aria-label={`Show the hours of ${issue.key}`}>
                {issue.key}
              </button>
            </td>
            <td>{issue.summary}</td>
            <td>{issue.status}</td>
            <td className="jira-num">{hours(issue.totalSeconds ?? issue.spentSeconds)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Foot({ site, when }: { site: string; when: string }) {
  return (
    <p className="hint jira-block-foot">
      {site}
      {asOf(when) && ` · read at ${asOf(when)}`}
    </p>
  );
}

export function IssuesView({ block }: { block: IssuesBlock }) {
  const { problem, act } = useAct();
  return (
    <section className="jira-block" aria-label={block.title}>
      <h3>{block.title}</h3>
      <IssueTable site={block.site} issues={block.issues} onOpen={(site, key) => void act(key, () => openIssue(site, key))} />
      <Refusal problem={problem} />
      <Foot site={block.site} when={block.asOf} />
    </section>
  );
}

/** What a worklog form holds, checked as the plugin will check it ("Time is typed as hours and minutes"). */
export function draftProblem(time: string, date: string, now = new Date()): string | null {
  const read = readDuration(time);
  if (!read.ok) return read.error;
  const day = readDay(date, now);
  return day.ok ? null : day.error;
}

/** The fields of a worklog: its time, its day and its comment. */
export function WorklogFields({
  label,
  time,
  date,
  comment,
  onChange,
  disabled,
  noComment,
}: {
  /** What the fields are of, for their names: "ABC-1". */
  label: string;
  time: string;
  date: string;
  comment: string;
  onChange: (next: { time: string; date: string; comment: string }) => void;
  disabled?: boolean;
  /** The site's server takes no comment with a worklog: no field for one. */
  noComment?: boolean;
}) {
  return (
    <div className="jira-worklog-fields">
      <input
        aria-label={`Time spent on ${label}`}
        className="jira-time"
        value={time}
        placeholder="1h 30m"
        disabled={disabled}
        onChange={(e) => onChange({ time: e.target.value, date, comment })}
      />
      <input
        aria-label={`Day of the work on ${label}`}
        type="date"
        value={date}
        disabled={disabled}
        onChange={(e) => onChange({ time, date: e.target.value, comment })}
      />
      {noComment ? (
        <span className="hint">No comment: this site&apos;s MCP server logs the time without one.</span>
      ) : (
        <input
          aria-label={`Comment on the work on ${label}`}
          className="jira-comment"
          value={comment}
          placeholder="What was done (optional)"
          disabled={disabled}
          onChange={(e) => onChange({ time, date, comment: e.target.value })}
        />
      )}
    </div>
  );
}

const blank = () => ({ time: "", date: dayOf(new Date()), comment: "" });

/** "An issue shows its hours, its sub-tasks' and its worklogs", and "Hours are logged from an issue's form". */
export function IssueView({ block }: { block: IssueBlock }) {
  const { issue, site, can, worklogs } = block;
  const { busy, problem, setProblem, act } = useAct();
  const [form, setForm] = useState(blank);
  /** The worklog being changed, with what its fields hold. */
  const [editing, setEditing] = useState<{ id: string; time: string; date: string; comment: string } | null>(null);
  /** The worklog whose Delete waits for its second press. */
  const [deleting, setDeleting] = useState<string | null>(null);
  const draft = (fields: { time: string; date: string; comment: string }, worklogId?: string): WorklogDraft => ({
    site,
    key: issue.key,
    ...(worklogId ? { worklogId } : {}),
    ...fields,
  });
  const save = async (fields: { time: string; date: string; comment: string }, worklogId?: string) => {
    const wrong = draftProblem(fields.time, fields.date);
    if (wrong) return setProblem({ error: wrong });
    if (await act(worklogId ? `save ${worklogId}` : "log", () => saveWorklog(draft(fields, worklogId), block.id))) {
      if (worklogId) setEditing(null);
      else setForm(blank());
    }
  };
  const edit = (w: Worklog) => {
    setDeleting(null);
    setEditing({ id: w.id, time: sayDuration(w.seconds), date: dayStarted(w.started) || dayOf(new Date()), comment: w.comment });
  };
  const remove = async (w: Worklog) => {
    if (deleting !== w.id) return setDeleting(w.id);
    await act(`delete ${w.id}`, () => deleteWorklog(draft({ time: "", date: "", comment: "" }, w.id), block.id));
    setDeleting(null);
  };
  const own = issue.spentSeconds;
  const all = issue.totalSeconds ?? own;
  return (
    <section className="jira-block jira-issue" aria-label={`${issue.key} ${issue.summary}`}>
      <header className="jira-issue-head">
        <h3>
          <a href={issue.url} target="_blank" rel="noreferrer">
            {issue.key}
          </a>{" "}
          {issue.summary}
        </h3>
        <button className="link" disabled={busy !== null} onClick={() => void act("refresh", () => openIssue(site, issue.key, block.id))}>
          {busy === "refresh" ? "Reading…" : "Refresh"}
        </button>
      </header>
      <p className="jira-issue-total">
        <strong>{hours(all)}</strong> logged
        {issue.subtasks.length > 0 && (
          <span className="hint">
            {" "}
            — {hours(own)} on {issue.key} itself, the rest on its sub-tasks
          </span>
        )}
        <span className="hint">
          {" "}
          · {issue.type} · {issue.status}
        </span>
      </p>
      {issue.subtasks.length > 0 && (
        <>
          <h4>Sub-tasks</h4>
          <IssueTable site={site} issues={issue.subtasks} onOpen={(s, key) => void act(key, () => openIssue(s, key))} />
        </>
      )}
      <h4>Worklogs</h4>
      {worklogs === null ? (
        <p className="hint">This site&apos;s MCP server has no tool that lists worklogs — choose one in Settings → Jira.</p>
      ) : worklogs.length === 0 ? (
        <p className="hint jira-pane-empty">Nothing logged on {issue.key} itself.</p>
      ) : (
        <ul className="jira-worklogs">
          {worklogs.map((w) =>
            editing?.id === w.id ? (
              <li key={w.id} className="jira-worklog-editing">
                <WorklogFields label={`${issue.key}, worklog of ${dayStarted(w.started)}`} {...editing} onChange={(next) => setEditing({ id: w.id, ...next })} disabled={busy !== null} />
                <button className="btn btn-secondary" disabled={busy !== null} onClick={() => void save(editing, w.id)}>
                  {busy === `save ${w.id}` ? "Saving…" : "Save"}
                </button>
                <button className="link" disabled={busy !== null} onClick={() => setEditing(null)}>
                  Cancel
                </button>
              </li>
            ) : (
              <li key={w.id}>
                <span className="jira-worklog-time">{sayDuration(w.seconds)}</span>
                <span className="jira-worklog-what">
                  {dayStarted(w.started) || "no day"} · {w.author}
                  {w.comment && <span className="hint"> — {w.comment}</span>}
                </span>
                {/* "Only my own worklogs are edited or deleted" */}
                {w.mine && can.edit && (
                  <button className="link" disabled={busy !== null} onClick={() => edit(w)} aria-label={`Edit my worklog of ${sayDuration(w.seconds)} on ${dayStarted(w.started)}`}>
                    Edit
                  </button>
                )}
                {w.mine && can.remove && (
                  <button
                    className="link jira-danger"
                    disabled={busy !== null}
                    onClick={() => void remove(w)}
                    aria-label={`Delete my worklog of ${sayDuration(w.seconds)} on ${dayStarted(w.started)}`}
                  >
                    {busy === `delete ${w.id}` ? "Deleting…" : deleting === w.id ? "Delete it from Jira?" : "Delete"}
                  </button>
                )}
              </li>
            ),
          )}
        </ul>
      )}
      {can.add ? (
        <form
          className="jira-log-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save(form);
          }}
        >
          <WorklogFields label={issue.key} {...form} onChange={setForm} disabled={busy !== null} noComment={can.comment === false} />
          <button className="btn btn-secondary" type="submit" disabled={busy !== null || !form.time.trim()}>
            {busy === "log" ? "Logging…" : `Log on ${issue.key}`}
          </button>
        </form>
      ) : (
        <p className="hint">This site&apos;s MCP server has no tool that adds a worklog — choose one in Settings → Jira.</p>
      )}
      <Refusal problem={problem} />
      <Foot site={site} when={block.asOf} />
    </section>
  );
}

const PROPOSAL_VERB = { add: "Log", edit: "Change", delete: "Delete" } as const;

/** "A proposed worklog is written only when confirmed": the model's card, its fields the user's to change, and its two buttons. */
export function ProposalView({ block }: { block: ProposalBlock }) {
  const { draft, action } = block;
  const { busy, problem, setProblem, act } = useAct();
  const [fields, setFields] = useState({ time: draft.time, date: draft.date, comment: draft.comment });
  const open = block.state === "open";
  const confirm = () => {
    if (action !== "delete") {
      const wrong = draftProblem(fields.time, fields.date);
      if (wrong) return setProblem({ error: wrong });
    }
    void act("confirm", () => confirmProposal(block.id, fields));
  };
  const title =
    action === "add" ? `Log time on ${draft.key}` : action === "edit" ? `Change a worklog on ${draft.key}` : `Delete a worklog on ${draft.key}`;
  return (
    <section className={`jira-block jira-proposal jira-proposal-${block.state}`} aria-label={title}>
      <h3>{title}</h3>
      <p className="hint">{block.summary}</p>
      {block.was && (
        <p className="hint">
          As it is now: {block.was.time} on {block.was.date}
          {block.was.comment && ` — ${block.was.comment}`}
        </p>
      )}
      {action === "delete" ? null : open ? (
        <WorklogFields label={draft.key} {...fields} onChange={setFields} disabled={busy !== null} noComment={block.noComment === true} />
      ) : (
        <p>
          {draft.time} on {draft.date}
          {draft.comment && ` — ${draft.comment}`}
        </p>
      )}
      {open ? (
        <div className="jira-proposal-buttons">
          <button className={action === "delete" ? "btn btn-danger" : "btn btn-primary"} disabled={busy !== null} onClick={confirm}>
            {busy === "confirm" ? "Writing…" : `${PROPOSAL_VERB[action]} in Jira`}
          </button>
          <button className="link" disabled={busy !== null} onClick={() => void act("dismiss", () => dismissProposal(block.id))}>
            Dismiss
          </button>
          <span className="hint">Nothing is written until you press the button.</span>
        </div>
      ) : (
        <p className="jira-proposal-state">
          {block.state === "done"
            ? `${block.result ?? "Written"}.`
            : block.state === "dismissed"
              ? "Dismissed — nothing was written."
              : "Expired when the app restarted — nothing was written. Ask again."}
        </p>
      )}
      <Refusal problem={problem} />
      <Foot site={draft.site} when={block.asOf} />
    </section>
  );
}

/** What a change's card holds, checked before the plugin is asked: JSON that is JSON, and something left to change. */
export function changeProblem(changes: ChangeValue[], values: Record<string, string>): string | null {
  const left = changes.filter((c) => (values[c.name] ?? "").trim());
  if (left.length === 0) return "Nothing is left to change — dismiss the card instead.";
  for (const c of left) {
    if (!c.json) continue;
    try {
      JSON.parse(values[c.name]!);
    } catch (e) {
      return `${c.name} is not JSON: ${(e as Error).message}`;
    }
  }
  return null;
}

/** The lines a value takes in its field, within reason. */
const rowsOf = (value: string) => Math.min(12, Math.max(1, value.split("\n").length));

/**
 * "An issue is changed only when confirmed": the model's card — each thing
 * the site's tool that changes an issue would be handed, by the tool's own
 * name for it, the user's to change — and its two buttons.
 */
export function ChangeView({ block }: { block: ChangeBlock }) {
  const { busy, problem, setProblem, act } = useAct();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(block.changes.map((c) => [c.name, c.value])));
  const open = block.state === "open";
  const confirm = () => {
    const wrong = changeProblem(block.changes, values);
    if (wrong) return setProblem({ error: wrong });
    void act("confirm", () => confirmProposal(block.id, { changes: values }));
  };
  const title = `Change ${block.key}`;
  return (
    <section className={`jira-block jira-proposal jira-proposal-${block.state}`} aria-label={title}>
      <h3>{title}</h3>
      <p className="hint">{block.summary}</p>
      <dl className="jira-change">
        {block.changes.map((c) => (
          <div key={c.name}>
            <dt>{c.name}</dt>
            <dd>
              {open ? (
                <textarea
                  aria-label={`${c.name} of the change to ${block.key}`}
                  className={c.json ? "jira-change-json" : undefined}
                  rows={rowsOf(values[c.name] ?? "")}
                  spellCheck={!c.json}
                  value={values[c.name] ?? ""}
                  disabled={busy !== null}
                  onChange={(e) => setValues({ ...values, [c.name]: e.target.value })}
                />
              ) : (
                <pre className={c.json ? "jira-change-json" : undefined}>{c.value}</pre>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {open ? (
        <div className="jira-proposal-buttons">
          <button className="btn btn-primary" disabled={busy !== null} onClick={confirm}>
            {busy === "confirm" ? "Writing…" : "Change in Jira"}
          </button>
          <button className="link" disabled={busy !== null} onClick={() => void act("dismiss", () => dismissProposal(block.id))}>
            Dismiss
          </button>
          <span className="hint">Nothing is written until you press the button.</span>
        </div>
      ) : (
        <p className="jira-proposal-state">
          {block.state === "done"
            ? `${block.result ?? "Written"}.`
            : block.state === "dismissed"
              ? "Dismissed — nothing was written."
              : "Expired when the app restarted — nothing was written. Ask again."}
        </p>
      )}
      <Refusal problem={problem} />
      <Foot site={block.site} when={block.asOf} />
    </section>
  );
}

export function NoteView({ block }: { block: NoteBlock }) {
  if (block.tone === "error") return <FailureLine service="Jira" error={block.text} details={(block.details as Failure | undefined) ?? null} />;
  return <p className="jira-note">{block.text}</p>;
}

/** A block as the pane shows it; one of a kind a later version added is said to be that. */
export function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "issues":
      return <IssuesView block={block} />;
    case "issue":
      return <IssueView block={block} />;
    case "proposal":
      return <ProposalView block={block} />;
    case "change":
      return <ChangeView block={block} />;
    case "note":
      return <NoteView block={block} />;
    default:
      return <p className="hint">A view this version of the Jira plugin cannot show ({String((block as { kind?: unknown }).kind)}).</p>;
  }
}
