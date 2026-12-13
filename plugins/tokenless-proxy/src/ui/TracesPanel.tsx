// A session's recent calls, in its pane: one row per call through the
// port, newest first, and under an opened row what was asked and what came
// back. Kept in memory by the host while the app runs (src/server/traces.ts).

import { useEffect, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { SessionView } from "../server/sessions";
import type { Trace, TraceMessage, TraceSummary } from "../server/traces";
import { bodyNote, bodyText, fetchTrace, shortUrl, sizeLabel, statusClass, useTraces } from "./traces";

export function TracesPanel({ session }: { session: Pick<SessionView, "id" | "port"> }) {
  const { traces, loaded, error, clear } = useTraces(session.id);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="tp-traces" aria-label="Recent calls">
      <div className="tp-traces-head">
        <h2>Recent calls</h2>
        <span className="tp-spacer" />
        {traces.length > 0 && (
          <button type="button" className="btn btn-secondary" onClick={() => void clear().then(() => setOpen(null))}>
            Clear
          </button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {loaded && !error && traces.length === 0 && (
        <p className="hint">
          No calls yet. Calls through port {session.port} show here, newest first, until the app restarts.
        </p>
      )}
      {traces.length > 0 && (
        <ul className="tp-trace-list">
          {traces.map((t) => (
            <li key={t.id} className={open === t.id ? "open" : undefined}>
              <TraceRow trace={t} open={open === t.id} onToggle={() => setOpen((o) => (o === t.id ? null : t.id))} />
              {open === t.id && <TraceDetail sessionId={session.id} traceId={t.id} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TraceRow({ trace, open, onToggle }: { trace: TraceSummary; open: boolean; onToggle: () => void }) {
  const kind = statusClass(trace);
  return (
    <button
      type="button"
      className="tp-trace-row"
      aria-expanded={open}
      title={trace.refused ?? trace.url}
      onClick={onToggle}
    >
      {open ? <ChevronDown size={13} aria-hidden="true" /> : <ChevronRight size={13} aria-hidden="true" />}
      <span className="tp-trace-time">{new Date(trace.at).toLocaleTimeString()}</span>
      <span className="tp-trace-method">{trace.method}</span>
      <span className={`tp-trace-status tp-trace-status-${kind}`}>
        {trace.status}
        {kind === "proxy" && <span className="tp-trace-by"> proxy</span>}
      </span>
      <span className="tp-trace-url">{shortUrl(trace.url)}</span>
      <span className="tp-trace-ms">{trace.ms} ms</span>
    </button>
  );
}

function TraceDetail({ sessionId, traceId }: { sessionId: string; traceId: number }) {
  const [trace, setTrace] = useState<Trace | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    fetchTrace(sessionId, traceId).then(
      (t) => current && setTrace(t),
      (e: Error) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, [sessionId, traceId]);

  if (error) return <p className="error tp-trace-detail">{error}</p>;
  if (!trace) return <p className="hint tp-trace-detail">Loading…</p>;
  const { request, response } = trace;
  return (
    <div className="tp-trace-detail">
      {trace.refused && <p className="error">Answered by the proxy: {trace.refused}</p>}
      <Message
        title="Request"
        line={`${request.method} ${request.url}`}
        message={request}
        dimmed={request.notPassedOn}
        note={
          request.notPassedOn
            ? "Greyed headers were not passed on to the site. The browser sets its own Host, User-Agent and length, and adds its cookies; those are not shown."
            : "The browser adds its cookies and its User-Agent; they are not shown."
        }
      />
      <Message
        title={trace.refused ? "Answer (the proxy’s)" : "Response"}
        line={`${response.status}${response.statusText ? ` ${response.statusText}` : ""} · ${trace.ms} ms · ${sizeLabel(response.body.size)}`}
        message={response}
      />
    </div>
  );
}

function Message({
  title,
  line,
  message,
  note,
  dimmed = [],
}: {
  title: string;
  line: string;
  message: TraceMessage;
  note?: string;
  /** Header names (lower case) shown greyed. */
  dimmed?: string[];
}) {
  const text = bodyText(message.body, message.headers);
  const about = bodyNote(message.body);
  return (
    <div className="tp-trace-message">
      <h3>{title}</h3>
      <p className="tp-trace-line">{line}</p>
      {message.headers.length > 0 && (
        <table className="tp-trace-headers">
          <tbody>
            {message.headers.map(([name, value], i) => (
              <tr key={i} className={dimmed.includes(name.toLowerCase()) ? "tp-trace-dropped" : undefined}>
                <th scope="row">{name}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {note && <p className="hint">{note}</p>}
      {about && <p className="hint">{about}</p>}
      {text ? <pre className="tp-code tp-trace-body">{text}</pre> : !about && <p className="hint">No body.</p>}
    </div>
  );
}
