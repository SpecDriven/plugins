// specdriven-shim:@specdriven/host
var m = globalThis.__specdriven?.modules?.["@specdriven/host"];
if (!m)
  throw new Error("SpecDriven did not publish @specdriven/host for plugins");
var host_default = m.default ?? m;
var A = m.A;
var AgentError = m.AgentError;
var BODY_EXCERPT_CHARS = m.BODY_EXCERPT_CHARS;
var EFFORT_LEVELS = m.EFFORT_LEVELS;
var HOSTED_REFUSAL = m.HOSTED_REFUSAL;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
var QTEST_PROGRAM = m.QTEST_PROGRAM;
var agents = m.agents;
var bodyExcerpt = m.bodyExcerpt;
var commitAndPush = m.commitAndPush;
var createFeature = m.createFeature;
var createFileDoc = m.createFileDoc;
var escapeXml = m.escapeXml;
var failureAttributes = m.failureAttributes;
var fileDocDirRel = m.fileDocDirRel;
var fileExists = m.fileExists;
var getLogger = m.getLogger;
var hasFileDoc = m.hasFileDoc;
var htmlToMarkdown = m.htmlToMarkdown;
var isDemoMode = m.isDemoMode;
var isHostedMode = m.isHostedMode;
var isJiraIssueKey = m.isJiraIssueKey;
var isPauseSeconds = m.isPauseSeconds;
var isPublishScope = m.isPublishScope;
var jiraIssueUrl = m.jiraIssueUrl;
var json = m.json;
var jsonlReader = m.jsonlReader;
var listFileDocs = m.listFileDocs;
var loadFileDoc = m.loadFileDoc;
var moduleIdFromUrl = m.moduleIdFromUrl;
var moduleWebUrl = m.moduleWebUrl;
var newFileDoc = m.newFileDoc;
var normalizeEffort = m.normalizeEffort;
var normalizeJiraBase = m.normalizeJiraBase;
var normalizeModel = m.normalizeModel;
var normalizePermissionMode = m.normalizePermissionMode;
var normalizeQtestBase = m.normalizeQtestBase;
var onQtestBase = m.onQtestBase;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var parseModuleUrl = m.parseModuleUrl;
var pauseBefore = m.pauseBefore;
var readFeatureView = m.readFeatureView;
var readTextFile = m.readTextFile;
var removeAndPush = m.removeAndPush;
var removeFileDoc = m.removeFileDoc;
var requirementWebUrl = m.requirementWebUrl;
var run = m.run;
var sameJiraBase = m.sameJiraBase;
var sameQtestBase = m.sameQtestBase;
var saveFeature = m.saveFeature;
var saveFileDoc = m.saveFileDoc;
var saveQtestModule = m.saveQtestModule;
var scenarioAnchorUrl = m.scenarioAnchorUrl;
var scenarioNumbers = m.scenarioNumbers;
var serializeFeature = m.serializeFeature;
var sessionWorkDir = m.sessionWorkDir;
var siteTokens = m.siteTokens;
var slugify = m.slugify;
var testCaseIdFromUrl = m.testCaseIdFromUrl;
var testCaseWebUrl = m.testCaseWebUrl;
var titleFromFileName = m.titleFromFileName;
var which = m.which;
var withSpan = m.withSpan;
var writeTextFile = m.writeTextFile;

// plugins/tokenless-proxy/src/server/sessions.ts
import { mkdir as mkdir3, rm as rm2 } from "node:fs/promises";

// plugins/tokenless-proxy/src/server/runtime.ts
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir as mkdir2, rename as rename2, rm, writeFile as writeFile2 } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join as join2, resolve, sep } from "node:path";
import { gunzipSync } from "node:zlib";

// plugins/tokenless-proxy/src/server/store.ts
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

// plugins/tokenless-proxy/src/server/hosts.ts
var HOST_PATTERN = /^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/;
function normalizeHost(input) {
  let host = input.trim().toLowerCase();
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  host = host.replace(/[/?#].*$/, "");
  host = host.replace(/\.(?=(:\d+)?$)/, "");
  if (!host || host.length > 253 || !HOST_PATTERN.test(host))
    return null;
  const port = /:(\d+)$/.exec(host)?.[1];
  if (port !== undefined && (Number(port) < 1 || Number(port) > 65535))
    return null;
  return host;
}
function portOf(url) {
  return url.port || (url.protocol === "https:" ? "443" : "80");
}
function hostAllowed(url, hosts) {
  const name = url.hostname.toLowerCase().replace(/\.$/, "");
  return hosts.some((entry) => {
    const at = entry.lastIndexOf(":");
    const pattern = at === -1 ? entry : entry.slice(0, at);
    if (at !== -1 && entry.slice(at + 1) !== portOf(url))
      return false;
    if (pattern.startsWith("*."))
      return name.endsWith(pattern.slice(1)) && name.length > pattern.length - 1;
    return name === pattern;
  });
}
function parseTarget(requestUrl) {
  const raw = requestUrl.replace(/^\/+/, "").replace(/^(https?):\/(?!\/)/i, "$1://");
  if (!/^https?:\/\//i.test(raw))
    return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (!url.hostname || url.username || url.password)
    return null;
  return url;
}

// plugins/tokenless-proxy/src/server/store.ts
class DraftError extends Error {
}
var DEFAULT_BASE_PORT = 8888;
function basePort() {
  const n = Number(process.env.TOKENLESS_PROXY_BASE_PORT);
  return Number.isInteger(n) && n >= 1024 && n <= 65000 ? n : DEFAULT_BASE_PORT;
}
function proxyHome() {
  return join(process.env.SPECDRIVEN_HOME || join(homedir(), ".specdriven"), "tokenless-proxy");
}
function profileDir(id) {
  return join(proxyHome(), "profiles", id);
}
var sessionsFile = () => join(proxyHome(), "sessions.json");
function isRecord(value) {
  const r = value;
  return !!r && typeof r === "object" && typeof r.id === "string" && /^[a-z0-9-]+$/.test(r.id) && typeof r.name === "string" && Number.isInteger(r.port) && Array.isArray(r.hosts) && r.hosts.every((h) => typeof h === "string");
}
async function readSessions() {
  let text;
  try {
    text = await readFile(sessionsFile(), "utf8");
  } catch (e) {
    if (e.code === "ENOENT")
      return [];
    throw e;
  }
  const parsed = JSON.parse(text);
  return Array.isArray(parsed.sessions) ? parsed.sessions.filter(isRecord) : [];
}
async function writeSessions(sessions) {
  await mkdir(proxyHome(), { recursive: true });
  const tmp = `${sessionsFile()}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify({ sessions }, null, 2)}
`, { mode: 384 });
  await rename(tmp, sessionsFile());
}
function newSessionId() {
  return `s-${randomBytes(4).toString("hex")}`;
}
function nameOf(value, others) {
  if (typeof value !== "string" || !value.trim())
    throw new DraftError("A session needs a name.");
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length > 60)
    throw new DraftError("A session's name is 60 characters at most.");
  if (others.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
    throw new DraftError(`There is already a session named “${name}”.`);
  }
  return name;
}
function portOf2(value, others) {
  const port = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new DraftError("A port is a number from 1024 to 65535.");
  }
  const holder = others.find((s) => s.port === port);
  if (holder)
    throw new DraftError(`Port ${port} belongs to the session “${holder.name}”.`);
  return port;
}
function hostsOf(value) {
  if (!Array.isArray(value))
    throw new DraftError("The allowed hosts are a list.");
  const hosts = [];
  for (const entry of value) {
    if (typeof entry !== "string")
      throw new DraftError("An allowed host is text.");
    if (!entry.trim())
      continue;
    const host = normalizeHost(entry);
    if (!host)
      throw new DraftError(`“${entry.trim()}” is not a host. Write it like portal.example.com or *.example.com.`);
    if (!hosts.includes(host))
      hosts.push(host);
  }
  if (hosts.length > 50)
    throw new DraftError("A session allows 50 hosts at most.");
  return hosts;
}
function startUrlOf(value) {
  if (value === undefined || value === null || value === "")
    return;
  if (typeof value !== "string")
    throw new DraftError("The start page is a url.");
  const text = value.trim();
  if (!text)
    return;
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    throw new DraftError(`“${text}” is not a url.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DraftError("The start page is an http or https url.");
  }
  return url.href;
}
function draftSession(draft, existing, port) {
  const startUrl = startUrlOf(draft.startUrl);
  return {
    id: newSessionId(),
    name: nameOf(draft.name, existing),
    port: draft.port === undefined || draft.port === null ? port : portOf2(draft.port, existing),
    hosts: draft.hosts === undefined ? [] : hostsOf(draft.hosts),
    ...startUrl ? { startUrl } : {}
  };
}
function patchSession(session, draft, existing) {
  const others = existing.filter((s) => s.id !== session.id);
  const next = { ...session };
  if (draft.name !== undefined)
    next.name = nameOf(draft.name, others);
  if (draft.port !== undefined)
    next.port = portOf2(draft.port, others);
  if (draft.hosts !== undefined)
    next.hosts = hostsOf(draft.hosts);
  if (draft.startUrl !== undefined) {
    const startUrl = startUrlOf(draft.startUrl);
    if (startUrl)
      next.startUrl = startUrl;
    else
      delete next.startUrl;
  }
  return next;
}
function bindable(port, address) {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.once("error", (e) => resolve(e.code !== "EADDRINUSE" && e.code !== "EACCES"));
    probe.listen(port, address, () => probe.close(() => resolve(true)));
  });
}
async function portFree(port) {
  return await bindable(port, "127.0.0.1") && await bindable(port, "::1");
}
async function nextPort(existing, free = portFree) {
  const held = new Set(existing.map((s) => s.port));
  for (let port = basePort();port <= 65535; port++) {
    if (held.has(port))
      continue;
    if (await free(port))
      return port;
  }
  throw new Error("No free port was found.");
}

// plugins/tokenless-proxy/src/server/runtime.ts
var PLAYWRIGHT_VERSION = "1.62.1";
var PLAYWRIGHT_SHA512 = "wPYSwEBJY9GHraISXqyqtx0na0LpO3XEX7jNDhntbex7tzUS7kLnZsOlFruFJB4Hi/rhDMjXGqHewDZ68nYZVw==";
var DEFAULT_REGISTRY = "https://registry.npmjs.org";
var PINNED = { version: PLAYWRIGHT_VERSION, sha512: PLAYWRIGHT_SHA512 };
function runtimeDir(pkg = PINNED) {
  return join2(proxyHome(), "runtime", `playwright-core-${pkg.version}`);
}
function tarballUrl(pkg) {
  const registry = (process.env.TOKENLESS_PROXY_REGISTRY || DEFAULT_REGISTRY).replace(/\/+$/, "");
  return `${registry}/playwright-core/-/playwright-core-${pkg.version}.tgz`;
}
function field(block, start, length) {
  const slice = block.subarray(start, start + length);
  const end = slice.indexOf(0);
  return slice.subarray(0, end === -1 ? length : end).toString("utf8");
}
function paxPath(data) {
  for (let at = 0;at < data.length; ) {
    const space = data.indexOf(32, at);
    if (space === -1)
      break;
    const length = Number(data.subarray(at, space).toString("ascii"));
    if (!Number.isInteger(length) || length <= 0)
      break;
    const record = data.subarray(space + 1, at + length - 1).toString("utf8");
    if (record.startsWith("path="))
      return record.slice(5);
    at += length;
  }
  return null;
}
function tarFiles(archive) {
  const files = [];
  let longName = null;
  for (let at = 0;at + 512 <= archive.length; ) {
    const header = archive.subarray(at, at + 512);
    if (header.every((b) => b === 0))
      break;
    const size = parseInt(field(header, 124, 12).trim() || "0", 8);
    if (!Number.isInteger(size) || size < 0)
      throw new Error("the archive is damaged");
    const type = String.fromCharCode(header[156] || 48);
    const data = archive.subarray(at + 512, at + 512 + size);
    if (data.length !== size)
      throw new Error("the archive is cut short");
    at += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      longName = paxPath(data) ?? longName;
    } else if (type === "L") {
      longName = field(data, 0, data.length);
    } else {
      const prefix = field(header, 345, 155);
      const name = longName ?? (prefix ? `${prefix}/${field(header, 0, 100)}` : field(header, 0, 100));
      longName = null;
      if (type === "0")
        files.push({ path: name, data });
    }
  }
  return files;
}
async function unpack(tarball, dir) {
  const root = resolve(dir);
  for (const file of tarFiles(gunzipSync(tarball))) {
    const rel = file.path.split("/").slice(1).join("/");
    if (!rel)
      continue;
    const target = resolve(root, rel);
    if (!target.startsWith(root + sep))
      throw new Error(`the archive names a file outside its folder: ${file.path}`);
    await mkdir2(dirname(target), { recursive: true });
    await writeFile2(target, file.data);
  }
}
async function downloadRuntime(pkg = PINNED) {
  const dir = runtimeDir(pkg);
  const url = tarballUrl(pkg);
  let tarball;
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok)
      throw new Error(`the server answered ${res.status}`);
    tarball = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    throw new Error(`Could not download playwright-core ${pkg.version} from ${url}: ${e.message}. ` + "It is needed once; check the network, or set TOKENLESS_PROXY_PLAYWRIGHT to a playwright-core folder.");
  }
  const sha512 = createHash("sha512").update(tarball).digest("base64");
  if (sha512 !== pkg.sha512) {
    throw new Error(`The playwright-core ${pkg.version} download from ${url} is not the expected file (its checksum differs), so it was not used.`);
  }
  const staging = `${dir}.${process.pid}.tmp`;
  await rm(staging, { recursive: true, force: true });
  try {
    await unpack(tarball, staging);
    await rm(dir, { recursive: true, force: true });
    await rename2(staging, dir);
  } catch (e) {
    await rm(staging, { recursive: true, force: true });
    throw e;
  }
  return dir;
}
function load(dir) {
  const mod = createRequire(join2(dir, "package.json"))(dir);
  if (typeof mod?.chromium?.launchPersistentContext !== "function") {
    throw new Error(`${dir} is not a playwright-core folder.`);
  }
  return mod;
}
var downloading = null;
async function loadPlaywright(options = {}) {
  const named = process.env.TOKENLESS_PROXY_PLAYWRIGHT || options.path;
  if (named) {
    if (!existsSync(join2(named, "package.json")))
      throw new Error(`There is no playwright-core folder at ${named}.`);
    return load(named);
  }
  const pkg = options.pkg ?? PINNED;
  const dir = runtimeDir(pkg);
  if (!existsSync(join2(dir, "package.json"))) {
    options.onDownload?.();
    downloading ??= downloadRuntime(pkg).finally(() => {
      downloading = null;
    });
    await downloading;
  }
  return load(dir);
}

// plugins/tokenless-proxy/src/server/browser.ts
var CHANNELS = [
  { channel: "chrome", label: "Chrome" },
  { channel: "msedge", label: "Edge" }
];
var REQUEST_TIMEOUT_MS = 120000;
function firstLine(e) {
  const text = e instanceof Error ? e.message : String(e);
  return (text.split(`
`).find((line) => line.trim()) ?? text).trim();
}
function notInstalled(e) {
  return /is not found|is not supported on|executable doesn't exist|ENOENT/i.test(e instanceof Error ? e.message : String(e));
}
function wrap(context, label) {
  let closed = false;
  const listeners = [];
  context.on("close", () => {
    closed = true;
    for (const listener of listeners.splice(0))
      listener();
  });
  const watch = (page) => page.on("close", () => {
    if (!closed && context.pages().length === 0)
      context.close().catch(() => {});
  });
  for (const page of context.pages())
    watch(page);
  context.on("page", watch);
  return {
    label,
    async fetch(request) {
      const response = await context.request.fetch(request.url, {
        method: request.method,
        headers: request.headers,
        data: request.body,
        maxRedirects: 0,
        failOnStatusCode: false,
        timeout: REQUEST_TIMEOUT_MS
      });
      try {
        return {
          status: response.status(),
          statusText: response.statusText(),
          headers: response.headersArray(),
          body: await response.body()
        };
      } finally {
        await response.dispose().catch(() => {});
      }
    },
    async close() {
      if (!closed)
        await context.close();
    },
    onClose(listener) {
      if (closed)
        listener();
      else
        listeners.push(listener);
    }
  };
}
var launchInstalled = async ({ profileDir, startUrl, playwrightPath, onSettingUp }) => {
  const runtime = { path: playwrightPath, onDownload: onSettingUp };
  const playwright = await loadPlaywright(runtime);
  const headless = process.env.TOKENLESS_PROXY_HEADLESS === "1";
  let context = null;
  let label = "";
  for (const candidate of CHANNELS) {
    try {
      context = await playwright.chromium.launchPersistentContext(profileDir, {
        channel: candidate.channel,
        headless,
        args: ["--restore-last-session"],
        viewport: null,
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false
      });
      label = candidate.label;
      break;
    } catch (e) {
      if (!notInstalled(e))
        throw new Error(firstLine(e));
    }
  }
  if (!context) {
    throw new Error("Neither Google Chrome nor Microsoft Edge is installed on this computer. Install one, then open the session again.");
  }
  const pages = context.pages();
  const blank = pages.find((page) => page.url() === "about:blank");
  if (pages.length > 1)
    await blank?.close().catch(() => {});
  else if (startUrl)
    (blank ?? pages[0] ?? await context.newPage()).goto(startUrl).catch(() => {});
  return wrap(context, label);
};
var launcher = launchInstalled;
function launchBrowser(options) {
  return launcher(options);
}

// plugins/tokenless-proxy/src/server/proxy.ts
import { createServer as createServer2 } from "node:http";
var MAX_BODY_BYTES = 100 * 1024 * 1024;
var HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade"
]);
var NOT_FORWARDED = new Set(["host", "content-length", "accept-encoding", "user-agent", "expect"]);
var NOT_RETURNED = new Set(["set-cookie", "set-cookie2", "content-encoding", "content-length"]);
var PROXY_ERROR_HEADER = "x-tokenless-proxy-error";
function refusal(status, error) {
  const body = Buffer.from(`${JSON.stringify({ error })}
`);
  return {
    status,
    headers: [
      ["content-type", "application/json; charset=utf-8"],
      ["content-length", String(body.length)],
      [PROXY_ERROR_HEADER, "1"]
    ],
    body
  };
}
function header(call, name) {
  return call.headers.find(([n]) => n.toLowerCase() === name)?.[1];
}
function connectionNames(values) {
  const names = new Set;
  for (const value of values)
    for (const n of value.split(","))
      if (n.trim())
        names.add(n.trim().toLowerCase());
  return names;
}
var BROWSER_MARKS = new Set(["origin", "sec-fetch-site", "sec-fetch-dest", "sec-fetch-user"]);
function webPageRefusal(call, port) {
  const host = (header(call, "host") ?? "").toLowerCase();
  if (![`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`].includes(host)) {
    return `This port answers only to localhost:${port}.`;
  }
  if (call.headers.some(([n]) => BROWSER_MARKS.has(n.toLowerCase()))) {
    return "Requests from a web page are refused. Call this port from a script or a command line.";
  }
  return null;
}
function forwardedHeaders(call) {
  const perMessage = connectionNames(call.headers.filter(([n]) => n.toLowerCase() === "connection").map(([, v]) => v));
  const out = new Map;
  for (const [name, value] of call.headers) {
    const key = name.toLowerCase();
    if (HOP_BY_HOP.has(key) || NOT_FORWARDED.has(key) || perMessage.has(key))
      continue;
    const held = out.get(key);
    out.set(key, held === undefined ? value : `${held}${key === "cookie" ? "; " : ", "}${value}`);
  }
  return Object.fromEntries(out);
}
function returnedAnswer(response, target, session, via, head = false) {
  const perMessage = connectionNames(response.headers.filter((h) => h.name.toLowerCase() === "connection").map((h) => h.value));
  const headers = [];
  for (const { name, value } of response.headers) {
    const key = name.toLowerCase();
    if (head && key === "content-length") {
      headers.push([name, value]);
      continue;
    }
    if (HOP_BY_HOP.has(key) || NOT_RETURNED.has(key) || perMessage.has(key))
      continue;
    if (key === "location") {
      headers.push([name, throughPort(value, target, session, via)]);
      continue;
    }
    headers.push([name, value]);
  }
  if (!head && (response.body.length > 0 || ![204, 304].includes(response.status))) {
    headers.push(["content-length", String(response.body.length)]);
  }
  return { status: response.status, headers, body: response.body };
}
function throughPort(location, target, session, via) {
  let next;
  try {
    next = new URL(location, target);
  } catch {
    return location;
  }
  if (next.protocol !== "http:" && next.protocol !== "https:")
    return location;
  if (!hostAllowed(next, session.hosts))
    return location;
  return `http://${via}/${next.href}`;
}
async function answerCall(call, session, browser) {
  const refused = webPageRefusal(call, session.port);
  if (refused)
    return refusal(403, refused);
  const target = parseTarget(call.url);
  if (!target) {
    return refusal(400, `Put the whole url after the port, for example: curl http://localhost:${session.port}/https://${session.hosts.find((h) => !h.startsWith("*.")) ?? "portal.example.com"}/path`);
  }
  if (!hostAllowed(target, session.hosts)) {
    return refusal(403, session.hosts.length === 0 ? `The session “${session.name}” allows no hosts yet. Add ${target.host} to its allowed hosts.` : `${target.host} is not one of the hosts the session “${session.name}” allows.`);
  }
  if (!browser)
    return refusal(503, `The browser of the session “${session.name}” is not open yet.`);
  let response;
  try {
    response = await browser.fetch({
      url: target.href,
      method: call.method,
      headers: forwardedHeaders(call),
      ...call.body.length > 0 ? { body: call.body } : {}
    });
  } catch (e) {
    const message = (e.message ?? String(e)).split(`
`)[0].trim();
    return /closed/i.test(message) ? refusal(503, `The browser of the session “${session.name}” was closed.`) : refusal(502, `The call to ${target.host} failed: ${message}`);
  }
  return returnedAnswer(response, target, session, header(call, "host"), call.method === "HEAD");
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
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
function pairs(raw) {
  const out = [];
  for (let i = 0;i + 1 < raw.length; i += 2)
    out.push([raw[i], raw[i + 1]]);
  return out;
}
function send(res, answer, head) {
  const byName = new Map;
  for (const [name, value] of answer.headers)
    byName.set(name, [...byName.get(name) ?? [], value]);
  for (const [name, values] of byName) {
    try {
      res.setHeader(name, values.length === 1 ? values[0] : values);
    } catch {}
  }
  res.statusCode = answer.status;
  res.end(head ? undefined : answer.body);
}

class PortInUseError extends Error {
}
function listen(server, port, address) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, address, () => {
      server.off("error", reject);
      resolve();
    });
  });
}
function shut(server) {
  return new Promise((resolve) => {
    if (!server.listening)
      return resolve();
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}
async function startProxy(session, browser) {
  const handler = (req, res) => {
    (async () => {
      const current = session();
      const body = await readBody(req);
      if (body === null) {
        res.writeHead(413, { connection: "close", [PROXY_ERROR_HEADER]: "1" });
        res.end();
        return;
      }
      const answer = await answerCall({ method: req.method ?? "GET", url: req.url ?? "/", headers: pairs(req.rawHeaders), body }, current, browser());
      send(res, answer, req.method === "HEAD");
    })().catch(() => {
      if (!res.headersSent)
        res.statusCode = 500;
      res.end();
    });
  };
  const { port, name } = session();
  const servers = [];
  for (const address of ["127.0.0.1", "::1"]) {
    const server = createServer2(handler);
    try {
      await listen(server, port, address);
      servers.push(server);
    } catch (e) {
      const code = e.code;
      if (address === "::1" && code !== "EADDRINUSE" && code !== "EACCES")
        continue;
      await Promise.all(servers.map(shut));
      throw code === "EADDRINUSE" ? new PortInUseError(`Port ${port} is in use by another program. Close it, or give the session “${name}” another port.`) : new Error(`Port ${port} could not be opened: ${e.message}`);
    }
  }
  return {
    async close() {
      await Promise.all(servers.map(shut));
    }
  };
}

// plugins/tokenless-proxy/src/server/sessions.ts
class NotFoundError extends Error {
}

class ConflictError extends Error {
}
function createManager(options = {}) {
  const live = new Map;
  let records = null;
  let queue = Promise.resolve();
  const serial = (work) => {
    const next = queue.then(work, work);
    queue = next.catch(() => {});
    return next;
  };
  const load = async () => records ??= await readSessions();
  const save = async (next) => {
    await writeSessions(next);
    records = next;
  };
  const view = (record) => {
    const state = live.get(record.id);
    return {
      ...record,
      state: state?.state ?? "closed",
      ...state?.error ? { error: state.error } : {},
      ...state?.state === "open" && state.browser ? { browser: state.browser.label } : {}
    };
  };
  const find = async (id) => {
    const record = (await load()).find((s) => s.id === id);
    if (!record)
      throw new NotFoundError("There is no such session.");
    return record;
  };
  const release = async (id, error) => {
    const state = live.get(id);
    if (!state)
      return;
    live.set(id, error ? { state: "error", error } : { state: "closed" });
    await state.proxy?.close().catch(() => {});
    await state.browser?.close().catch(() => {});
  };
  const start = async (record) => {
    const state = { state: "opening" };
    live.set(record.id, state);
    try {
      state.proxy = await startProxy(() => records?.find((s) => s.id === record.id) ?? record, () => state.state === "open" ? state.browser ?? null : null);
      if (live.get(record.id) !== state) {
        await state.proxy.close().catch(() => {});
        return;
      }
      await mkdir3(profileDir(record.id), { recursive: true });
      const browser = await launchBrowser({
        profileDir: profileDir(record.id),
        startUrl: record.startUrl,
        playwrightPath: await options.playwrightPath?.() ?? null,
        onSettingUp: () => {
          if (live.get(record.id) === state)
            state.state = "setting-up";
        }
      });
      if (live.get(record.id) !== state) {
        await browser.close().catch(() => {});
        return;
      }
      state.browser = browser;
      state.state = "open";
      browser.onClose(() => {
        if (live.get(record.id) === state)
          release(record.id);
      });
    } catch (e) {
      if (live.get(record.id) === state)
        await release(record.id, e.message || String(e));
      throw e;
    }
  };
  return {
    async list() {
      return (await load()).map(view);
    },
    create(draft) {
      return serial(async () => {
        const existing = await load();
        const record = draftSession(draft, existing, await nextPort(existing));
        await save([...existing, record]);
        return view(record);
      });
    },
    update(id, draft) {
      return serial(async () => {
        const existing = await load();
        const record = await find(id);
        const next = patchSession(record, draft, existing);
        const state = live.get(id)?.state ?? "closed";
        if (next.port !== record.port && state !== "closed" && state !== "error") {
          throw new ConflictError("Close the browser before changing the session's port.");
        }
        await save(existing.map((s) => s.id === id ? next : s));
        return view(next);
      });
    },
    async open(id) {
      const record = await find(id);
      const state = live.get(id);
      if (state?.state === "open")
        return view(record);
      if (state?.opening) {
        await state.opening;
        return view(await find(id));
      }
      const opening = start(record);
      live.get(id).opening = opening;
      try {
        await opening;
      } finally {
        const now = live.get(id);
        if (now)
          delete now.opening;
      }
      return view(await find(id));
    },
    async close(id) {
      const record = await find(id);
      await release(id);
      return view(record);
    },
    remove(id) {
      return serial(async () => {
        const existing = await load();
        await find(id);
        await release(id);
        live.delete(id);
        await save(existing.filter((s) => s.id !== id));
        await rm2(profileDir(id), { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      });
    },
    async closeAll() {
      await Promise.all([...live.keys()].map((id) => release(id)));
    }
  };
}

// plugins/tokenless-proxy/src/host.ts
var ROUTE = "/api/tokenless-proxy/sessions";
var shared = null;
function acquire(config) {
  shared ??= {
    manager: createManager({
      playwrightPath: async () => {
        const path = (await config?.settings.read().catch(() => ({})))?.playwrightPath;
        return typeof path === "string" && path.trim() ? path.trim() : null;
      }
    }),
    mounts: 0
  };
  const mine = shared;
  mine.mounts += 1;
  return {
    manager: mine.manager,
    release: async () => {
      mine.mounts -= 1;
      if (mine.mounts > 0)
        return;
      if (shared === mine)
        shared = null;
      await mine.manager.closeAll();
    }
  };
}
function unavailable() {
  if (isHostedMode())
    return HOSTED_REFUSAL;
  if (isDemoMode())
    return "This is not available in the demo";
  return null;
}
var guarded = (work) => async (req, params) => {
  const refused = unavailable();
  if (refused)
    return json({ error: refused }, 403);
  try {
    return await work(req, params);
  } catch (e) {
    const message = e.message || String(e);
    if (e instanceof DraftError)
      return json({ error: message }, 400);
    if (e instanceof NotFoundError)
      return json({ error: message }, 404);
    if (e instanceof ConflictError)
      return json({ error: message }, 409);
    return json({ error: message }, 502);
  }
};
async function draftOf(req) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new DraftError("The request needs a JSON object.");
  return body;
}
var plugin = {
  name: "tokenless-proxy",
  inject: ["routes"],
  apply(ctx, config) {
    const routes = ctx.need("routes");
    const { manager, release } = acquire(config);
    ctx.effect(() => release);
    const add = (method, pattern, work) => ctx.effect(() => routes.add(method, pattern, guarded(work)));
    add("GET", ROUTE, async () => json({ sessions: await manager.list() }));
    add("POST", ROUTE, async (req) => json({ session: await manager.create(await draftOf(req)) }, 201));
    add("PUT", `${ROUTE}/:id`, async (req, params) => json({ session: await manager.update(params.id ?? "", await draftOf(req)) }));
    add("POST", `${ROUTE}/:id/open`, async (_req, params) => json({ session: await manager.open(params.id ?? "") }));
    add("POST", `${ROUTE}/:id/close`, async (_req, params) => json({ session: await manager.close(params.id ?? "") }));
    add("DELETE", `${ROUTE}/:id`, async (_req, params) => {
      await manager.remove(params.id ?? "");
      return json({ ok: true });
    });
  }
};
var host_default2 = plugin;
export {
  ROUTE,
  host_default2 as default
};

//# debugId=3E62D3AF8C1275D064756E2164756E21
//# sourceMappingURL=host.js.map
