// A session's recent calls (src/server/traces.ts): what a trace keeps of a
// body and of the site's headers, and how many calls a session holds.

import { expect, test } from "bun:test";
import {
  KEPT_IN_BROWSER,
  keptHeaders,
  TRACE_BODY_BYTES,
  traceBody,
  TraceLog,
  traceOf,
  type Trace,
} from "../src/server/traces";
import { bodyNote, bodyText, shortUrl, sizeLabel, statusClass } from "../src/ui/traces";
import { response } from "./fakes";

const AT = new Date("2026-12-12T10:00:00.000Z");

function traceWith(body: string, url = "/https://portal.example.com/x"): Omit<Trace, "id"> {
  return traceOf(
    { method: "GET", url, headers: [["Host", "localhost:8888"]], body: Buffer.alloc(0) },
    { site: response(200, body, { "Content-Type": "text/plain" }), forwarded: {} },
    AT,
    12.4,
  );
}

test("a body is kept as text, cut at its limit with its whole size said", () => {
  expect(traceBody(Buffer.from('{"a":1}'), "application/json")).toEqual({
    size: 7,
    text: '{"a":1}',
    truncated: false,
    binary: false,
  });
  expect(traceBody(Buffer.alloc(0))).toEqual({ size: 0, text: "", truncated: false, binary: false });

  const long = traceBody(Buffer.from("x".repeat(TRACE_BODY_BYTES + 10)), "text/plain");
  expect(long.size).toBe(TRACE_BODY_BYTES + 10);
  expect(long.truncated).toBe(true);
  expect(long.text).toHaveLength(TRACE_BODY_BYTES);

  // A cut through a character keeps the text before it.
  const accented = Buffer.concat([Buffer.from("a".repeat(TRACE_BODY_BYTES - 1)), Buffer.from("é".repeat(4))]);
  const cut = traceBody(accented, "text/plain");
  expect(cut.binary).toBe(false);
  expect(cut.text).toBe("a".repeat(TRACE_BODY_BYTES - 1));
});

test("a binary body is kept as its size only", () => {
  expect(traceBody(Buffer.from("GIF89a"), "image/gif")).toEqual({ size: 6, truncated: false, binary: true });
  expect(traceBody(Buffer.from([0xff, 0xfe, 0x00, 0x41]))).toMatchObject({ binary: true, size: 4 });
  expect(traceBody(Buffer.from("a\u0000b"), "")).toMatchObject({ binary: true });
  expect(traceBody(Buffer.from("plain words"), "")).toMatchObject({ binary: false, text: "plain words" });
});

test("the site's cookies are named in a trace, never their values", () => {
  expect(
    keptHeaders([
      { name: "Set-Cookie", value: "sid=secret; HttpOnly; Path=/" },
      { name: "set-cookie", value: "novalue" },
      { name: "Content-Type", value: "text/html" },
    ]),
  ).toEqual([
    ["Set-Cookie", `sid=${KEPT_IN_BROWSER}`],
    ["set-cookie", KEPT_IN_BROWSER],
    ["Content-Type", "text/html"],
  ]);

  const trace = traceOf(
    { method: "GET", url: "/https://portal.example.com/", headers: [], body: Buffer.alloc(0) },
    {
      site: { status: 200, statusText: "OK", headers: [{ name: "Set-Cookie", value: "sid=secret" }], body: Buffer.from("hi") },
      forwarded: {},
    },
    AT,
    3,
  );
  expect(JSON.stringify(trace)).not.toContain("secret");
  expect(trace).toMatchObject({
    at: "2026-12-12T10:00:00.000Z",
    ms: 3,
    request: { method: "GET", url: "https://portal.example.com/" },
    response: { status: 200, statusText: "OK", body: { text: "hi" } },
  });
  expect(trace.refused).toBeUndefined();
});

test("a refusal is traced with the proxy's answer and why", () => {
  const trace = traceOf(
    { method: "POST", url: "/nothing", headers: [["Content-Type", "application/json"]], body: Buffer.from("{}") },
    { status: 400, headers: [["content-type", "application/json"]], body: Buffer.from('{"error":"no"}'), refused: "no" },
    AT,
    1,
  );
  expect(trace.request.url).toBe("/nothing");
  expect(trace.request.body.text).toBe("{}");
  expect(trace.response.status).toBe(400);
  expect(trace.refused).toBe("no");
});

test("a session keeps its last calls, newest first, within a count and a size", () => {
  const log = new TraceLog(3);
  for (const n of [1, 2, 3, 4, 5]) log.add(traceWith(`call ${n}`));
  expect(log.list().map((t) => t.id)).toEqual([5, 4, 3]);
  expect(log.get(2)).toBeUndefined();
  expect(log.get(4)!.response.body.text).toBe("call 4");
  expect(log.list()[0]).toEqual({
    id: 5,
    at: AT.toISOString(),
    ms: 12,
    method: "GET",
    url: "https://portal.example.com/x",
    status: 200,
    requestSize: 0,
    responseSize: 6,
  });

  // Large bodies fill the budget before the count is reached.
  const small = new TraceLog(200, 3 * 1024);
  for (let n = 0; n < 5; n++) small.add(traceWith("x".repeat(1000)));
  expect(small.list().length).toBeLessThan(5);
  // The newest is kept even when it alone is over.
  small.add(traceWith("y".repeat(10_000)));
  expect(small.list().map((t) => t.id)).toEqual([6]);

  // Cleared, the count goes on: an old id never names a new call.
  log.clear();
  expect(log.list()).toEqual([]);
  expect(log.add(traceWith("again")).id).toBe(6);
});

test("the pane shows a call in short and a body laid out", () => {
  expect(shortUrl("https://portal.example.com/api/items?page=2")).toBe("portal.example.com/api/items?page=2");
  expect(shortUrl("/favicon.ico")).toBe("/favicon.ico");
  expect(sizeLabel(512)).toBe("512 B");
  expect(sizeLabel(256 * 1024)).toBe("256 KB");
  expect(sizeLabel(1536 * 1024)).toBe("1.5 MB");
  expect(statusClass({ status: 302 })).toBe("3xx");
  expect(statusClass({ status: 403, refused: "no" })).toBe("proxy");

  const json = { size: 7, text: '{"a":1}', truncated: false, binary: false };
  expect(bodyText(json, [["Content-Type", "application/json; charset=utf-8"]])).toBe('{\n  "a": 1\n}');
  expect(bodyText(json, [["Content-Type", "application/problem+json"]])).toBe('{\n  "a": 1\n}');
  expect(bodyText(json, [["Content-Type", "text/plain"]])).toBe('{"a":1}');
  expect(bodyText({ size: 3, truncated: false, binary: true }, [])).toBeNull();
  expect(bodyNote({ size: 3, truncated: false, binary: true })).toBe("Binary, 3 B.");
  expect(bodyNote({ size: 300 * 1024, text: "", truncated: true, binary: false })).toBe("The first 256 KB of 300 KB.");
  expect(bodyNote(json)).toBeNull();
});
