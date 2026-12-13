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

// plugins/jira/src/server/issueText.ts
function issueText(issue) {
  const parts = [];
  const facts = [
    issue.type && `Type: ${issue.type}`,
    issue.status && `Status: ${issue.status}`,
    issue.labels.length > 0 && `Labels: ${issue.labels.join(", ")}`
  ].filter(Boolean);
  parts.push(`Summary: ${issue.summary}`);
  if (facts.length)
    parts.push(facts.join(" · "));
  const md = (html) => htmlToMarkdown(html).trim();
  if (issue.descriptionHtml.trim())
    parts.push(`Description:
${md(issue.descriptionHtml)}`);
  for (const f of issue.fields)
    parts.push(`${f.name}:
${md(f.html)}`);
  if (issue.subtasks.length) {
    parts.push(`Sub-tasks:
${issue.subtasks.map((s) => `- ${s.key} ${s.summary}`.trimEnd()).join(`
`)}`);
  }
  if (issue.comments.length) {
    parts.push(`Comments:
${issue.comments.map((c) => `${c.author ? `${c.author}: ` : ""}${md(c.html)}`).join(`

`)}`);
  }
  return parts.join(`

`);
}

// plugins/jira/src/server/pace.ts
var DEFAULT_JIRA_PAUSE_SECONDS = 1.5;
var PAUSE_KEY = "pauseSeconds";
var LONGEST_WAIT_SECONDS = 60;
var LONGEST_NAMED_WAIT_SECONDS = 24 * 60 * 60;
function jiraPauseSeconds(stored) {
  return isPauseSeconds(stored) ? stored : DEFAULT_JIRA_PAUSE_SECONDS;
}
var wallClock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
};
var clock = wallClock;
var defaultPause = async () => DEFAULT_JIRA_PAUSE_SECONDS;
var pause = defaultPause;
function setJiraPause(read) {
  pause = read ?? defaultPause;
}
var jiraClock = () => clock;
var lastCallEnded = new Map;
var turns = new Map;
async function paced(base, send) {
  const site = base.toLowerCase();
  const before = turns.get(site) ?? Promise.resolve();
  let done;
  const sent = new Promise((resolve) => done = resolve);
  const mine = before.then(() => sent);
  turns.set(site, mine);
  await before;
  try {
    const pauseMs = await pause().catch(() => DEFAULT_JIRA_PAUSE_SECONDS) * 1000;
    const wait = pauseBefore(lastCallEnded.get(site), clock.now(), pauseMs);
    if (wait > 0)
      await clock.sleep(wait);
    return await send();
  } finally {
    lastCallEnded.set(site, clock.now());
    if (turns.get(site) === mine)
      turns.delete(site);
    done();
  }
}
function retryAfterSeconds(header, now) {
  const value = header?.trim();
  if (!value)
    return null;
  if (/^\d+(\.\d+)?$/.test(value))
    return Math.ceil(Number(value));
  const at = /^[A-Za-z]{3,}/.test(value) ? Date.parse(value) : Number.NaN;
  return Number.isNaN(at) ? null : Math.max(0, Math.ceil((at - now) / 1000));
}
function isNoWait(seconds) {
  return seconds !== null && seconds > LONGEST_NAMED_WAIT_SECONDS;
}
function waitInWords(seconds) {
  if (seconds === null)
    return "a minute";
  if (seconds <= 1)
    return "a second";
  if (seconds <= 90)
    return `${seconds} seconds`;
  return `${Math.ceil(seconds / 60)} minutes`;
}

// plugins/jira/src/server/jira.ts
var log = getLogger("jira");

class JiraError extends Error {
  status;
  details;
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
function rateLimitAttributes(headers) {
  const out = {};
  headers.forEach((value, name) => {
    const header = name.toLowerCase();
    if (header === "retry-after" || header.startsWith("x-ratelimit-"))
      out[`http.response.header.${header}`] = value;
  });
  return out;
}
function logFailure(error, more = {}) {
  const d = error.details;
  const attributes = d ? { ...failureAttributes(d), ...more } : undefined;
  const serious = d?.status === undefined || d.status >= 500;
  log[serious ? "error" : "warn"](error.message, attributes);
  return error;
}
async function jiraRequest(base, path, token) {
  const headers = {
    Accept: "application/json",
    "User-Agent": "SpecDriven",
    Authorization: `Bearer ${token}`
  };
  const url = `${base}${path}`;
  let res;
  try {
    const ask = () => fetch(url, { method: "GET", headers, redirect: "manual" });
    res = await paced(base, async () => {
      const first = await ask();
      if (first.status !== 429)
        return first;
      const wait = retryAfterSeconds(first.headers.get("retry-after"), jiraClock().now());
      if (wait === null || wait > LONGEST_WAIT_SECONDS)
        return first;
      log.warn("Jira is asked too often; waiting before asking once more", { "url.full": url, "jira.wait_seconds": wait });
      await first.body?.cancel().catch(() => {});
      await jiraClock().sleep(wait * 1000);
      return ask();
    });
  } catch (e) {
    const cause = e.message;
    throw logFailure(new JiraError(`Could not reach Jira at ${base}: ${cause}`, 502, {
      method: "GET",
      url,
      cause,
      time: new Date().toISOString()
    }));
  }
  if (res.status >= 300 && res.status < 400) {
    throw logFailure(new JiraError("Jira redirected the request — check the site url, and that the token is a personal access token", 401, { ...await answered(url, res), location: res.headers.get("location") ?? undefined }));
  }
  if (!res.ok)
    throw logFailure(describeFailure(res, await answered(url, res)), rateLimitAttributes(res.headers));
  return res;
}
async function answered(url, res) {
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");
  return {
    method: "GET",
    url,
    status: res.status,
    ...res.statusText ? { statusText: res.statusText } : {},
    ...contentType ? { contentType } : {},
    ...text ? { body: bodyExcerpt(text, contentType) } : {},
    time: new Date().toISOString()
  };
}
function describeFailure(res, details) {
  const err = (message, status) => new JiraError(message, status, details);
  let detail;
  try {
    const parsed = JSON.parse(details.body ?? "");
    detail = parsed?.errorMessages?.filter(Boolean).join("; ") || parsed?.message;
  } catch {}
  if (res.status === 401)
    return err("Jira rejected the token; save a new one in Settings → Jira.", 401);
  if (res.status === 403) {
    return err(`Jira refused the request — the token cannot see this issue${detail ? `: ${detail}` : ""}`, 403);
  }
  if (res.status === 404)
    return err("Jira reports no such issue, or the token cannot see it.", 404);
  if (res.status === 429) {
    const wait = retryAfterSeconds(res.headers.get("retry-after"), jiraClock().now());
    if (isNoWait(wait)) {
      return err("Jira's rate limit is turning this account away and names no time to try again — ask a Jira administrator.", 429);
    }
    return err(`Jira is busy — try again in ${waitInWords(wait)}.`, 429);
  }
  return err(`Jira answered HTTP ${res.status}${detail ? `: ${detail}` : ""}`, 502);
}
async function jira(base, path, token) {
  const res = await jiraRequest(base, path, token);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const contentType = res.headers.get("content-type") ?? "";
    throw logFailure(new JiraError("Jira answered with something that is not JSON — check the site url", 502, {
      method: "GET",
      url: `${base}${path}`,
      status: res.status,
      ...contentType ? { contentType } : {},
      ...text ? { body: bodyExcerpt(text, contentType) } : {},
      time: new Date().toISOString()
    }));
  }
}
async function validateJiraToken(base, token) {
  const refused = new JiraError("Jira did not accept this token — check it and its expiry", 401);
  let user;
  try {
    user = await jira(base, "/rest/api/2/myself", token);
  } catch (e) {
    throw e instanceof JiraError && e.status === 401 ? refused : e;
  }
  if (!user.name && !user.key)
    throw refused;
  return { user: user.displayName || user.name || user.key };
}
var SKIPPED_FIELDS = new Set([
  "summary",
  "description",
  "comment",
  "issuetype",
  "status",
  "labels",
  "subtasks",
  "issuelinks",
  "attachment",
  "worklog",
  "timetracking",
  "votes",
  "watches",
  "progress",
  "aggregateprogress",
  "created",
  "updated",
  "resolutiondate",
  "lastViewed",
  "duedate"
]);
function hasWords(html) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").trim();
  return text.length > 0 && /[a-z]{3,}/i.test(text);
}
async function getJiraIssue(base, token, key) {
  const raw = await jira(base, `/rest/api/2/issue/${encodeURIComponent(key)}?expand=renderedFields,names`, token);
  const fields = raw.fields ?? {};
  const rendered = raw.renderedFields ?? {};
  const names = raw.names ?? {};
  const extra = [];
  for (const [id, value] of Object.entries(rendered)) {
    if (SKIPPED_FIELDS.has(id) || typeof value !== "string" || !hasWords(value))
      continue;
    extra.push({ name: names[id] ?? id, html: value });
  }
  const comments = rendered.comment?.comments ?? fields.comment?.comments ?? [];
  return {
    key: raw.key ?? key,
    url: jiraIssueUrl(base, raw.key ?? key),
    summary: fields.summary ?? "",
    type: fields.issuetype?.name ?? "",
    status: fields.status?.name ?? "",
    labels: fields.labels ?? [],
    descriptionHtml: rendered.description ?? "",
    fields: extra,
    comments: comments.filter((c) => typeof c.body === "string" && c.body.trim()).map((c) => ({ author: c.author?.displayName || c.author?.name || "", html: c.body })),
    subtasks: (fields.subtasks ?? []).map((s) => ({ key: s.key, summary: s.fields?.summary ?? "" }))
  };
}

// plugins/jira/src/server/tokens.ts
var JIRA_TOKENS = { name: "jira", file: "jira-tokens.json", same: sameJiraBase };
var jira2 = siteTokens(JIRA_TOKENS);
var createJiraFileBackend = jira2.fileBackend;
var setJiraTokenBackend = jira2.setBackend;
var listJiraTokens = jira2.list;
var jiraToken = jira2.token;
var saveJiraToken = jira2.save;
var clearJiraToken = jira2.clear;

// plugins/jira/src/host.ts
var unlessHosted = (handler) => (req, params) => isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);
var getTokens = async () => json({ tokens: await listJiraTokens() });
var postToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.token !== "string" || !body.token.trim() || body.token.length > 1024) {
    return json({ error: "Paste a Jira personal access token" }, 400);
  }
  const base = typeof body.base === "string" ? normalizeJiraBase(body.base) : null;
  if (!base) {
    return json({ error: "Enter the Jira site's url, like https://jira.acme.com or https://acme.com/jira" }, 400);
  }
  try {
    const { user } = await validateJiraToken(base, body.token.trim());
    await saveJiraToken({ base, token: body.token.trim(), user });
    return json({ base, user });
  } catch (e) {
    const details = e instanceof JiraError ? e.details : undefined;
    return json({ error: e.message, ...details ? { details } : {} }, 400);
  }
};
var deleteToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.base !== "string" || !body.base.trim())
    return json({ error: "base is required" }, 400);
  await clearJiraToken(body.base);
  return json({ tokens: await listJiraTokens() });
};
var readPause = async (settings) => jiraPauseSeconds((await settings.read())[PAUSE_KEY]);
var getPause = (settings) => async () => json({ pauseSeconds: await readPause(settings) });
var putPause = (settings) => async (req) => {
  const body = await req.json().catch(() => ({}));
  if (!isPauseSeconds(body.pauseSeconds)) {
    return json({ error: `The pause is a number of seconds from 0 to ${MAX_PAUSE_SECONDS}` }, 400);
  }
  await settings.write({ [PAUSE_KEY]: Math.round(body.pauseSeconds * 1000) / 1000 });
  return json({ pauseSeconds: await readPause(settings) });
};
var jiraReader = {
  sites: async () => (await listJiraTokens()).map(({ base }) => ({ base })),
  async read({ base, key }) {
    const record = await jiraToken(base);
    if (!record)
      throw new JiraError(`No Jira token for ${base} — add one in Settings → Jira.`, 401);
    const issue = await getJiraIssue(base, record.token, key);
    return { url: issue.url, title: issue.key, text: issueText(issue) };
  }
};
var plugin = {
  name: "jira",
  inject: ["routes", "importReaders"],
  apply(ctx, config) {
    const routes = ctx.need("routes");
    for (const [method, pattern, handler] of [
      ["GET", "/api/jira/tokens", getTokens],
      ["POST", "/api/jira/tokens", postToken],
      ["DELETE", "/api/jira/tokens", deleteToken],
      ["GET", "/api/jira/pause", getPause(config.settings)],
      ["PUT", "/api/jira/pause", putPause(config.settings)]
    ]) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
    ctx.effect(() => {
      setJiraPause(() => readPause(config.settings));
      return () => setJiraPause(null);
    });
    if (!isHostedMode() && !isDemoMode()) {
      ctx.effect(() => ctx.need("importReaders").add("jira", jiraReader));
    }
  }
};
var host_default2 = plugin;
export {
  host_default2 as default
};

//# debugId=162601ADEBBC631664756E2164756E21
//# sourceMappingURL=host.js.map
