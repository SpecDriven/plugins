// A session's port (src/server/proxy.ts): which url a request names, which
// hosts it may call, what is passed on to the site and what comes back to
// the caller, and who is refused before any of that.

import { afterEach, expect, test } from "bun:test";
import { hostAllowed, normalizeHost, parseTarget } from "../src/server/hosts";
import {
  answerCall,
  PortInUseError,
  PROXY_ERROR_HEADER,
  startProxy,
  type Answer,
  type IncomingCall,
  type ProxySession,
  type RunningProxy,
} from "../src/server/proxy";
import type { ProxyBrowser, ProxyRequest, ProxyResponse } from "../src/server/browser";
import { KEPT_IN_BROWSER, TraceLog } from "../src/server/traces";
import { call, refused, response } from "./fakes";

const PORT = 48801;
const session: ProxySession = { name: "Portal", port: PORT, hosts: ["portal.example.com", "*.corp.example", "localhost:3000"] };

function browserOf(respond: (request: ProxyRequest) => ProxyResponse | Promise<ProxyResponse>) {
  const requests: ProxyRequest[] = [];
  const browser: ProxyBrowser = {
    label: "Chrome",
    async fetch(request) {
      requests.push(request);
      return respond(request);
    },
    async close() {},
    onClose() {},
  };
  return { browser, requests };
}

function incoming(url: string, init: Partial<IncomingCall> = {}): IncomingCall {
  return {
    method: "GET",
    url,
    headers: [["Host", `localhost:${PORT}`], ...(init.headers ?? [])],
    body: Buffer.alloc(0),
    ...init,
    ...(init.headers ? { headers: [["Host", `localhost:${PORT}`], ...init.headers] } : {}),
  };
}

const errorOf = (answer: Answer) => (JSON.parse(answer.body.toString()) as { error: string }).error;
const headerOf = (answer: Answer, name: string) => answer.headers.find(([n]) => n.toLowerCase() === name)?.[1];

let running: RunningProxy | null = null;
afterEach(async () => {
  await running?.close();
  running = null;
});

test("the url after the port is called through the browser, query and all", async () => {
  const { browser, requests } = browserOf(() => response(200, '{"items":[]}', { "Content-Type": "application/json" }));
  const answer = await answerCall(incoming("/https://portal.example.com/api/items?page=2&q=a%20b"), session, browser);
  expect(requests).toHaveLength(1);
  expect(requests[0]!.url).toBe("https://portal.example.com/api/items?page=2&q=a%20b");
  expect(requests[0]!.method).toBe("GET");
  expect(requests[0]!.body).toBeUndefined();
  expect(answer.status).toBe(200);
  expect(answer.body.toString()).toBe('{"items":[]}');
  expect(headerOf(answer, "content-type")).toBe("application/json");
  expect(headerOf(answer, PROXY_ERROR_HEADER)).toBeUndefined();
});

test("a url whose two slashes a client folded into one is still read", () => {
  expect(parseTarget("/https:/portal.example.com/x")!.href).toBe("https://portal.example.com/x");
  expect(parseTarget("/http://localhost:3000/a?b=1")!.href).toBe("http://localhost:3000/a?b=1");
  expect(parseTarget("/")).toBeNull();
  expect(parseTarget("/favicon.ico")).toBeNull();
  expect(parseTarget("/ftp://portal.example.com/x")).toBeNull();
  // A password in the url would be a token after all.
  expect(parseTarget("/https://me:secret@portal.example.com/")).toBeNull();
});

test("a url a client percent-encoded is still read", () => {
  // Only the colon encoded: the rest, its own escapes included, is kept as sent.
  expect(parseTarget("/https%3A//portal.example.com/api/a%2Fb?q=a%20b")!.href).toBe(
    "https://portal.example.com/api/a%2Fb?q=a%20b",
  );
  expect(parseTarget("/HTTPS%3a//portal.example.com/x")!.href).toBe("https://portal.example.com/x");
  expect(parseTarget("/https%3A/portal.example.com/x")!.href).toBe("https://portal.example.com/x");
  // The whole url encoded as one segment: decoded once.
  expect(parseTarget("/https%3A%2F%2Fportal.example.com%2Fapi%2Fitems%3Fq%3Da%2520b")!.href).toBe(
    "https://portal.example.com/api/items?q=a%20b",
  );
  expect(parseTarget("/https%3A%2F%2Fportal.example.com%2F%E0%A4%A")).toBeNull();
  expect(parseTarget("/https%3A%2F%2Fme%3Asecret%40portal.example.com%2F")).toBeNull();
});

test("a request whose url's colon is encoded reaches the site", async () => {
  const { browser, requests } = browserOf(() => response(200, "{}"));
  const answer = await answerCall(incoming("/https%3A//portal.example.com/api/items"), session, browser);
  expect(answer.status).toBe(200);
  expect(requests[0]!.url).toBe("https://portal.example.com/api/items");
});

test("a request that names no url is told how to call the port", async () => {
  const { browser, requests } = browserOf(() => response(200));
  const answer = await answerCall(incoming("/api/items"), session, browser);
  expect(answer.status).toBe(400);
  expect(errorOf(answer)).toContain(`curl http://localhost:${PORT}/https://portal.example.com/path`);
  expect(headerOf(answer, PROXY_ERROR_HEADER)).toBe("1");
  expect(requests).toHaveLength(0);
});

test("only the session's allowed hosts are called", async () => {
  const { browser, requests } = browserOf(() => response(200));
  const status = async (url: string) => (await answerCall(incoming(`/${url}`), session, browser)).status;
  expect(await status("https://portal.example.com/")).toBe(200);
  expect(await status("https://PORTAL.example.com/")).toBe(200);
  // Every subdomain of a starred host, but not the bare name.
  expect(await status("https://a.corp.example/")).toBe(200);
  expect(await status("https://a.b.corp.example/")).toBe(200);
  expect(await status("https://corp.example/")).toBe(403);
  // A host with a port means that port.
  expect(await status("http://localhost:3000/")).toBe(200);
  expect(await status("http://localhost:3001/")).toBe(403);
  expect(await status("https://evil.example/")).toBe(403);
  expect(await status("https://portal.example.com.evil.example/")).toBe(403);
  expect(requests).toHaveLength(5);

  const refusedAnswer = await answerCall(incoming("/https://evil.example/x"), session, browser);
  expect(errorOf(refusedAnswer)).toBe("evil.example is not one of the hosts the session “Portal” allows.");
  const none = await answerCall(incoming("/https://portal.example.com/"), { ...session, hosts: [] }, browser);
  expect(none.status).toBe(403);
  expect(errorOf(none)).toContain("allows no hosts yet");
});

test("a host is kept as a bare name, whatever was pasted", () => {
  expect(normalizeHost(" https://Portal.Example.com/login?x=1 ")).toBe("portal.example.com");
  expect(normalizeHost("*.example.com")).toBe("*.example.com");
  expect(normalizeHost("localhost:3000")).toBe("localhost:3000");
  expect(normalizeHost("portal.example.com.")).toBe("portal.example.com");
  expect(normalizeHost("not a host")).toBeNull();
  expect(normalizeHost("*")).toBeNull();
  expect(normalizeHost("a.*.example.com")).toBeNull();
  expect(normalizeHost("localhost:99999")).toBeNull();
  expect(hostAllowed(new URL("https://portal.example.com:8443/"), ["portal.example.com"])).toBe(true);
  expect(hostAllowed(new URL("https://portal.example.com/"), ["portal.example.com:443"])).toBe(true);
});

test("the method, the body and the caller's headers go to the site; the connection's own do not", async () => {
  const { browser, requests } = browserOf(() => response(201));
  await answerCall(
    incoming("/https://portal.example.com/api/items", {
      method: "POST",
      body: Buffer.from('{"name":"x"}'),
      headers: [
        ["Content-Type", "application/json"],
        ["Content-Length", "12"],
        ["Accept", "application/json"],
        ["X-Request-Id", "42"],
        ["X-Trace", "a"],
        ["X-Trace", "b"],
        ["User-Agent", "curl/8.7.1"],
        ["Accept-Encoding", "gzip"],
        ["Connection", "keep-alive, X-Per-Hop"],
        ["X-Per-Hop", "1"],
        ["Proxy-Authorization", "Basic abc"],
        ["Transfer-Encoding", "chunked"],
        ["Expect", "100-continue"],
      ],
    }),
    session,
    browser,
  );
  expect(requests[0]!.method).toBe("POST");
  expect(requests[0]!.body!.toString()).toBe('{"name":"x"}');
  // Host, length, encoding and User-Agent are the browser's side to set.
  expect(requests[0]!.headers).toEqual({
    "content-type": "application/json",
    accept: "application/json",
    "x-request-id": "42",
    "x-trace": "a, b",
  });
});

test("the site's cookies stay in the browser, and the body's length is the decoded one", async () => {
  const { browser } = browserOf(() => ({
    status: 200,
    statusText: "OK",
    headers: [
      { name: "Content-Type", value: "text/plain" },
      { name: "Set-Cookie", value: "sid=secret; HttpOnly" },
      { name: "Set-Cookie", value: "csrf=also-secret" },
      { name: "Content-Encoding", value: "gzip" },
      { name: "Content-Length", value: "3" },
      { name: "Transfer-Encoding", value: "chunked" },
      { name: "Cache-Control", value: "no-store" },
    ],
    body: Buffer.from("decoded body"),
  }));
  const answer = await answerCall(incoming("/https://portal.example.com/"), session, browser);
  expect(answer.headers).toEqual([
    ["Content-Type", "text/plain"],
    ["Cache-Control", "no-store"],
    ["content-length", "12"],
  ]);
  // A HEAD has no body to measure: the site's own length stands.
  const head = await answerCall(incoming("/https://portal.example.com/", { method: "HEAD" }), session, browser);
  expect(head.headers).toEqual([
    ["Content-Type", "text/plain"],
    ["Content-Length", "3"],
    ["Cache-Control", "no-store"],
  ]);
  const empty = browserOf(() => response(204));
  expect((await answerCall(incoming("/https://portal.example.com/"), session, empty.browser)).headers).toEqual([]);
});

test("a redirect to an allowed host comes back through the port; any other is left as the site wrote it", async () => {
  let location = "/home";
  const { browser, requests } = browserOf(() => response(302, "", { Location: location }));
  const to = async (via = `localhost:${PORT}`) =>
    headerOf(await answerCall({ ...incoming("/https://portal.example.com/a/b"), headers: [["Host", via]] }, session, browser), "location");
  expect(await to()).toBe(`http://localhost:${PORT}/https://portal.example.com/home`);
  // The caller's own name for the port is kept.
  expect(await to(`127.0.0.1:${PORT}`)).toBe(`http://127.0.0.1:${PORT}/https://portal.example.com/home`);
  location = "https://sso.corp.example/login?next=%2Fa";
  expect(await to()).toBe(`http://localhost:${PORT}/https://sso.corp.example/login?next=%2Fa`);
  // Not a host of this session: the caller sees where the site sent it, and nothing follows it.
  location = "https://login.elsewhere.example/saml";
  expect(await to()).toBe("https://login.elsewhere.example/saml");
  expect(requests.every((r) => r.url === "https://portal.example.com/a/b")).toBe(true);
});

test("a request a web page sent is refused before its url is read", async () => {
  const { browser, requests } = browserOf(() => response(200));
  const answerOf = (headers: Array<[string, string]>) =>
    answerCall({ method: "POST", url: "/https://portal.example.com/api/delete", headers, body: Buffer.alloc(0) }, session, browser);

  // A page on another site: browsers name it.
  const page = await answerOf([["Host", `localhost:${PORT}`], ["Origin", "https://evil.example"]]);
  expect(page.status).toBe(403);
  expect(errorOf(page)).toContain("Requests from a web page are refused");
  // A navigation or an image tag carries no Origin, but is still marked.
  expect((await answerOf([["Host", `localhost:${PORT}`], ["Sec-Fetch-Site", "cross-site"]])).status).toBe(403);
  expect((await answerOf([["Host", `localhost:${PORT}`], ["sec-fetch-dest", "image"]])).status).toBe(403);
  // A name that resolves to this computer (DNS rebinding) is not the port's name.
  const rebound = await answerOf([["Host", `evil.example:${PORT}`]]);
  expect(rebound.status).toBe(403);
  expect(errorOf(rebound)).toBe(`This port answers only to localhost:${PORT}.`);
  expect((await answerOf([["Host", "localhost:1"]])).status).toBe(403);
  expect((await answerOf([])).status).toBe(403);
  // No answer invites a page to read it.
  expect(page.headers.some(([n]) => n.toLowerCase().startsWith("access-control-"))).toBe(false);
  expect(requests).toHaveLength(0);

  // A script is not a page: Node's own fetch marks its requests with a mode, and nothing else.
  expect((await answerOf([["Host", `localhost:${PORT}`], ["sec-fetch-mode", "cors"], ["accept-language", "*"]])).status).toBe(200);
  expect((await answerOf([["Host", `127.0.0.1:${PORT}`]])).status).toBe(200);
  expect((await answerOf([["Host", `[::1]:${PORT}`]])).status).toBe(200);
});

test("a call the browser cannot make is the proxy's error, not the site's", async () => {
  const failing = browserOf(() => {
    throw new Error("apiRequestContext.fetch: getaddrinfo ENOTFOUND portal.example.com\nCall log:\n  - → GET https://portal.example.com/");
  });
  const failed = await answerCall(incoming("/https://portal.example.com/"), session, failing.browser);
  expect(failed.status).toBe(502);
  expect(errorOf(failed)).toBe(
    "The call to portal.example.com failed: apiRequestContext.fetch: getaddrinfo ENOTFOUND portal.example.com",
  );
  expect(headerOf(failed, PROXY_ERROR_HEADER)).toBe("1");

  const gone = browserOf(() => {
    throw new Error("apiRequestContext.fetch: Target page, context or browser has been closed");
  });
  expect((await answerCall(incoming("/https://portal.example.com/"), session, gone.browser)).status).toBe(503);
  // The port is taken before the browser has started.
  const early = await answerCall(incoming("/https://portal.example.com/"), session, null);
  expect(early.status).toBe(503);
  expect(errorOf(early)).toBe("The browser of the session “Portal” is not open yet.");
});

test("the port answers on this computer, as curl calls it", async () => {
  const { browser, requests } = browserOf((request) =>
    response(request.method === "POST" ? 201 : 200, `hello ${request.method}`, { "Content-Type": "text/plain", "Set-Cookie": "sid=1" }),
  );
  running = await startProxy(() => session, () => browser);

  const got = await call(PORT, "/https://portal.example.com/api?x=1");
  expect(got.status).toBe(200);
  expect(got.body).toBe("hello GET");
  expect(got.headers["set-cookie"]).toBeUndefined();
  expect(requests[0]!.url).toBe("https://portal.example.com/api?x=1");

  const posted = await call(PORT, "/https://portal.example.com/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"a":1}',
  });
  expect(posted.status).toBe(201);
  expect(requests[1]!.body!.toString()).toBe('{"a":1}');
  expect(requests[1]!.headers["content-type"]).toBe("application/json");

  // HEAD has headers and no body.
  const head = await call(PORT, "/https://portal.example.com/api", { method: "HEAD" });
  expect(head.status).toBe(200);
  expect(head.body).toBe("");

  const page = await call(PORT, "/https://portal.example.com/api", { headers: { Origin: "https://evil.example" } });
  expect(page.status).toBe(403);

  // A second listener on the port is refused in words.
  await expect(startProxy(() => session, () => browser)).rejects.toBeInstanceOf(PortInUseError);

  await running.close();
  running = null;
  expect(await refused(PORT)).toBe(true);
});

test("each call through the port is traced: what was asked, and what the site or the proxy answered", async () => {
  const { browser } = browserOf(() =>
    response(200, '{"ok":true}', { "Content-Type": "application/json", "Set-Cookie": "sid=secret; HttpOnly" }),
  );
  const traces = new TraceLog();
  let open: ProxyBrowser | null = browser;
  running = await startProxy(() => session, () => open, traces);

  const got = await call(PORT, "/https://portal.example.com/api?x=1", {
    method: "POST",
    headers: { "Content-Type": "text/plain", "X-Request-Id": "7" },
    body: "hello",
  });
  expect(got.headers["set-cookie"]).toBeUndefined();
  await call(PORT, "/https://evil.example/");
  await call(PORT, "/https://portal.example.com/", { headers: { Origin: "https://evil.example" } });
  open = null;
  await call(PORT, "/https://portal.example.com/later");

  const list = traces.list();
  expect(list.map((t) => [t.method, t.url, t.status, t.refused ?? null])).toEqual([
    ["GET", "https://portal.example.com/later", 503, "The browser of the session “Portal” is not open yet."],
    ["GET", "https://portal.example.com/", 403, "Requests from a web page are refused. Call this port from a script or a command line."],
    ["GET", "https://evil.example/", 403, "evil.example is not one of the hosts the session “Portal” allows."],
    ["POST", "https://portal.example.com/api?x=1", 200, null],
  ]);

  const first = traces.get(list[3]!.id)!;
  expect(first.request.headers).toContainEqual(["X-Request-Id", "7"]);
  // What the browser sets itself is shown as the caller sent it, marked as not passed on.
  expect(first.request.notPassedOn).toEqual(["host", "connection", "content-length"]);
  expect(traces.get(list[2]!.id)!.request.notPassedOn).toBeUndefined();
  expect(first.request.body).toEqual({ size: 5, text: "hello", truncated: false, binary: false });
  expect(first.response.headers).toContainEqual(["Set-Cookie", `sid=${KEPT_IN_BROWSER}`]);
  expect(first.response.body.text).toBe('{"ok":true}');
  expect(first.ms).toBeGreaterThanOrEqual(0);
  expect(JSON.stringify(traces.list().map((t) => traces.get(t.id)))).not.toContain("secret");

  const refusedTrace = traces.get(list[2]!.id)!;
  expect(refusedTrace.response.headers).toContainEqual([PROXY_ERROR_HEADER, "1"]);
});
