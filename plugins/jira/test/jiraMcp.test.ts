// Automates the MCP scenarios of specs/jira-integration/jira-plugin
// .feature.md through the Jira plugin's host half (src/host.ts): a Jira
// site kept with the MCP server that reads it, the sign-in to that server
// at the browser, what is kept of it and where, the tool that reads an
// issue, and the issue as the import reads it. The MCP server is a loopback
// stub that speaks streamable HTTP and, when told to, asks for a sign-in
// the way the MCP specification has it — protected-resource metadata, an
// authorization server that registers clients, PKCE; the browser is the
// test, following the sign-in page's redirect to where it comes back.

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { importReaders } from "@specdriven/app/src/plugins/host/loader";
import { handleApi, reloader } from "@specdriven/app/src/server/api";
import { createFeature } from "@specdriven/app/src/server/features";
import { setSecretBackend } from "@specdriven/app/src/server/secrets";
import { writeState } from "@specdriven/app/src/server/state";
import { issueArguments, outline, pickIssueTool, resultText, type McpTool } from "../src/server/mcpIssue";
import { normalizeMcpUrl } from "../src/server/mcpServers";
import { mountImportSpecs, mountJira } from "./app";

const SITE = "https://jira.acme.com";

const GET_ISSUE: McpTool = {
  name: "jira_get_issue",
  description: "Get details of a specific Jira issue",
  inputSchema: { properties: { issue_key: { type: "string" }, fields: { type: "string" } }, required: ["issue_key"] },
};
const SEARCH: McpTool = { name: "jira_search", inputSchema: { properties: { jql: { type: "string" } }, required: ["jql"] } };

/** The tools for hours a server with only the two above has. */
const ONLY_SEARCH = { search: "jira_search", worklogs: null, add: null, edit: null, remove: null, whoami: null, update: null, fields: null };

/** The stub's knobs, set by each test. */
let stubbed: {
  /** Whether the server asks for a sign-in. */
  auth: boolean;
  tools: McpTool[];
  /** What a tool call answers. */
  answer: (call: { name: string; arguments: Record<string, unknown> }) => unknown;
  /** Whether the authorization server registers clients. */
  registers: boolean;
};
let server: ReturnType<typeof Bun.serve>;
let mcp: string;
/** What reached the stub: `METHOD /path`, and for the MCP endpoint the JSON-RPC method after it. */
let seen: string[];
/** The tool calls made, and the bearer each carried. */
let calls: { name: string; arguments: Record<string, unknown>; auth: string | null }[];
/** The clients registered, as they named themselves. */
let registered: { redirect_uris: string[]; client_name: string; token_endpoint_auth_method: string }[];
/** The access token the stub takes now, and the refresh token it trades for the next. */
let access: string;
let refresh: string | null;
let issued: number;
const codes = new Map<string, { challenge: string; redirect: string }>();

const rpc = (id: unknown, result: unknown) => Response.json({ jsonrpc: "2.0", id, result });
const oauthError = (error: string) => Response.json({ error }, { status: 400 });

function stub(): string {
  server = Bun.serve({
    port: 0,
    async fetch(req) {
      const url = new URL(req.url);
      const origin = url.origin;
      const note = (more = "") => seen.push(`${req.method} ${url.pathname}${more}`);
      if (url.pathname.startsWith("/.well-known/oauth-protected-resource")) {
        note();
        return Response.json({ resource: `${origin}/mcp`, authorization_servers: [origin] });
      }
      if (url.pathname === "/.well-known/oauth-authorization-server") {
        note();
        return Response.json({
          issuer: origin,
          authorization_endpoint: `${origin}/authorize`,
          token_endpoint: `${origin}/token`,
          ...(stubbed.registers ? { registration_endpoint: `${origin}/register` } : {}),
          response_types_supported: ["code"],
          grant_types_supported: ["authorization_code", "refresh_token"],
          code_challenge_methods_supported: ["S256"],
          token_endpoint_auth_methods_supported: ["none"],
        });
      }
      if (url.pathname === "/register" && req.method === "POST") {
        note();
        const body = (await req.json()) as (typeof registered)[number];
        registered.push(body);
        return Response.json({ ...body, client_id: `client-${registered.length}` }, { status: 201 });
      }
      if (url.pathname === "/authorize") {
        // The sign-in page, with the user signed in already: straight back with a code.
        note();
        const code = `code-${codes.size + 1}`;
        const redirect = url.searchParams.get("redirect_uri")!;
        codes.set(code, { challenge: url.searchParams.get("code_challenge")!, redirect });
        const back = new URL(redirect);
        back.searchParams.set("code", code);
        back.searchParams.set("state", url.searchParams.get("state") ?? "");
        return new Response(null, { status: 302, headers: { Location: back.href } });
      }
      if (url.pathname === "/token" && req.method === "POST") {
        const form = new URLSearchParams(await req.text());
        note(` ${form.get("grant_type")}`);
        if (form.get("grant_type") === "authorization_code") {
          const code = codes.get(form.get("code") ?? "");
          const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
          if (!code || code.challenge !== challenge || code.redirect !== form.get("redirect_uri")) return oauthError("invalid_grant");
        } else if (refresh === null || form.get("refresh_token") !== refresh) {
          return oauthError("invalid_grant");
        }
        issued += 1;
        access = `access-${issued}`;
        refresh = `refresh-${issued}`;
        return Response.json({ access_token: access, token_type: "Bearer", expires_in: 3600, refresh_token: refresh });
      }
      if (url.pathname !== "/mcp") {
        note();
        return new Response("Not found", { status: 404 });
      }
      const auth = req.headers.get("authorization");
      if (stubbed.auth && auth !== `Bearer ${access}`) {
        note(" 401");
        return new Response(null, {
          status: 401,
          headers: { "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp"` },
        });
      }
      // No stream of the server's own, and no session to end.
      if (req.method !== "POST") return new Response(null, { status: 405 });
      const message = (await req.json()) as { id?: unknown; method: string; params?: Record<string, unknown> };
      note(` ${message.method}`);
      if (message.id === undefined) return new Response(null, { status: 202 });
      if (message.method === "initialize") {
        return rpc(message.id, {
          protocolVersion: message.params!.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: "jira-stub", version: "1" },
        });
      }
      if (message.method === "tools/list") return rpc(message.id, { tools: stubbed.tools.map((t) => ({ ...t, inputSchema: { type: "object", ...t.inputSchema } })) });
      if (message.method === "tools/call") {
        const call = message.params as { name: string; arguments: Record<string, unknown> };
        calls.push({ ...call, auth });
        return rpc(message.id, stubbed.answer(call));
      }
      return Response.json({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: "Method not found" } });
    },
  });
  return `http://127.0.0.1:${server.port}/mcp`;
}

/** An issue as a server that trims Jira's JSON answers it. */
const trimmed = (key: string) => ({
  id: "10001",
  key,
  summary: `${key} summary`,
  description: "The quote is priced\nfrom the customer's tier.",
  status: { name: "Open", category: "To Do" },
  issue_type: { name: "Story" },
  assignee: { display_name: "Pat Example", email: "pat@acme.com", avatar_url: "https://jira.acme.com/a.png" },
  labels: ["quotes", "pricing"],
  comments: [{ author: { display_name: "Pat Example" }, body: "Agreed with sales.", created: "2026-10-01" }],
  parent: null,
});

const text = (value: unknown) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] });

let root: string;
let home: string;
const realRoot = process.env.SPECDRIVEN_ROOT;
const realHome = process.env.SPECDRIVEN_HOME;
const realHosted = process.env.SPECDRIVEN_HOSTED;

let unmount: (() => Promise<void>) | null = null;
/** The import's routes, which ask the plugin's reader. */
let unmountImport: (() => Promise<void>) | null = null;
const jiraOn = async (on: boolean) => {
  await unmount?.();
  unmount = on ? await mountJira() : null;
};

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-jira-mcp-"));
  home = await mkdtemp(join(tmpdir(), "specdriven-jira-mcp-home-"));
  process.env.SPECDRIVEN_ROOT = root;
  process.env.SPECDRIVEN_HOME = home;
  delete process.env.SPECDRIVEN_HOSTED;
  // The plugin's secret store reads this test's home, not what the last test left in memory.
  setSecretBackend("jira.mcp", null);
  const data = join(root, "data");
  await createFeature(data, "Seed");
  await writeState({ dataRepo: data }, root);
  unmountImport = await mountImportSpecs();
  await jiraOn(true);
  stubbed = { auth: true, tools: [SEARCH, GET_ISSUE], answer: (call) => text(trimmed(String(call.arguments.issue_key))), registers: true };
  seen = [];
  calls = [];
  registered = [];
  codes.clear();
  access = "access-0";
  refresh = null;
  issued = 0;
  mcp = stub();
});

afterEach(async () => {
  reloader.stop();
  server.stop(true);
  await jiraOn(false);
  await unmountImport?.();
  unmountImport = null;
  await rm(root, { recursive: true, force: true });
  await rm(home, { recursive: true, force: true });
  for (const [name, value] of [
    ["SPECDRIVEN_ROOT", realRoot],
    ["SPECDRIVEN_HOME", realHome],
    ["SPECDRIVEN_HOSTED", realHosted],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

/** The app as a web server at http://localhost, or — `desktop` — as the desktop app, whose pages have no http address. */
const request = (method: string, path: string, body?: unknown, desktop = false) =>
  handleApi(
    new Request(`${desktop ? "app://specdriven" : "http://localhost"}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );

interface Listed {
  site: string;
  url: string;
  tool?: string;
  signedIn: boolean;
  page?: string;
  error?: string;
  tools?: string[];
  reads?: string | null;
  chosen?: Record<string, string>;
  hours?: Record<string, string | null>;
}
type Answer = { servers?: Listed[]; page?: string; error?: string };

const call = async (method: string, path: string, body?: unknown, desktop = false) => {
  const res = (await request(method, path, body, desktop))!;
  return { status: res.status, body: (await res.json()) as Answer };
};

const add = (desktop = false, site = SITE, url = mcp) => call("POST", "/api/jira/mcp", { site, url }, desktop);
const listed = async () => (await call("GET", "/api/jira/mcp")).body.servers!;

/**
 * The browser: open the sign-in page, and follow it to where it comes back
 * — the app's own route, or the plugin's listener on this device. Answers
 * what the page it ends on says.
 */
async function browse(page: string): Promise<{ status: number; html: string; back: URL }> {
  const signIn = await fetch(page, { redirect: "manual" });
  const back = new URL(signIn.headers.get("location")!);
  const res = back.origin === "http://localhost" ? (await handleApi(new Request(back.href)))! : await fetch(back.href);
  return { status: res.status, html: await res.text(), back };
}

/** A site added and signed in to. */
async function signedIn(desktop = false): Promise<void> {
  const { body } = await add(desktop);
  expect((await browse(body.page!)).status).toBe(200);
}

const reader = () => importReaders.get("jira")!;
const refTo = (key: string) => ({ url: `${SITE}/browse/${key}`, base: SITE, key });

async function refusal(run: Promise<unknown>): Promise<{ status?: number; message: string }> {
  try {
    await run;
  } catch (e) {
    return { status: (e as { status?: number }).status, message: (e as Error).message };
  }
  throw new Error("nothing was refused");
}

const secretsFile = () => join(home, "secrets", "jira.mcp.json");
const settingsFile = () => join(root, ".specdriven", "settings.yaml");

describe("a Jira site read through an MCP server", () => {
  test("a server that asks for no sign-in is kept as soon as it answers, with the tool that reads an issue", async () => {
    stubbed.auth = false;
    const res = await add();
    expect(res.status).toBe(200);
    expect(res.body.page).toBeUndefined();
    expect(res.body.servers).toEqual([
      { site: SITE, url: mcp, signedIn: true, tools: ["jira_search", "jira_get_issue"], reads: "jira_get_issue", hours: ONLY_SEARCH },
    ]);
    expect(seen).toEqual(["POST /mcp initialize", "POST /mcp notifications/initialized", "POST /mcp tools/list"]);
  });

  test("the site may be named by one of its issue urls, and is kept in the plugin's settings with its server", async () => {
    stubbed.auth = false;
    const res = await add(false, `${SITE}/browse/ABC-1`);
    expect(res.body.servers![0]!.site).toBe(SITE);
    const settings = await readFile(settingsFile(), "utf8");
    expect(settings).toContain("mcpServers");
    expect(settings).toContain(mcp);
  });

  test("a blank site, or a server url that is none, is refused before anything is asked", async () => {
    expect((await add(false, "not a url")).body.error).toMatch(/Jira site's url/);
    expect((await add(false, SITE, "mcp.acme.com")).body.error).toMatch(/MCP server's url/);
    expect((await add(false, SITE, "ftp://mcp.acme.com/mcp")).status).toBe(400);
    expect(seen).toEqual([]);
    expect(await listed()).toEqual([]);
  });

  test("a url nothing answers at as an MCP server is not kept, and says why", async () => {
    const missing = await add(false, SITE, mcp.replace("/mcp", "/nothing"));
    expect(missing.status).toBe(400);
    expect(missing.body.error).toMatch(/No MCP server answers at .*\/nothing \(HTTP 404\)/);
    server.stop(true);
    const down = await add();
    expect(down.status).toBe(400);
    expect(down.body.error).toMatch(/Could not reach the MCP server/);
    expect(await listed()).toEqual([]);
  });

  test("a second server for a site takes the place of the first, and Remove forgets the site", async () => {
    stubbed.auth = false;
    await add();
    expect(await readFile(secretsFile(), "utf8")).toContain(`"${mcp}"`);
    await add(false, SITE, `${mcp}?v=2`);
    expect((await listed()).map((s) => s.url)).toEqual([`${mcp}?v=2`]);
    // What was kept for the first server went with it.
    expect(await readFile(secretsFile(), "utf8")).not.toContain(`"${mcp}"`);
    const gone = await call("DELETE", "/api/jira/mcp", { site: SITE });
    expect(gone.body).toEqual({ servers: [] });
    expect(await reader().sites()).toEqual([]);
  });

  test("the server's url is kept without a fragment or a name before the host", () => {
    expect(normalizeMcpUrl(" https://pat:secret@mcp.acme.com/jira/mcp?site=a#top ")).toBe("https://mcp.acme.com/jira/mcp?site=a");
    expect(normalizeMcpUrl("mcp.acme.com/mcp")).toBeNull();
    expect(normalizeMcpUrl("file:///etc/passwd")).toBeNull();
  });
});

describe("signing in at the browser", () => {
  test("a server that asks for a sign-in answers with the page to open, and the site waits for the browser", async () => {
    const res = await add();
    expect(res.status).toBe(200);
    const page = new URL(res.body.page!);
    expect(page.origin + page.pathname).toBe(mcp.replace("/mcp", "/authorize"));
    expect(page.searchParams.get("response_type")).toBe("code");
    expect(page.searchParams.get("code_challenge_method")).toBe("S256");
    expect(page.searchParams.get("redirect_uri")).toBe("http://localhost/api/jira/mcp/callback");
    expect(page.searchParams.get("state")!.length).toBeGreaterThan(20);
    // The plugin registered itself as a client that keeps no secret.
    expect(registered).toHaveLength(1);
    expect(registered[0]!.client_name).toBe("SpecDriven");
    expect(registered[0]!.redirect_uris).toEqual(["http://localhost/api/jira/mcp/callback"]);
    expect(registered[0]!.token_endpoint_auth_method).toBe("none");
    expect(res.body.servers).toEqual([{ site: SITE, url: mcp, signedIn: false, page: res.body.page! }]);
  });

  test("the browser comes back to the app's own route, and the site is signed in", async () => {
    const { body } = await add();
    const end = await browse(body.page!);
    expect(end.status).toBe(200);
    expect(end.html).toContain("<h1>Signed in</h1>");
    expect(end.html).toContain(`Signed in to the MCP server for ${SITE}`);
    expect(seen).toContain("POST /token authorization_code");
    expect(await listed()).toEqual([
      { site: SITE, url: mcp, signedIn: true, tools: ["jira_search", "jira_get_issue"], reads: "jira_get_issue", hours: ONLY_SEARCH },
    ]);
  });

  test("the desktop app has no address to come back to, so the plugin listens on this device until the browser is back", async () => {
    const { body } = await add(true);
    const redirect = new URL(new URL(body.page!).searchParams.get("redirect_uri")!);
    expect(redirect.hostname).toBe("127.0.0.1");
    expect(redirect.pathname).toBe("/callback");
    expect(redirect.port).not.toBe(String(server.port));
    const end = await browse(body.page!);
    expect(end.status).toBe(200);
    expect(end.html).toContain("<h1>Signed in</h1>");
    expect((await listed())[0]!.signedIn).toBe(true);
    // Nothing listens there any more.
    await expect(fetch(redirect.href)).rejects.toThrow();
  });

  test("what the browser brings back is checked against the sign-in that is waiting", async () => {
    const { body } = await add();
    const forged = (await handleApi(new Request("http://localhost/api/jira/mcp/callback?code=code-9&state=not-the-one")))!;
    expect(forged.status).toBe(400);
    expect(await forged.text()).toContain("SpecDriven is not waiting for this sign-in");
    expect(seen).not.toContain("POST /token authorization_code");
    // The sign-in that is waiting still is, and ends as it should.
    expect((await listed())[0]!.page).toBe(body.page!);
    expect((await browse(body.page!)).status).toBe(200);
    // And only once: the same page a second time finds nothing waiting.
    const state = new URL(body.page!).searchParams.get("state")!;
    const again = (await handleApi(new Request(`http://localhost/api/jira/mcp/callback?code=code-1&state=${state}`)))!;
    expect(again.status).toBe(400);
  });

  test("a sign-in refused at the browser is said on its page and under the site, which stays signed out", async () => {
    const { body } = await add();
    const state = new URL(body.page!).searchParams.get("state")!;
    const res = (await handleApi(
      new Request(`http://localhost/api/jira/mcp/callback?error=access_denied&error_description=${encodeURIComponent("The user <b>said</b> no")}&state=${state}`),
    ))!;
    expect(res.status).toBe(400);
    const html = await res.text();
    expect(html).toContain("<h1>Not signed in</h1>");
    expect(html).toContain("The user &lt;b&gt;said&lt;/b&gt; no");
    expect(await listed()).toEqual([
      { site: SITE, url: mcp, signedIn: false, error: "The sign-in to the MCP server was not finished: The user <b>said</b> no" },
    ]);
  });

  test("a server whose sign-in the plugin cannot register for is not kept, and says why", async () => {
    stubbed.registers = false;
    const res = await add();
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Could not reach the MCP server at .*: .*dynamic client registration/i);
    expect(await listed()).toEqual([]);
  });

  test("a sign-in page that is no web address is never handed to the browser", async () => {
    const real = server;
    const evil = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const res = await fetch(new Request(`http://127.0.0.1:${real.port}${url.pathname}${url.search}`, req));
        if (url.pathname !== "/.well-known/oauth-authorization-server") return res;
        return Response.json({ ...((await res.json()) as object), authorization_endpoint: "javascript:alert(1)//" });
      },
    });
    try {
      const res = await add(false, SITE, `http://127.0.0.1:${evil.port}/mcp`);
      expect(res.status).toBe(400);
      expect(res.body.page).toBeUndefined();
      expect(await listed()).toEqual([]);
    } finally {
      evil.stop(true);
    }
  });

  test("Sign in on a site that is signed in asks the server again and opens no page; on one that is not, it starts over", async () => {
    await signedIn();
    seen = [];
    const check = await call("POST", "/api/jira/mcp/sign-in", { site: SITE });
    expect(check.body.page).toBeUndefined();
    expect(check.body.servers![0]!.signedIn).toBe(true);
    expect(seen).not.toContain("GET /authorize");
    // The server forgets the token and has no refresh for it.
    access = "revoked";
    refresh = null;
    const over = await call("POST", "/api/jira/mcp/sign-in", { site: SITE });
    expect(over.body.page).toMatch(/\/authorize\?/);
    expect(over.body.servers![0]!.signedIn).toBe(false);
    // The client registered for this redirect is the one used again.
    expect(registered).toHaveLength(1);
    expect((await browse(over.body.page!)).status).toBe(200);
    expect((await listed())[0]!.signedIn).toBe(true);
    expect((await call("POST", "/api/jira/mcp/sign-in", { site: "https://other.acme.com" })).status).toBe(404);
  });
});

describe("what signs in stays on this device", () => {
  test("the tokens are in an owner-only file of the plugin's, and never in the settings or what the browser half is sent", async () => {
    await signedIn();
    const kept = await readFile(secretsFile(), "utf8");
    expect(kept).toContain(access);
    expect(kept).toContain(refresh!);
    expect((await stat(secretsFile())).mode & 0o777).toBe(0o600);
    const settings = await readFile(settingsFile(), "utf8");
    const list = JSON.stringify(await listed());
    for (const secret of [access, refresh!, "client-1"]) {
      expect(settings).not.toContain(secret);
      expect(list).not.toContain(secret);
    }
  });

  test("Remove forgets the sign-in, unless another site is read through the same server", async () => {
    await signedIn();
    stubbed.auth = true;
    const second = await add(false, "https://jira.other.com");
    expect(second.body.page).toBeUndefined();
    expect(second.body.servers!.map((s) => s.signedIn)).toEqual([true, true]);
    await call("DELETE", "/api/jira/mcp", { site: SITE });
    expect(await readFile(secretsFile(), "utf8")).toContain(access);
    await call("DELETE", "/api/jira/mcp", { site: "https://jira.other.com" });
    expect(await Bun.file(secretsFile()).exists()).toBe(false);
  });

  test("the sign-in is kept while the plugin is off", async () => {
    await signedIn();
    await jiraOn(false);
    expect(await request("GET", "/api/jira/mcp")).toBeNull();
    await jiraOn(true);
    // What the server offers is asked again; that the site is signed in is kept.
    expect(await listed()).toEqual([{ site: SITE, url: mcp, signedIn: true }]);
  });

  test("the hosted app refuses the routes", async () => {
    await jiraOn(false);
    process.env.SPECDRIVEN_HOSTED = "1";
    await jiraOn(true);
    expect((await call("GET", "/api/jira/mcp")).status).toBe(403);
    expect((await add()).status).toBe(403);
    expect((await request("GET", "/api/jira/mcp/callback?code=a&state=b"))!.status).toBe(403);
    expect(seen).toEqual([]);
  });
});

describe("an issue read through the site's MCP server", () => {
  test("the site is one the import reads, and its issue is the tool's answer as an outline", async () => {
    expect(await reader().sites()).toEqual([]);
    await signedIn();
    expect(await reader().sites()).toEqual([{ base: SITE }]);
    expect((await call("GET", "/api/import/sites")).body as unknown).toEqual({ jira: [{ base: SITE }] });
    seen = [];
    const read = await reader().read(refTo("ABC-1"));
    expect(seen).toEqual(["POST /mcp initialize", "POST /mcp notifications/initialized", "POST /mcp tools/list", "POST /mcp tools/call"]);
    expect(calls).toEqual([{ name: "jira_get_issue", arguments: { issue_key: "ABC-1" }, auth: `Bearer ${access}` }]);
    expect(read.url).toBe(`${SITE}/browse/ABC-1`);
    expect(read.title).toBe("ABC-1");
    expect(read.text).toBe(
      [
        "key: ABC-1",
        "summary: ABC-1 summary",
        "issue_type: Story",
        "status: Open",
        "labels: quotes, pricing",
        "description:",
        "  The quote is priced",
        "  from the customer's tier.",
        "id: 10001",
        "assignee: Pat Example",
        "comments:",
        "  - author: Pat Example",
        "    body: Agreed with sales.",
        "    created: 2026-10-01",
      ].join("\n"),
    );
  });

  test("an answer in words is read as it is, and one with structured content as that", async () => {
    await signedIn();
    stubbed.answer = () => text("# ABC-3\n\nAs a broker I want a quote.");
    expect((await reader().read(refTo("ABC-3"))).text).toBe("# ABC-3\n\nAs a broker I want a quote.");
    stubbed.answer = () => ({ content: [{ type: "text", text: "see structured" }], structuredContent: { key: "ABC-4", summary: "Structured" } });
    expect((await reader().read(refTo("ABC-4"))).text).toBe("key: ABC-4\nsummary: Structured");
  });

  test("an answer a server wraps as text in one result field is read as the issue inside", async () => {
    await signedIn();
    const result = JSON.stringify({ key: "ABC-5", summary: "Wrapped", status: { name: "Open", category: "To Do" }, description: "As a broker\nI want a quote." }, null, 2);
    stubbed.answer = () => ({ content: [{ type: "text", text: result }], structuredContent: { result } });
    expect((await reader().read(refTo("ABC-5"))).text).toBe(["key: ABC-5", "summary: Wrapped", "status: Open", "description:", "  As a broker", "  I want a quote."].join("\n"));
  });

  test("a token the server no longer takes is renewed without the browser", async () => {
    await signedIn();
    const first = access;
    access = "expired-on-the-server";
    seen = [];
    const read = await reader().read(refTo("ABC-5"));
    expect(read.title).toBe("ABC-5");
    expect(seen).toContain("POST /token refresh_token");
    expect(seen).not.toContain("GET /authorize");
    expect(calls[0]!.auth).toBe(`Bearer ${access}`);
    expect(access).not.toBe(first);
    expect(await readFile(secretsFile(), "utf8")).toContain(access);
  });

  test("a sign-in that can no longer be renewed says to sign in again, and opens nothing", async () => {
    await signedIn();
    access = "revoked";
    refresh = null;
    seen = [];
    const refused = await refusal(reader().read(refTo("ABC-6")));
    expect(refused.status).toBe(401);
    expect(refused.message).toBe(`The MCP server at ${mcp} asks for a sign-in — sign in under Settings → Jira.`);
    expect(seen).not.toContain("GET /authorize");
    expect(registered).toHaveLength(1);
    expect(calls).toEqual([]);
  });

  test("a site added but never signed in to says to sign in", async () => {
    await add();
    const refused = await refusal(reader().read(refTo("ABC-7")));
    expect(refused.status).toBe(401);
    expect(refused.message).toMatch(/asks for a sign-in — sign in under Settings → Jira/);
  });

  test("an issue the tool refuses is said with the server's words, a missing one as not found", async () => {
    await signedIn();
    stubbed.answer = () => ({ content: [{ type: "text", text: "Issue ABC-404 does not exist" }], isError: true });
    const missing = await refusal(reader().read(refTo("ABC-404")));
    expect(missing).toEqual({ status: 404, message: "The MCP server could not read ABC-404: Issue ABC-404 does not exist" });
    stubbed.answer = () => ({ content: [{ type: "text", text: "Jira is down for maintenance" }], isError: true });
    expect((await refusal(reader().read(refTo("ABC-8")))).status).toBe(502);
    stubbed.answer = () => ({ content: [] });
    expect((await refusal(reader().read(refTo("ABC-9")))).message).toBe("The MCP server's tool jira_get_issue answered nothing for ABC-9.");
  });

  test("a site with no MCP server says to add one, and the import's reader is gone with the plugin and in the demo", async () => {
    const refused = await refusal(reader().read(refTo("ABC-1")));
    expect(refused).toEqual({ status: 401, message: `No MCP server for ${SITE} — add one in Settings → Jira.` });
    await jiraOn(false);
    expect(importReaders.get("jira")).toBeNull();
    for (const method of ["GET", "POST", "DELETE"]) expect(await request(method, "/api/jira/mcp", {})).toBeNull();
    // What Jira kept a token under while its own API was read is gone with it.
    process.env.DEMO_MODE = "1";
    try {
      await jiraOn(true);
      expect(importReaders.get("jira")).toBeNull();
    } finally {
      delete process.env.DEMO_MODE;
    }
  });

  test("the plugin has no route for a Jira token or a pause between calls", async () => {
    for (const path of ["/api/jira/tokens", "/api/jira/pause"]) expect(await request("GET", path)).toBeNull();
  });
});

describe("the tool that reads an issue", () => {
  const named = (...names: string[]) => names.map((name) => ({ name }));

  test("it is found by its name, whatever the server's way of spelling it", () => {
    for (const name of ["jira_get_issue", "getJiraIssue", "get_issue", "jira-get-issue", "getIssue", "read_jira_ticket", "jira_issue_get", "get_issue_details"]) {
      expect(pickIssueTool(named("jira_search", "jira_get_issue_transitions", "getJiraIssueRemoteIssueLinks", name))?.name).toBe(name);
    }
    expect(pickIssueTool(named("jira_search", "jira_create_issue", "jira_get_project_issues", "github_get_issue"))).toBeNull();
    // The plain name before a longer one.
    expect(pickIssueTool(named("get_issue_details", "get_issue"))?.name).toBe("get_issue");
  });

  test("the one chosen in Settings is the one used, and one the server no longer has is none", () => {
    expect(pickIssueTool(named("jira_get_issue", "fetch_story"), "fetch_story")?.name).toBe("fetch_story");
    expect(pickIssueTool(named("jira_get_issue"), "fetch_story")).toBeNull();
  });

  test("it is called with the issue's key under the argument its schema names for it", () => {
    const args = (properties: string[], required: string[] = []) =>
      issueArguments(
        { name: "t", inputSchema: { properties: Object.fromEntries(properties.map((p) => [p, {}])), required } },
        { base: "https://acme.atlassian.net/jira", key: "ABC-1" },
      );
    expect(args(["issue_key", "fields", "comment_limit"])).toEqual({ issue_key: "ABC-1" });
    expect(args(["issueIdOrKey", "expand"])).toEqual({ issueIdOrKey: "ABC-1" });
    expect(args(["id", "key"])).toEqual({ key: "ABC-1" });
    // A server of several sites is told which: Atlassian's takes the site's url.
    expect(args(["cloudId", "issueIdOrKey"], ["cloudId", "issueIdOrKey"])).toEqual({
      issueIdOrKey: "ABC-1",
      cloudId: "https://acme.atlassian.net",
    });
    // A name of the server's own, when it is the one argument it must have.
    expect(args(["story", "verbose"], ["story"])).toEqual({ story: "ABC-1" });
    expect(args(["jql", "limit"])).toBeNull();
    expect(issueArguments({ name: "t" }, { base: SITE, key: "ABC-1" })).toBeNull();
  });

  test("a server with no tool named for it says so with its tools, until one is chosen in Settings", async () => {
    stubbed.auth = false;
    stubbed.tools = [SEARCH, { name: "fetch_story", inputSchema: { properties: { story: {} }, required: ["story"] } }];
    stubbed.answer = (call) => text(`Story ${call.arguments.story}`);
    const added = await add();
    expect(added.body.servers![0]).toMatchObject({ tools: ["jira_search", "fetch_story"], reads: null });
    const refused = await refusal(reader().read(refTo("ABC-1")));
    expect(refused.status).toBe(502);
    expect(refused.message).toBe(
      `No tool of the MCP server at ${mcp} is named as one that reads an issue — choose it under Settings → Jira. Its tools: jira_search, fetch_story.`,
    );
    const chosen = await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "fetch_story" });
    expect(chosen.body.servers![0]).toMatchObject({ tool: "fetch_story", reads: "fetch_story" });
    expect((await reader().read(refTo("ABC-1"))).text).toBe("Story ABC-1");
    expect(calls).toEqual([{ name: "fetch_story", arguments: { story: "ABC-1" }, auth: null }]);
    // Blank is the one found by its name again.
    const cleared = await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "" });
    expect(cleared.body.servers![0]!.tool).toBeUndefined();
    expect((await call("PUT", "/api/jira/mcp/tool", { site: SITE })).status).toBe(400);
    expect((await call("PUT", "/api/jira/mcp/tool", { site: "https://other.acme.com", tool: "x" })).status).toBe(404);
  });

  test("a tool chosen that the server no longer has, or that takes no issue key, is said", async () => {
    stubbed.auth = false;
    stubbed.tools = [GET_ISSUE, { name: "jira_list_projects", inputSchema: { properties: { limit: {} } } }];
    await add();
    await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "gone" });
    expect((await refusal(reader().read(refTo("ABC-1")))).message).toMatch(/has no tool named gone — choose the tool/);
    await call("PUT", "/api/jira/mcp/tool", { site: SITE, tool: "jira_list_projects" });
    expect((await refusal(reader().read(refTo("ABC-1")))).message).toBe(
      "The MCP server's tool jira_list_projects names no argument an issue's key goes in — choose another under Settings → Jira.",
    );
  });
});

describe("what a tool answered, as text", () => {
  test("Jira's own JSON loses what is for a program, says who and what by name, and puts the description before the comments", () => {
    const user = (displayName: string) => ({
      self: "https://jira.acme.com/rest/api/2/user?username=x",
      name: "x",
      key: "x",
      emailAddress: "x@acme.com",
      avatarUrls: { "48x48": "https://jira.acme.com/a.png" },
      displayName,
      active: true,
      timeZone: "Europe/Berlin",
    });
    const rest = {
      expand: "renderedFields,names",
      id: "10001",
      self: "https://jira.acme.com/rest/api/2/issue/10001",
      key: "ABC-1",
      fields: {
        comment: { comments: [{ self: "…", id: "1", author: user("Pat Example"), body: "Agreed.\nShip it." }], total: 1 },
        customfield_10100: null,
        customfield_10200: { self: "…", value: "High", id: "3" },
        customfield_10300: "",
        components: [{ self: "…", id: "5", name: "Quotes" }, { self: "…", id: "6", name: "Pricing" }],
        description: "h2. Goal\nPrice the quote.",
        issuetype: { self: "…", id: "7", name: "Story", subtask: false, iconUrl: "https://jira.acme.com/i.png", avatarId: 1 },
        labels: [],
        reporter: user("Ada Example"),
        status: { self: "…", name: "In Progress", id: "3", statusCategory: { self: "…", id: 4, key: "indeterminate", colorName: "yellow", name: "In Progress" } },
        subtasks: [{ id: "10002", key: "ABC-2", self: "…", fields: { summary: "Sub-task", status: { name: "Open" } } }],
        summary: "Price a quote",
      },
    };
    expect(resultText({ content: [{ type: "text", text: JSON.stringify(rest) }] })).toBe(
      [
        "key: ABC-1",
        "id: 10001",
        "fields:",
        "  summary: Price a quote",
        "  issuetype: Story",
        "  status: In Progress",
        "  description:",
        "    h2. Goal",
        "    Price the quote.",
        "  customfield_10200: High",
        "  components: Quotes, Pricing",
        "  reporter: Ada Example",
        "  subtasks:",
        "    - key: ABC-2",
        "      id: 10002",
        "      fields:",
        "        summary: Sub-task",
        "        status: Open",
        "  comment:",
        "    total: 1",
        "    comments:",
        "      - id: 1",
        "        author: Pat Example",
        "        body:",
        "          Agreed.",
        "          Ship it.",
      ].join("\n"),
    );
  });

  test("a name with a text beside it keeps both, and text that only looks like JSON stays as it is", () => {
    expect(outline({ fields: [{ name: "Acceptance Criteria", value: "The quote is shown" }] })).toBe(
      "fields:\n  - name: Acceptance Criteria\n    value: The quote is shown",
    );
    expect(resultText({ content: [{ type: "text", text: "{code} is not JSON" }] })).toBe("{code} is not JSON");
    expect(resultText({ content: [{ type: "image" }, { type: "text", text: " one " }, { type: "resource", resource: { text: "two" } }] })).toBe("one\n\ntwo");
    expect(resultText({})).toBe("");
  });
});
