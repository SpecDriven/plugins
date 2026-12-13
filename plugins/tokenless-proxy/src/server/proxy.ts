// A session's port. A request names a whole url after the first slash,
//
//   curl http://localhost:8889/https://portal.example.com/api/some-endpoint
//
// and is answered with what the site says to the session's browser: the
// call carries that browser's cookies, so the caller holds no token.
//
// What stands between a caller and the signed-in browser:
//   - the port listens on this computer's loopback addresses only;
//   - a request a web page sent is refused: any page in any browser can
//     send requests to localhost, and would otherwise act as the person on
//     the sites this session is signed in to. Browsers mark their requests
//     (`Origin`, `Sec-Fetch-Site`) and a rebinding attack names another `Host`;
//   - the url's host must be one the session allows;
//   - `Set-Cookie` never reaches the caller: the cookies stay in the browser.

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { ProxyBrowser, ProxyResponse } from "./browser";
import { hostAllowed, parseTarget } from "./hosts";
import { traceOf, type TracedAnswer, type TraceLog } from "./traces";

/** What the port needs to know of its session, read on every request so an edit applies at once. */
export interface ProxySession {
  name: string;
  port: number;
  hosts: readonly string[];
}

export interface IncomingCall {
  method: string;
  /** The request line's path: `/https://host/path?query`. */
  url: string;
  /** Name/value pairs as received, repeats kept. */
  headers: Array<[string, string]>;
  body: Buffer;
}

export interface Answer {
  status: number;
  headers: Array<[string, string]>;
  body: Buffer;
}

/** A request body larger than this is refused rather than held in memory. */
export const MAX_BODY_BYTES = 100 * 1024 * 1024;

/** Headers that belong to one connection, not to the message (RFC 9110 §7.6.1). */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

/**
 * Request headers the browser's side sets itself: where the call goes, how
 * long it is, which encodings it can read back, and the browser's own
 * User-Agent, so the site sees the browser it gave the session to. `Expect`
 * was between the caller and this port (curl sends it before a large body).
 */
const NOT_FORWARDED = new Set(["host", "content-length", "accept-encoding", "user-agent", "expect"]);

/** Response headers that no longer hold, or must not leave the browser. */
const NOT_RETURNED = new Set(["set-cookie", "set-cookie2", "content-encoding", "content-length"]);

/** The header marking an answer as the proxy's own, not the site's. */
export const PROXY_ERROR_HEADER = "x-tokenless-proxy-error";

function refusal(status: number, error: string): Answer {
  const body = Buffer.from(`${JSON.stringify({ error })}\n`);
  return {
    status,
    headers: [
      ["content-type", "application/json; charset=utf-8"],
      ["content-length", String(body.length)],
      [PROXY_ERROR_HEADER, "1"],
    ],
    body,
  };
}

function header(call: IncomingCall, name: string): string | undefined {
  return call.headers.find(([n]) => n.toLowerCase() === name)?.[1];
}

/** The names a `Connection` header adds to the hop-by-hop set for this message. */
function connectionNames(values: string[]): Set<string> {
  const names = new Set<string>();
  for (const value of values) for (const n of value.split(",")) if (n.trim()) names.add(n.trim().toLowerCase());
  return names;
}

/**
 * The headers only a browser sends, and a page's script cannot set or
 * remove: `Origin` on every cross-site write, `Sec-Fetch-Site` (with
 * `-Dest` and `-User`) on every request of a current browser. Not
 * `Sec-Fetch-Mode`: Node's own `fetch` sends that one from a script.
 */
const BROWSER_MARKS = new Set(["origin", "sec-fetch-site", "sec-fetch-dest", "sec-fetch-user"]);

/** Why this request is refused before its url is read, or null. */
export function webPageRefusal(call: IncomingCall, port: number): string | null {
  const host = (header(call, "host") ?? "").toLowerCase();
  if (![`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`].includes(host)) {
    return `This port answers only to localhost:${port}.`;
  }
  if (call.headers.some(([n]) => BROWSER_MARKS.has(n.toLowerCase()))) {
    return "Requests from a web page are refused. Call this port from a script or a command line.";
  }
  return null;
}

/** The headers passed on to the site; repeats joined as HTTP joins them. */
export function forwardedHeaders(call: IncomingCall): Record<string, string> {
  const perMessage = connectionNames(call.headers.filter(([n]) => n.toLowerCase() === "connection").map(([, v]) => v));
  const out = new Map<string, string>();
  for (const [name, value] of call.headers) {
    const key = name.toLowerCase();
    if (HOP_BY_HOP.has(key) || NOT_FORWARDED.has(key) || perMessage.has(key)) continue;
    const held = out.get(key);
    out.set(key, held === undefined ? value : `${held}${key === "cookie" ? "; " : ", "}${value}`);
  }
  return Object.fromEntries(out);
}

/** The site's answer as the caller gets it. `head`: the caller asked for the headers only. */
export function returnedAnswer(
  response: ProxyResponse,
  target: URL,
  session: ProxySession,
  via: string,
  head = false,
): Answer {
  const perMessage = connectionNames(
    response.headers.filter((h) => h.name.toLowerCase() === "connection").map((h) => h.value),
  );
  const headers: Array<[string, string]> = [];
  for (const { name, value } of response.headers) {
    const key = name.toLowerCase();
    // To a HEAD the site's own length is the answer; there is no body here to measure.
    if (head && key === "content-length") {
      headers.push([name, value]);
      continue;
    }
    if (HOP_BY_HOP.has(key) || NOT_RETURNED.has(key) || perMessage.has(key)) continue;
    if (key === "location") {
      headers.push([name, throughPort(value, target, session, via)]);
      continue;
    }
    headers.push([name, value]);
  }
  // The body here is the decoded one, so its length is counted again. A
  // status that has no body (204, 304) gets none.
  if (!head && (response.body.length > 0 || ![204, 304].includes(response.status))) {
    headers.push(["content-length", String(response.body.length)]);
  }
  return { status: response.status, headers, body: response.body };
}

/**
 * A redirect's target, sent back through the port when the session may
 * call it, so a caller that follows redirects keeps the browser's cookies.
 * Any other target is left as the site wrote it: the caller sees where the
 * site wanted to send it (a sign-in page, when the session has expired)
 * and the port does not follow.
 */
function throughPort(location: string, target: URL, session: ProxySession, via: string): string {
  let next: URL;
  try {
    next = new URL(location, target);
  } catch {
    return location;
  }
  if (next.protocol !== "http:" && next.protocol !== "https:") return location;
  if (!hostAllowed(next, session.hosts)) return location;
  return `http://${via}/${next.href}`;
}

/**
 * Answer one request to a session's port. `onSite` is shown the site's
 * answer as it came, before it is made the caller's: what a trace keeps.
 */
export async function answerCall(
  call: IncomingCall,
  session: ProxySession,
  browser: ProxyBrowser | null,
  onSite?: (response: ProxyResponse) => void,
): Promise<Answer> {
  const refused = webPageRefusal(call, session.port);
  if (refused) return refusal(403, refused);

  const target = parseTarget(call.url);
  if (!target) {
    return refusal(
      400,
      `Put the whole url after the port, for example: curl http://localhost:${session.port}/https://${
        session.hosts.find((h) => !h.startsWith("*.")) ?? "portal.example.com"
      }/path`,
    );
  }
  if (!hostAllowed(target, session.hosts)) {
    return refusal(
      403,
      session.hosts.length === 0
        ? `The session “${session.name}” allows no hosts yet. Add ${target.host} to its allowed hosts.`
        : `${target.host} is not one of the hosts the session “${session.name}” allows.`,
    );
  }
  if (!browser) return refusal(503, `The browser of the session “${session.name}” is not open yet.`);

  let response: ProxyResponse;
  try {
    response = await browser.fetch({
      url: target.href,
      method: call.method,
      headers: forwardedHeaders(call),
      ...(call.body.length > 0 ? { body: call.body } : {}),
    });
  } catch (e) {
    const message = ((e as Error).message ?? String(e)).split("\n")[0]!.trim();
    return /closed/i.test(message)
      ? refusal(503, `The browser of the session “${session.name}” was closed.`)
      : refusal(502, `The call to ${target.host} failed: ${message}`);
  }
  onSite?.(response);
  return returnedAnswer(response, target, session, header(call, "host")!, call.method === "HEAD");
}

function readBody(req: IncomingMessage): Promise<Buffer | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        resolve(null);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function pairs(raw: string[]): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (let i = 0; i + 1 < raw.length; i += 2) out.push([raw[i]!, raw[i + 1]!]);
  return out;
}

function send(res: ServerResponse, answer: Answer, head: boolean): void {
  const byName = new Map<string, string[]>();
  for (const [name, value] of answer.headers) byName.set(name, [...(byName.get(name) ?? []), value]);
  for (const [name, values] of byName) {
    try {
      res.setHeader(name, values.length === 1 ? values[0]! : values);
    } catch {
      // A header node will not write (an invalid character) is left out.
    }
  }
  res.statusCode = answer.status;
  res.end(head ? undefined : answer.body);
}

export interface RunningProxy {
  close(): Promise<void>;
}

/** A port that could not be taken: said in words the session can show. */
export class PortInUseError extends Error {}

function listen(server: Server, port: number, address: string): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, address, () => {
      server.off("error", reject);
      resolve();
    });
  });
}

function shut(server: Server): Promise<void> {
  return new Promise((resolve) => {
    if (!server.listening) return resolve();
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}

/** What a refusal says, read back from its body. */
function refusalText(answer: Answer): string {
  try {
    const { error } = JSON.parse(answer.body.toString("utf8")) as { error?: unknown };
    if (typeof error === "string") return error;
  } catch {
    // Not one of ours: said by its status alone.
  }
  return `Answered ${answer.status} by the proxy.`;
}

/**
 * Listen on a session's port, on both loopback addresses (`localhost` is
 * ::1 first on many systems). `session` and `browser` are read on every
 * request: the port is taken before the browser has started, and answers
 * 503 until it has. Each call is added to `traces`, when given.
 */
export async function startProxy(
  session: () => ProxySession,
  browser: () => ProxyBrowser | null,
  traces?: TraceLog,
): Promise<RunningProxy> {
  const handler = (req: IncomingMessage, res: ServerResponse): void => {
    void (async () => {
      const started = new Date();
      const t0 = performance.now();
      const current = session();
      const method = req.method ?? "GET";
      const url = req.url ?? "/";
      const headers = pairs(req.rawHeaders);
      const body = await readBody(req);
      if (body === null) {
        res.writeHead(413, { connection: "close", [PROXY_ERROR_HEADER]: "1" });
        res.end();
        traces?.add(
          traceOf(
            { method, url, headers, body: Buffer.alloc(0) },
            {
              status: 413,
              headers: [["connection", "close"], [PROXY_ERROR_HEADER, "1"]],
              body: Buffer.alloc(0),
              refused: `The request body is larger than ${MAX_BODY_BYTES / 1024 / 1024} MB.`,
            },
            started,
            performance.now() - t0,
          ),
        );
        return;
      }
      const incoming: IncomingCall = { method, url, headers, body };
      let site = null as ProxyResponse | null;
      const answer = await answerCall(incoming, current, browser(), (response) => {
        site = response;
      });
      send(res, answer, method === "HEAD");
      if (traces) {
        const traced: TracedAnswer = site
          ? { site, forwarded: forwardedHeaders(incoming) }
          : { ...answer, refused: refusalText(answer) };
        traces.add(traceOf(incoming, traced, started, performance.now() - t0));
      }
    })().catch(() => {
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    });
  };

  const { port, name } = session();
  const servers: Server[] = [];
  for (const address of ["127.0.0.1", "::1"]) {
    const server = createServer(handler);
    try {
      await listen(server, port, address);
      servers.push(server);
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      // A computer without IPv6 has no ::1 to listen on; 127.0.0.1 is enough.
      if (address === "::1" && code !== "EADDRINUSE" && code !== "EACCES") continue;
      await Promise.all(servers.map(shut));
      throw code === "EADDRINUSE"
        ? new PortInUseError(`Port ${port} is in use by another program. Close it, or give the session “${name}” another port.`)
        : new Error(`Port ${port} could not be opened: ${(e as Error).message}`);
    }
  }
  return {
    async close() {
      await Promise.all(servers.map(shut));
    },
  };
}
