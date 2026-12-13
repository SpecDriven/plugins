// What a session's port was asked and what it answered: the last calls,
// kept in memory while the app runs, for the tab to show. Nothing here is
// written to disk; a restart, a Clear or deleting the session forgets them.
//
// A trace holds the request as the caller sent it and the answer as the
// site gave it, bodies cut at TRACE_BODY_BYTES. The site's `Set-Cookie`
// values are not kept: the cookies stay in the browser, here too. The
// cookies and User-Agent the browser adds to the call are Playwright's to
// add and never pass through the port, so they are not in a trace either.

import type { ProxyResponse } from "./browser";
import { parseTarget } from "./hosts";

/** A body longer than this is kept as its first TRACE_BODY_BYTES. */
export const TRACE_BODY_BYTES = 256 * 1024;
/** The calls a session keeps. */
export const TRACE_LIMIT = 200;
/** What a session's traces may hold in all; the oldest go first. */
export const TRACE_BUDGET_BYTES = 16 * 1024 * 1024;
/** What a `Set-Cookie` value is kept as. */
export const KEPT_IN_BROWSER = "(kept in the browser)";

export interface TraceBody {
  /** The body's whole length in bytes. */
  size: number;
  /** The body (its first TRACE_BODY_BYTES) as text; absent for a binary body. */
  text?: string;
  truncated: boolean;
  binary: boolean;
}

export interface TraceMessage {
  headers: Array<[string, string]>;
  body: TraceBody;
}

export interface TraceRequest extends TraceMessage {
  method: string;
  /** The url the call named, or the path as sent when it named none. */
  url: string;
  /**
   * When the call reached the site: the names (lower case) of the caller's
   * headers that were not passed on, since the browser sets its own (Host,
   * User-Agent, the length) or they belonged to the connection.
   */
  notPassedOn?: string[];
}

export interface TraceResponse extends TraceMessage {
  status: number;
  statusText?: string;
}

export interface Trace {
  /** Counted from 1 per session. */
  id: number;
  /** When the call came in (ISO 8601). */
  at: string;
  /** How long the answer took, in milliseconds. */
  ms: number;
  request: TraceRequest;
  /** The site's answer, or the proxy's own when `refused` is set. */
  response: TraceResponse;
  /** Why the proxy answered itself instead of the site. */
  refused?: string;
}

/** A trace as the list shows it. */
export interface TraceSummary {
  id: number;
  at: string;
  ms: number;
  method: string;
  url: string;
  status: number;
  refused?: string;
  requestSize: number;
  responseSize: number;
}

/** Content types whose bodies are not text, whatever their bytes look like. */
const BINARY_TYPE = /^(image|audio|video|font)\/|^application\/(octet-stream|pdf|zip|gzip|x-tar|x-7z|vnd\.ms-|vnd\.openxmlformats|wasm|protobuf|x-protobuf)/i;

const decoder = new TextDecoder("utf-8", { fatal: true });

function contentType(headers: Array<[string, string]>): string {
  return headers.find(([n]) => n.toLowerCase() === "content-type")?.[1] ?? "";
}

/** A body as a trace keeps it: its first TRACE_BODY_BYTES, as text when it is text. */
export function traceBody(body: Buffer, type = ""): TraceBody {
  const size = body.length;
  const truncated = size > TRACE_BODY_BYTES;
  if (size === 0) return { size, text: "", truncated, binary: false };
  if (BINARY_TYPE.test(type.trim())) return { size, truncated, binary: true };
  const kept = truncated ? body.subarray(0, TRACE_BODY_BYTES) : body;
  // A cut can split a character: up to three bytes of one may be left over.
  for (let drop = 0; drop <= (truncated ? 3 : 0); drop++) {
    try {
      const text = decoder.decode(kept.subarray(0, kept.length - drop));
      // Text with NULs in it is a binary format that happens to decode.
      if (text.includes("\u0000")) break;
      return { size, text, truncated, binary: false };
    } catch {
      // Not UTF-8 at this length; try a byte shorter.
    }
  }
  return { size, truncated, binary: true };
}

/** The site's headers as a trace keeps them: a cookie's name, never its value. */
export function keptHeaders(headers: ProxyResponse["headers"]): Array<[string, string]> {
  return headers.map(({ name, value }) => {
    const key = name.toLowerCase();
    if (key !== "set-cookie" && key !== "set-cookie2") return [name, value];
    const cookie = value.split("=", 1)[0]!.trim();
    return [name, cookie && cookie !== value.trim() ? `${cookie}=${KEPT_IN_BROWSER}` : KEPT_IN_BROWSER];
  });
}

/** What a call to the port was: as it came in. */
export interface TracedCall {
  method: string;
  url: string;
  headers: Array<[string, string]>;
  body: Buffer;
}

/** What the port answered: the site's response, or the proxy's own answer and why. */
export type TracedAnswer =
  | { site: ProxyResponse; forwarded: Record<string, string> }
  | { status: number; headers: Array<[string, string]>; body: Buffer; refused: string };

/** The trace of one call, without its id (the log gives it one). */
export function traceOf(call: TracedCall, answer: TracedAnswer, started: Date, ms: number): Omit<Trace, "id"> {
  const request: TraceRequest = {
    method: call.method,
    url: parseTarget(call.url)?.href ?? call.url,
    headers: call.headers,
    body: traceBody(call.body, contentType(call.headers)),
  };
  let response: TraceResponse;
  let refused: string | undefined;
  if ("site" in answer) {
    const passed = new Set(Object.keys(answer.forwarded));
    const dropped = [...new Set(call.headers.map(([n]) => n.toLowerCase()).filter((n) => !passed.has(n)))];
    if (dropped.length > 0) request.notPassedOn = dropped;
    const headers = keptHeaders(answer.site.headers);
    response = {
      status: answer.site.status,
      ...(answer.site.statusText ? { statusText: answer.site.statusText } : {}),
      headers,
      body: traceBody(answer.site.body, contentType(headers)),
    };
  } else {
    response = { status: answer.status, headers: answer.headers, body: traceBody(answer.body, contentType(answer.headers)) };
    refused = answer.refused;
  }
  return {
    at: started.toISOString(),
    ms: Math.max(0, Math.round(ms)),
    request,
    response,
    ...(refused !== undefined ? { refused } : {}),
  };
}

/** Roughly what a trace holds in memory, for the budget. */
function costOf(trace: Trace): number {
  const headers = (h: Array<[string, string]>) => h.reduce((n, [a, b]) => n + a.length + b.length, 0);
  return (
    512 +
    trace.request.url.length +
    headers(trace.request.headers) +
    headers(trace.response.headers) +
    (trace.request.body.text?.length ?? 0) * 2 +
    (trace.response.body.text?.length ?? 0) * 2
  );
}

export function summaryOf(trace: Trace): TraceSummary {
  return {
    id: trace.id,
    at: trace.at,
    ms: trace.ms,
    method: trace.request.method,
    url: trace.request.url,
    status: trace.response.status,
    ...(trace.refused !== undefined ? { refused: trace.refused } : {}),
    requestSize: trace.request.body.size,
    responseSize: trace.response.body.size,
  };
}

/** A session's last calls: at most `limit` of them, and no more than `budget` bytes in all. */
export class TraceLog {
  private entries: Array<{ trace: Trace; cost: number }> = [];
  private next = 1;
  private bytes = 0;

  constructor(
    readonly limit = TRACE_LIMIT,
    readonly budget = TRACE_BUDGET_BYTES,
  ) {}

  add(trace: Omit<Trace, "id">): Trace {
    const kept: Trace = { id: this.next++, ...trace };
    const cost = costOf(kept);
    this.entries.push({ trace: kept, cost });
    this.bytes += cost;
    // The newest is always kept, even alone over the budget.
    while (this.entries.length > 1 && (this.entries.length > this.limit || this.bytes > this.budget)) {
      this.bytes -= this.entries.shift()!.cost;
    }
    return kept;
  }

  /** Newest first. */
  list(): TraceSummary[] {
    return this.entries.map((e) => summaryOf(e.trace)).reverse();
  }

  get(id: number): Trace | undefined {
    return this.entries.find((e) => e.trace.id === id)?.trace;
  }

  /** Forget the calls; the count goes on, so an id is never another call's. */
  clear(): void {
    this.entries = [];
    this.bytes = 0;
  }
}
