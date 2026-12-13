// A session's recent calls for its pane: the list re-read every two
// seconds while the pane shows it, one call's request and answer fetched
// when it is opened, and the formatting both are shown with.

import { useCallback, useEffect, useState } from "react";
import { toast } from "@specdriven/client";
import { TRACE_BODY_BYTES, type Trace, type TraceBody, type TraceSummary } from "../server/traces";
import { call, ROUTE } from "./store";

const POLL_MS = 2000;

export interface TracesState {
  traces: TraceSummary[];
  loaded: boolean;
  error: string | null;
}

const EMPTY: TracesState = { traces: [], loaded: false, error: null };

/** The session's calls, newest first, kept current while the calling component is mounted. */
export function useTraces(sessionId: string): TracesState & { clear: () => Promise<void> } {
  const [state, setState] = useState<TracesState>(EMPTY);

  const load = useCallback(async () => {
    try {
      const { traces } = await call<{ traces: TraceSummary[] }>(`${ROUTE}/${sessionId}/traces`);
      setState((s) =>
        s.loaded && s.error === null && JSON.stringify(s.traces) === JSON.stringify(traces)
          ? s
          : { traces, loaded: true, error: null },
      );
    } catch (e) {
      const error = (e as Error).message;
      setState((s) => (s.loaded && s.error === error ? s : { ...s, loaded: true, error }));
    }
  }, [sessionId]);

  useEffect(() => {
    setState(EMPTY);
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const clear = useCallback(async () => {
    try {
      await call(`${ROUTE}/${sessionId}/traces`, { method: "DELETE" });
      setState({ traces: [], loaded: true, error: null });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [sessionId]);

  return { ...state, clear };
}

/** One call, request and answer. */
export async function fetchTrace(sessionId: string, traceId: number): Promise<Trace> {
  const { trace } = await call<{ trace: Trace }>(`${ROUTE}/${sessionId}/traces/${traceId}`);
  return trace;
}

// ---- Formatting ----

/** A url as a row shows it: host and path, the scheme left off. */
export function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.host}${u.pathname}${u.search}`;
  } catch {
    return url;
  }
}

/** A size in bytes, in words a person reads at a glance. */
export function sizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const tenths = (unit: number) => Math.round((bytes * 10) / unit) / 10;
  if (bytes < 1024 * 1024) return `${tenths(1024)} KB`;
  return `${tenths(1024 * 1024)} MB`;
}

/** The class a status is coloured by: the proxy's own answers apart from the site's. */
export function statusClass(trace: Pick<TraceSummary, "status" | "refused">): string {
  if (trace.refused !== undefined) return "proxy";
  return `${Math.floor(trace.status / 100)}xx`;
}

/** A body as the pane shows it: JSON laid out, anything else as it came. */
export function bodyText(body: TraceBody, headers: Array<[string, string]>): string | null {
  if (body.binary || body.text === undefined) return null;
  const type = headers.find(([n]) => n.toLowerCase() === "content-type")?.[1] ?? "";
  if (!body.truncated && /[/+]json\b/i.test(type)) {
    try {
      return JSON.stringify(JSON.parse(body.text), null, 2);
    } catch {
      // Not the JSON it said it was: shown as it came.
    }
  }
  return body.text;
}

/** What is said of a body that is not shown whole. */
export function bodyNote(body: TraceBody): string | null {
  if (body.binary) return `Binary, ${sizeLabel(body.size)}.`;
  if (body.truncated) return `The first ${sizeLabel(TRACE_BODY_BYTES)} of ${sizeLabel(body.size)}.`;
  return null;
}
