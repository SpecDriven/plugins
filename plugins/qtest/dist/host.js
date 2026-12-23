// specdriven-shim:app/@specdriven/host
var m = globalThis.__specdriven?.modules?.["@specdriven/host"];
if (!m)
  throw new Error("SpecDriven did not publish @specdriven/host for plugins");
var host_default = m.default ?? m;
var A = m.A;
var AgentError = m.AgentError;
var AiError = m.AiError;
var AiModelError = m.AiModelError;
var BODY_EXCERPT_CHARS = m.BODY_EXCERPT_CHARS;
var CASE_PRIORITIES = m.CASE_PRIORITIES;
var CONFLUENCE_PROGRAM = m.CONFLUENCE_PROGRAM;
var EFFORT_LEVELS = m.EFFORT_LEVELS;
var HOSTED_REFUSAL = m.HOSTED_REFUSAL;
var MAX_ESTIMATE_MINUTES = m.MAX_ESTIMATE_MINUTES;
var MAX_FEATURE_TICKETS = m.MAX_FEATURE_TICKETS;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
var QTEST_PROGRAM = m.QTEST_PROGRAM;
var RESULT_STATUSES = m.RESULT_STATUSES;
var agentConnection = m.agentConnection;
var agentOfConnection = m.agentOfConnection;
var agentPick = m.agentPick;
var agents = m.agents;
var ahaRecordUrl = m.ahaRecordUrl;
var ai = m.ai;
var bodyExcerpt = m.bodyExcerpt;
var cleanLine = m.cleanLine;
var cleanSpecName = m.cleanSpecName;
var cleanText = m.cleanText;
var commitAndPush = m.commitAndPush;
var createFeature = m.createFeature;
var createFileDoc = m.createFileDoc;
var createTestingDoc = m.createTestingDoc;
var currentImageName = m.currentImageName;
var dedupeTicketLinks = m.dedupeTicketLinks;
var endpointConnection = m.endpointConnection;
var escapeXml = m.escapeXml;
var failureAttributes = m.failureAttributes;
var featurePluginRecord = m.featurePluginRecord;
var fileDocDirRel = m.fileDocDirRel;
var fileExists = m.fileExists;
var formatExternalLink = m.formatExternalLink;
var getCurrentUser = m.getCurrentUser;
var getLogger = m.getLogger;
var hasFileDoc = m.hasFileDoc;
var htmlToMarkdown = m.htmlToMarkdown;
var imageMime = m.imageMime;
var isDemoMode = m.isDemoMode;
var isEndpointConnection = m.isEndpointConnection;
var isHostedMode = m.isHostedMode;
var isJiraIssueKey = m.isJiraIssueKey;
var isPauseSeconds = m.isPauseSeconds;
var isPublishScope = m.isPublishScope;
var jiraIssueUrl = m.jiraIssueUrl;
var json = m.json;
var jsonlReader = m.jsonlReader;
var linkOfProgram = m.linkOfProgram;
var listFeatures = m.listFeatures;
var listFileDocs = m.listFileDocs;
var loadFileDoc = m.loadFileDoc;
var loadTestingDoc = m.loadTestingDoc;
var markdownSyntax = m.markdownSyntax;
var moduleIdFromUrl = m.moduleIdFromUrl;
var moduleWebUrl = m.moduleWebUrl;
var newFileDoc = m.newFileDoc;
var newTestingDoc = m.newTestingDoc;
var normalizeAhaBase = m.normalizeAhaBase;
var normalizeConfluenceBase = m.normalizeConfluenceBase;
var normalizeEffort = m.normalizeEffort;
var normalizeJiraBase = m.normalizeJiraBase;
var normalizeModel = m.normalizeModel;
var normalizePermissionMode = m.normalizePermissionMode;
var normalizeQtestBase = m.normalizeQtestBase;
var onConfluenceBase = m.onConfluenceBase;
var onQtestBase = m.onQtestBase;
var pageFolderHost = m.pageFolderHost;
var pageFolderNamed = m.pageFolderNamed;
var parseAhaRecordUrl = m.parseAhaRecordUrl;
var parseAhaRef = m.parseAhaRef;
var parseConfluencePageUrl = m.parseConfluencePageUrl;
var parseFolderPage = m.parseFolderPage;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var parseModuleUrl = m.parseModuleUrl;
var parseTestRef = m.parseTestRef;
var pauseBefore = m.pauseBefore;
var pluginGate = m.pluginGate;
var readFeatureView = m.readFeatureView;
var readFolderPage = m.readFolderPage;
var readImage = m.readImage;
var readTextFile = m.readTextFile;
var removeAndPush = m.removeAndPush;
var removeFileDoc = m.removeFileDoc;
var renderTestInEditor = m.renderTestInEditor;
var requestBody = m.requestBody;
var requirementWebUrl = m.requirementWebUrl;
var run = m.run;
var sameAhaBase = m.sameAhaBase;
var sameConfluenceBase = m.sameConfluenceBase;
var sameJiraBase = m.sameJiraBase;
var sameQtestBase = m.sameQtestBase;
var saveConfluencePage = m.saveConfluencePage;
var saveFeature = m.saveFeature;
var saveFeaturePluginRecord = m.saveFeaturePluginRecord;
var saveFileDoc = m.saveFileDoc;
var saveQtestModule = m.saveQtestModule;
var saveResourceLinks = m.saveResourceLinks;
var saveTestingDoc = m.saveTestingDoc;
var scenarioAnchorUrl = m.scenarioAnchorUrl;
var scenarioNumbers = m.scenarioNumbers;
var scenarioPolarityOn = m.scenarioPolarityOn;
var serializeFeature = m.serializeFeature;
var sessionWorkDir = m.sessionWorkDir;
var siteTokens = m.siteTokens;
var slugify = m.slugify;
var storedImageName = m.storedImageName;
var switchOnAhaLinks = m.switchOnAhaLinks;
var testCaseIdFromUrl = m.testCaseIdFromUrl;
var testCaseWebUrl = m.testCaseWebUrl;
var titleFromFileName = m.titleFromFileName;
var unzipEntries = m.unzipEntries;
var webLinkEnd = m.webLinkEnd;
var which = m.which;
var withLinkOfProgram = m.withLinkOfProgram;
var withSpan = m.withSpan;
var writeTextFile = m.writeTextFile;
var zipEntries = m.zipEntries;

// plugins/qtest/src/qtestUrl.ts
var TEST_CASE_OBJECT = "1";
var MODULE_OBJECT = "0";
function httpUrl(raw) {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
function portal(url) {
  const m = url.pathname.match(/^(.*?)\/p\/(\d+)\/portal\/project\/?$/);
  if (!m)
    return null;
  return { base: `${url.origin}${m[1]}`.replace(/\/+$/, ""), projectId: m[2] };
}
function fragment(url) {
  return new URLSearchParams(url.hash.replace(/^#/, ""));
}
function testDesignId(f, object) {
  const tab = f.get("tab");
  if (tab !== null && tab !== "testdesign")
    return null;
  const id = f.get("id");
  return f.get("object") === object && id && /^\d+$/.test(id) ? id : null;
}
function parseModuleUrl2(raw) {
  const url = httpUrl(raw);
  if (!url)
    return null;
  const p = portal(url);
  if (!p)
    return null;
  const id = testDesignId(fragment(url), MODULE_OBJECT);
  return id ? { ...p, moduleId: id } : null;
}
function testCaseIdFromUrl2(raw) {
  const url = httpUrl(raw);
  if (!url || !portal(url))
    return null;
  return testDesignId(fragment(url), TEST_CASE_OBJECT);
}
function moduleIdFromUrl2(raw) {
  return parseModuleUrl2(raw)?.moduleId ?? null;
}
function moduleWebUrl2(base, projectId, moduleId) {
  return `${base}/p/${projectId}/portal/project#tab=testdesign&object=${MODULE_OBJECT}&id=${moduleId}`;
}
function testCaseWebUrl2(base, projectId, testCaseId) {
  return `${base}/p/${projectId}/portal/project#tab=testdesign&object=${TEST_CASE_OBJECT}&id=${testCaseId}`;
}
function requirementWebUrl2(base, projectId, requirementId) {
  return `${base}/p/${projectId}/portal/project#tab=requirements&object=5&id=${requirementId}`;
}
function normalizeQtestBase2(raw) {
  const url = httpUrl(raw);
  if (!url)
    return null;
  const p = portal(url);
  if (p)
    return p.base;
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}
function sameQtestBase2(a, b) {
  const x = normalizeQtestBase2(a);
  const y = normalizeQtestBase2(b);
  return x !== null && y !== null && x.toLowerCase() === y.toLowerCase();
}
function onQtestBase2(url, base) {
  const u = httpUrl(url);
  const b = httpUrl(base);
  if (!u || !b || u.origin.toLowerCase() !== b.origin.toLowerCase())
    return false;
  const prefix = b.pathname.replace(/\/+$/, "").toLowerCase();
  const path = u.pathname.toLowerCase();
  return prefix === "" || path === prefix || path.startsWith(`${prefix}/`);
}
function isLinkableUrl(url) {
  return url !== undefined && /^https?:\/\/[^\s()]+$/.test(url);
}

// plugins/qtest/src/tool.ts
var PLUGIN_ID = "qtest";
var QTEST_TOOL = "qTest";
var QTEST_REFUSAL = "qTest test cases have their own field — not a ticket tool.";

// plugins/qtest/src/server/qtestSteps.ts
var STEP_LINE = /^\s*(?:[-*+]\s+)?(?:\*\*)?(given|when|then|and|but)(?:\*\*)?:?(?:\s+|$)(.*)$/i;
var LIST_LINE = /^\s*[-*+]\s+(.*)$/;
var NAME_LIMIT = 255;
function scenarioBlocks(body) {
  const blocks = [];
  const current = () => blocks[blocks.length - 1];
  const open = (kind) => {
    blocks.push({ kind, lines: [] });
    return current();
  };
  for (const raw of body.split(/\r?\n/)) {
    if (raw.trim() === "")
      continue;
    const step = raw.match(STEP_LINE);
    if (step) {
      const word = step[1].toLowerCase();
      const text = step[2].trim();
      const kind = word === "and" || word === "but" ? current()?.kind ?? "given" : word;
      const block = kind === current()?.kind && (word === "and" || word === "but") ? current() : open(kind);
      block.lines.push(`${capitalize(step[1])} ${text}`.trim());
      continue;
    }
    const item = raw.match(LIST_LINE);
    const block = current() ?? open("given");
    if (item) {
      block.lines.push(item[1].trim());
    } else if (block.lines.length === 0) {
      block.lines.push(raw.trim());
    } else {
      block.lines[block.lines.length - 1] += ` ${raw.trim()}`;
    }
  }
  return blocks;
}
function capitalize(word) {
  const lower = word.toLowerCase();
  return lower === "and" || lower === "but" ? lower : lower[0].toUpperCase() + lower.slice(1);
}
function descriptionOf(source, number) {
  const page = source.confluencePage;
  const where = page ? (() => {
    const url = escapeXml(scenarioAnchorUrl(page.url, page.title, number));
    return `<a href="${url}">${url}</a>`;
  })() : escapeXml(source.file);
  return `Scenario of the SpecDriven feature “${escapeXml(source.featureName)}” (${where}).`;
}
function scenarioToTestCase(scenario, number, source) {
  const blocks = scenarioBlocks(scenario.body);
  const precondition = [];
  const steps = [];
  let setup = null;
  const lead = (text) => setup === null ? text : `${setup}
${text}`;
  for (const block of blocks) {
    const text = block.lines.join(`
`);
    if (block.kind === "given") {
      if (steps.length === 0 && setup === null)
        precondition.push(text);
      else
        setup = lead(text);
    } else if (block.kind === "when") {
      steps.push({ description: lead(text), expected: "" });
      setup = null;
    } else {
      const last = steps[steps.length - 1];
      if (last && last.expected === "" && setup === null)
        last.expected = text;
      else
        steps.push({ description: lead("Check the outcome"), expected: text });
      setup = null;
    }
  }
  if (setup !== null)
    steps.push({ description: setup, expected: "" });
  if (steps.length === 0) {
    steps.push({ description: precondition.length > 0 ? "Check the outcome" : scenario.name, expected: "" });
  }
  const label = number === null ? scenario.name : `S${number}: ${scenario.name}`;
  return {
    name: label.slice(0, NAME_LIMIT),
    description: descriptionOf(source, number),
    precondition: precondition.join(`
`),
    test_steps: steps
  };
}

// plugins/qtest/src/server/qtest.ts
var log = getLogger("qtest");

class QtestError extends Error {
  status;
  details;
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
function readable(text, contentType = "") {
  if (/json/i.test(contentType) || /^\s*[[{]/.test(text)) {
    try {
      return bodyExcerpt(JSON.stringify(JSON.parse(text), null, 2), "application/json");
    } catch {}
  }
  return bodyExcerpt(text, contentType);
}
function logExchange(details, started, error) {
  const attributes = { ...failureAttributes(details), duration_ms: Math.round(performance.now() - started) };
  if (!error) {
    log.info(`${details.method} ${details.url} → ${details.status}`, attributes);
    return;
  }
  const serious = details.status === undefined || details.status >= 500;
  log[serious ? "error" : "warn"](error.message, attributes);
}
async function qtestRequest(base, path, token, init = {}) {
  const headers = {
    Accept: "application/json",
    "User-Agent": "SpecDriven",
    Authorization: `bearer ${token}`
  };
  if (init.json !== undefined)
    headers["Content-Type"] = "application/json";
  const method = init.method ?? "GET";
  const url = `${base}${path}`;
  const sent = init.json !== undefined ? JSON.stringify(init.json) : undefined;
  const request = { method, url, ...sent ? { requestBody: readable(sent, "application/json") } : {} };
  const started = performance.now();
  const fail = (error) => {
    logExchange(error.details, started, error);
    return error;
  };
  let res;
  try {
    res = await fetch(url, { method, headers, body: sent, redirect: "manual" });
  } catch (e) {
    const cause = e.message;
    throw fail(new QtestError(`Could not reach qTest at ${base}: ${cause}`, 502, {
      ...request,
      cause,
      time: new Date().toISOString()
    }));
  }
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");
  const details = {
    ...request,
    status: res.status,
    ...res.statusText ? { statusText: res.statusText } : {},
    ...contentType ? { contentType } : {},
    ...text ? { body: readable(text, contentType) } : {},
    time: new Date().toISOString()
  };
  if (res.status >= 300 && res.status < 400) {
    throw fail(new QtestError("qTest redirected the request — check the site url, and that the token is an API token", 401, {
      ...details,
      location: res.headers.get("location") ?? undefined
    }));
  }
  if (!res.ok)
    throw fail(describeFailure(res.status, text, details));
  logExchange(details, started);
  return { text, details };
}
async function qtest(base, path, token, init = {}) {
  const { text, details } = await qtestRequest(base, path, token, init);
  try {
    return JSON.parse(text);
  } catch {
    const error = new QtestError("qTest answered with something that is not JSON — check the site url", 502, details);
    log.error(error.message, failureAttributes(details));
    throw error;
  }
}
function describeFailure(status, text, details) {
  const err = (message, code) => new QtestError(message, code, details);
  let detail;
  try {
    detail = JSON.parse(text)?.message;
  } catch {}
  if (status === 401) {
    return err("qTest rejected the token; save a new one in Settings → qTest.", 401);
  }
  if (status === 403) {
    return err(`qTest refused the request — the token cannot write to this project${detail ? `: ${detail}` : ""}`, 403);
  }
  if (status === 404) {
    return err("qTest reports no such project, module or test case, or the token cannot see it.", 404);
  }
  return err(`qTest answered HTTP ${status}${detail ? `: ${detail}` : ""}`, 502);
}
function requirementInfo(base, projectId, raw) {
  return {
    id: String(raw.id),
    pid: raw.pid ?? `RQ-${raw.id}`,
    name: raw.name ?? "",
    url: raw.web_url && /^https?:\/\//.test(raw.web_url) ? raw.web_url : requirementWebUrl2(base, projectId, String(raw.id))
  };
}
function moduleInfo(base, projectId, raw) {
  return {
    id: String(raw.id),
    pid: raw.pid ?? `MD-${raw.id}`,
    name: raw.name,
    parentId: raw.parent_id === null || raw.parent_id === undefined ? null : String(raw.parent_id),
    url: moduleWebUrl2(base, projectId, String(raw.id))
  };
}
function testCaseInfo(base, projectId, raw) {
  return {
    id: String(raw.id),
    pid: raw.pid ?? `TC-${raw.id}`,
    url: isLinkableUrl(raw.web_url) ? raw.web_url : testCaseWebUrl2(base, projectId, String(raw.id))
  };
}
var project = (projectId) => `/api/v3/projects/${encodeURIComponent(projectId)}`;
async function validateToken(base, token) {
  const refused = (details) => new QtestError("qTest did not accept this token — check it and its expiry", 401, details);
  let projects;
  try {
    projects = await qtest(base, "/api/v3/projects", token);
  } catch (e) {
    throw e instanceof QtestError && e.status === 401 ? refused(e.details) : e;
  }
  if (!Array.isArray(projects))
    throw refused();
  if (projects.length === 0)
    throw new QtestError("The token sees no qTest project, so nothing could be published with it", 403);
  return { user: `${projects.length} project${projects.length === 1 ? "" : "s"}` };
}
async function getModule(base, token, projectId, id) {
  try {
    const raw = await qtest(base, `${project(projectId)}/modules/${encodeURIComponent(id)}`, token);
    return moduleInfo(base, projectId, raw);
  } catch (e) {
    if (e instanceof QtestError && e.status === 404)
      return null;
    throw e;
  }
}
async function listChildModules(base, token, projectId, parentId) {
  const raw = await qtest(base, `${project(projectId)}/modules?parentId=${encodeURIComponent(parentId)}`, token);
  return (Array.isArray(raw) ? raw : []).map((m) => moduleInfo(base, projectId, m));
}
async function createModule(base, token, projectId, parentId, name) {
  const raw = await qtest(base, `${project(projectId)}/modules?parentId=${encodeURIComponent(parentId)}`, token, {
    method: "POST",
    json: { name }
  });
  return moduleInfo(base, projectId, raw);
}
async function moveModule(base, token, projectId, module, parentId) {
  const raw = await qtest(base, `${project(projectId)}/modules/${encodeURIComponent(module.id)}?parentId=${encodeURIComponent(parentId)}`, token, { method: "PUT", json: { name: module.name } });
  return moduleInfo(base, projectId, raw);
}
var DIRECT_FIELDS = new Set(["name", "description", "precondition"]);
async function requiredProperties(base, token, projectId) {
  let fields;
  try {
    fields = await qtest(base, `${project(projectId)}/settings/test-cases/fields`, token);
  } catch (e) {
    if (e instanceof QtestError && e.status === 403)
      return [];
    throw e;
  }
  return (Array.isArray(fields) ? fields : []).flatMap((f) => {
    if (!f.required || DIRECT_FIELDS.has((f.label ?? "").trim().toLowerCase()))
      return [];
    const values = f.allowed_values ?? [];
    const pick = values.find((v) => v.is_default) ?? values[0];
    return [{ field_id: f.id, field_value: pick ? pick.value : "" }];
  });
}
async function getTestCase(base, token, projectId, id) {
  try {
    const raw = await qtest(base, `${project(projectId)}/test-cases/${encodeURIComponent(id)}`, token);
    return testCaseInfo(base, projectId, raw);
  } catch (e) {
    if (e instanceof QtestError && e.status === 404)
      return null;
    throw e;
  }
}
async function createTestCase(base, token, projectId, fields) {
  const raw = await qtest(base, `${project(projectId)}/test-cases`, token, { method: "POST", json: fields });
  return testCaseInfo(base, projectId, raw);
}
async function updateTestCase(base, token, projectId, id, fields) {
  const raw = await qtest(base, `${project(projectId)}/test-cases/${encodeURIComponent(id)}`, token, {
    method: "PUT",
    json: fields
  });
  return testCaseInfo(base, projectId, raw);
}
var CASE_PAGE = 100;
var CASE_PAGES = 50;
async function listModuleTestCases(base, token, projectId, moduleId) {
  const out = [];
  for (let page = 1;page <= CASE_PAGES; page++) {
    const raw = await qtest(base, `${project(projectId)}/test-cases?parentId=${encodeURIComponent(moduleId)}&page=${page}&size=${CASE_PAGE}&expandProps=false`, token);
    const items = Array.isArray(raw) ? raw : [];
    for (const c of items) {
      if (c.parent_id !== undefined && String(c.parent_id) !== moduleId)
        continue;
      out.push({ ...testCaseInfo(base, projectId, c), name: c.name ?? "" });
    }
    if (items.length < CASE_PAGE)
      break;
  }
  return out;
}
async function deleteTestCase(base, token, projectId, id) {
  try {
    await qtestRequest(base, `${project(projectId)}/test-cases/${encodeURIComponent(id)}`, token, { method: "DELETE" });
  } catch (e) {
    if (e instanceof QtestError && e.status === 404)
      return;
    throw e;
  }
}
function startsWithKey(name, key) {
  const upper = name.trim().toUpperCase();
  return upper.startsWith(key) && !/[A-Z0-9]/.test(upper.charAt(key.length));
}
var SEARCH_PAGE = 100;
var SEARCH_PAGES = 10;
async function findRequirement(base, token, projectId, key) {
  const found = [];
  for (let page = 1;page <= SEARCH_PAGES; page++) {
    const result = await qtest(base, `${project(projectId)}/search?pageSize=${SEARCH_PAGE}&page=${page}`, token, { method: "POST", json: { object_type: "requirements", fields: ["*"], query: `'Name' ~ '${key}'` } });
    const items = Array.isArray(result?.items) ? result.items : [];
    found.push(...items);
    if (items.length < SEARCH_PAGE)
      break;
  }
  const candidates = found.filter((r) => typeof r.name === "string" && startsWithKey(r.name, key)).sort((a, b) => a.id - b.id).map((r) => requirementInfo(base, projectId, r));
  return { match: candidates[0] ?? null, candidates };
}
async function linkedTestCaseIds(base, token, projectId, requirementId) {
  const raw = await qtest(base, `${project(projectId)}/linked-artifacts?type=requirements&ids=${encodeURIComponent(requirementId)}`, token);
  const ids = new Set;
  for (const container of Array.isArray(raw) ? raw : []) {
    if (String(container.id) !== requirementId)
      continue;
    for (const o of container.objects ?? []) {
      if (!o.pid || /^TC-/i.test(o.pid))
        ids.add(String(o.id));
    }
  }
  return ids;
}
async function linkTestCases(base, token, projectId, requirementId, testCaseIds) {
  await qtest(base, `${project(projectId)}/requirements/${encodeURIComponent(requirementId)}/link?type=test-cases`, token, { method: "POST", json: testCaseIds.map((id) => Number(id)) });
}
function featureJiraKeys(feature) {
  const keys = [];
  for (const link of feature.links ?? []) {
    const ticket = link.ticket.trim();
    const key = link.program.trim().toLowerCase() === "jira" && isJiraIssueKey(ticket) ? ticket.toUpperCase() : parseJiraIssueUrl(link.url)?.key ?? null;
    if (key && !keys.includes(key))
      keys.push(key);
  }
  return keys;
}
async function requirementsFor(p) {
  const keys = featureJiraKeys(p.feature);
  const notice = (text, key) => {
    p.notices.push(text);
    log.warn(text, { project_id: p.projectId, ...key ? { jira_key: key } : {} });
  };
  if (keys.length === 0) {
    notice("The feature has no Jira link, so its test cases were not tied to a qTest requirement.");
    return [];
  }
  const found = [];
  const missing = [];
  for (const [i, key] of keys.entries()) {
    let match;
    try {
      match = await findRequirement(p.base, p.token, p.projectId, key);
    } catch (e) {
      if (!(e instanceof QtestError) || e.status === 401)
        throw e;
      const left = keys.slice(i);
      const which = left.length === 1 ? `requirement for ${left[0]}` : `requirements for ${left.join(", ")}`;
      const without = found.length === 0 ? "without one" : "without them";
      notice(`The qTest ${which} could not be looked up (${e.message}); the test cases were written ${without}.`, key);
      break;
    }
    if (!match.match) {
      missing.push(key);
      continue;
    }
    if (match.candidates.length > 1) {
      notice(`${match.candidates.length} qTest requirements start with "${key}"; the test cases were linked to ${match.match.pid} “${match.match.name}”.`, key);
    }
    found.push({ ...match.match, key });
  }
  for (const key of missing) {
    const tail = found.length === 0 ? "; the test cases were written without one" : "";
    notice(`No qTest requirement in project ${p.projectId} starts with "${key}"${tail}.`, key);
  }
  return found;
}
async function linkToRequirements(p) {
  const out = [];
  for (const requirement of p.requirements) {
    let already = new Set;
    try {
      already = await linkedTestCaseIds(p.base, p.token, p.projectId, requirement.id);
    } catch {}
    const missing = p.cases.map((c) => c.id).filter((id) => !already.has(id));
    const alreadyLinked = p.cases.length - missing.length;
    if (missing.length === 0) {
      out.push({ ...requirement, linked: 0, alreadyLinked });
      continue;
    }
    try {
      await linkTestCases(p.base, p.token, p.projectId, requirement.id, missing);
      out.push({ ...requirement, linked: missing.length, alreadyLinked });
    } catch (e) {
      const text = `The test cases were written but could not be linked to requirement ${requirement.pid}: ${e.message}`;
      p.notices.push(text);
      log.warn(text, { project_id: p.projectId, requirement_id: requirement.id, jira_key: requirement.key });
      out.push({ ...requirement, linked: 0, alreadyLinked });
    }
  }
  return out;
}
async function featureModule(p) {
  if (p.existingModuleId) {
    const linked = await getModule(p.base, p.token, p.projectId, p.existingModuleId);
    if (linked) {
      if (linked.parentId === p.parentId)
        return { ...linked, created: false };
      return { ...await moveModule(p.base, p.token, p.projectId, linked, p.parentId), created: false };
    }
  }
  const same = (await listChildModules(p.base, p.token, p.projectId, p.parentId)).find((m) => m.name.trim().toLowerCase() === p.name.trim().toLowerCase());
  if (same)
    return { ...same, created: false };
  return { ...await createModule(p.base, p.token, p.projectId, p.parentId, p.name), created: true };
}
function linkedTestCaseId(scenario, base) {
  const link = linkOfProgram(scenario, QTEST_TOOL);
  if (!link || !onQtestBase2(link.url, base))
    return null;
  return testCaseIdFromUrl2(link.url);
}
async function deleteLeftovers(p) {
  let inModule;
  try {
    inModule = await listModuleTestCases(p.base, p.token, p.projectId, p.moduleId);
  } catch (e) {
    const text = `The test cases were written, but the module's other test cases could not be listed to remove those of deleted scenarios: ${e.message}`;
    p.notices.push(text);
    log.warn(text, { project_id: p.projectId, module_id: p.moduleId });
    return [];
  }
  const deleted = [];
  const refused = [];
  let reason = "";
  for (const c of inModule) {
    if (p.written.has(c.id))
      continue;
    try {
      await deleteTestCase(p.base, p.token, p.projectId, c.id);
      deleted.push(c);
    } catch (e) {
      refused.push(c.pid);
      reason ||= e.message;
    }
  }
  if (refused.length > 0) {
    const which = refused.length === 1 ? `test case ${refused[0]}` : `test cases ${refused.join(", ")}`;
    const text = `The ${which}, no longer a scenario of the feature, could not be deleted from the module: ${reason}`;
    p.notices.push(text);
    log.warn(text, { project_id: p.projectId, module_id: p.moduleId });
  }
  return deleted;
}
async function publishFeatureTestCases(p) {
  let parent;
  try {
    const raw = await qtest(p.base, `${project(p.projectId)}/modules/${encodeURIComponent(p.parentModuleId)}`, p.token);
    parent = moduleInfo(p.base, p.projectId, raw);
  } catch (e) {
    if (!(e instanceof QtestError && e.status === 404))
      throw e;
    throw new QtestError(`qTest has no module ${p.parentModuleId} in project ${p.projectId}, or the token cannot see it.`, 404, e.details);
  }
  const properties = await requiredProperties(p.base, p.token, p.projectId);
  const notices = [];
  const requirements = await requirementsFor({ base: p.base, token: p.token, projectId: p.projectId, feature: p.feature, notices });
  const module = await featureModule({
    base: p.base,
    token: p.token,
    projectId: p.projectId,
    parentId: parent.id,
    name: p.title,
    existingModuleId: p.existingModuleId
  });
  const numbers = scenarioNumbers(p.feature.scenarios);
  const page = p.feature.confluence;
  const source = { featureName: p.title, file: p.file, ...page ? { confluencePage: { url: page.url, title: p.title } } : {} };
  const cases = [];
  let failed;
  for (const [index, scenario] of p.feature.scenarios.entries()) {
    if (p.scope === "published" && scenario.status !== "published")
      continue;
    const draft = scenarioToTestCase(scenario, numbers[index] ?? null, source);
    const fields = { ...draft, parent_id: module.id };
    try {
      const linkedId = linkedTestCaseId(scenario, p.base);
      const existing = linkedId ? await getTestCase(p.base, p.token, p.projectId, linkedId) : null;
      const written = existing ? await updateTestCase(p.base, p.token, p.projectId, existing.id, fields) : await createTestCase(p.base, p.token, p.projectId, { ...fields, properties });
      cases.push({ index, scenarioName: scenario.name, ...written, created: !existing });
    } catch (e) {
      const error = e instanceof QtestError ? e.message : e.message;
      const details = e instanceof QtestError ? e.details : undefined;
      failed = { index, scenarioName: scenario.name, error, ...details ? { details } : {} };
      break;
    }
  }
  const linked = cases.length > 0 ? await linkToRequirements({ base: p.base, token: p.token, projectId: p.projectId, requirements, cases, notices }) : requirements.map((r) => ({ ...r, linked: 0, alreadyLinked: 0 }));
  const deleted = failed || module.created ? [] : await deleteLeftovers({
    base: p.base,
    token: p.token,
    projectId: p.projectId,
    moduleId: module.id,
    written: new Set(cases.map((c) => c.id)),
    notices
  });
  const gone = new Set(deleted.map((c) => c.id));
  const unlinked = p.feature.scenarios.flatMap((s, index) => {
    const id = linkedTestCaseId(s, p.base);
    return id && gone.has(id) && !cases.some((c) => c.index === index) ? [index] : [];
  });
  return { module, cases, requirements: linked, notices, deleted, unlinked, ...failed ? { failed } : {} };
}

// plugins/qtest/src/server/tokens.ts
var QTEST_TOKENS = { name: "qtest", file: "qtest-tokens.json", same: sameQtestBase2 };
var QTEST_TOKEN_FILE = QTEST_TOKENS.file;
function bareQtestToken(pasted) {
  return pasted.trim().replace(/^bearer\s+/i, "").trim();
}
var qtest2 = siteTokens(QTEST_TOKENS);
var qtestTokenPath = qtest2.path;
var createQtestFileBackend = qtest2.fileBackend;
var setQtestTokenBackend = qtest2.setBackend;
var listQtestTokens = qtest2.list;
var qtestToken = qtest2.token;
var saveQtestToken = qtest2.save;
var clearQtestToken = qtest2.clear;

// plugins/qtest/src/host.ts
var PARENT_URL_KEY = "qtestParentUrl";
var unlessHosted = (handler) => (req, params) => isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);
var getTokens = async () => json({ tokens: await listQtestTokens() });
var postToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  const token = typeof body.token === "string" ? bareQtestToken(body.token) : "";
  if (!token || token.length > 1024) {
    return json({ error: "Paste a qTest Bearer token" }, 400);
  }
  const base = typeof body.base === "string" ? normalizeQtestBase2(body.base) : null;
  if (!base) {
    return json({ error: "Enter the qTest site's url, like https://acme.qtestnet.com" }, 400);
  }
  try {
    const { user } = await validateToken(base, token);
    await saveQtestToken({ base, token, user });
    for (const other of await listQtestTokens()) {
      if (other.base.toLowerCase() !== base.toLowerCase())
        await clearQtestToken(other.base);
    }
    return json({ base, user });
  } catch (e) {
    const details = e instanceof QtestError ? e.details : undefined;
    return json({ error: e.message, ...details ? { details } : {} }, 400);
  }
};
var deleteToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.base !== "string" || !body.base.trim())
    return json({ error: "base is required" }, 400);
  await clearQtestToken(body.base);
  return json({ tokens: await listQtestTokens() });
};
var publish = (data, config) => data.withDir(async (dir, req, params) => {
  const body = await req.json().catch(() => ({}));
  const scope = body.scope ?? "all";
  if (!isPublishScope(scope))
    return json({ error: "scope must be all or published" }, 400);
  const parentUrl = typeof body.parentUrl === "string" ? body.parentUrl.trim() : "";
  const ref = parseModuleUrl2(parentUrl);
  if (!ref) {
    return json({
      error: "Paste the parent module's url from qTest, like https://acme.qtestnet.com/p/12/portal/project#tab=testdesign&object=0&id=901"
    }, 400);
  }
  const record = await qtestToken(ref.base);
  if (!record) {
    return json({ error: `No qTest token for ${ref.base} — add one in Settings → qTest` }, 401);
  }
  const view = await readFeatureView(dir, params.file);
  if (!view)
    return json({ error: "Feature not found" }, 404);
  const feature = view.parsed;
  const title = (feature.name.trim() || titleFromFileName(params.file)).slice(0, 255);
  const linked = linkOfProgram(feature, QTEST_TOOL);
  const existingModuleId = linked && onQtestBase2(linked.url, ref.base) ? moduleIdFromUrl2(linked.url) ?? undefined : undefined;
  let result;
  try {
    result = await publishFeatureTestCases({
      base: ref.base,
      token: record.token,
      projectId: ref.projectId,
      parentModuleId: ref.moduleId,
      feature,
      file: params.file,
      title,
      scope,
      existingModuleId
    });
  } catch (e) {
    if (e instanceof QtestError)
      return json({ error: e.message, ...e.details ? { details: e.details } : {} }, e.status);
    return json({ error: e.message }, 502);
  }
  const settings = await config.settings.read();
  if (settings[PARENT_URL_KEY] !== parentUrl)
    await config.settings.write({ [PARENT_URL_KEY]: parentUrl });
  const warnings = [...result.notices];
  const summary = {
    module: { id: result.module.id, pid: result.module.pid, url: result.module.url, created: result.module.created },
    cases: result.cases.map(({ scenarioName, id, pid, url, created }) => ({ scenarioName, id, pid, url, created })),
    created: result.cases.filter((c) => c.created).length,
    updated: result.cases.filter((c) => !c.created).length,
    deleted: result.deleted.length,
    deletedCases: result.deleted.map(({ id, pid, name }) => ({ id, pid, name })),
    ...result.requirements.length > 0 ? { requirements: result.requirements } : {},
    title,
    parentUrl,
    ...result.failed ? {
      failure: {
        scenarioName: result.failed.scenarioName,
        message: `${result.cases.length} of the test cases were written; “${result.failed.scenarioName}” was not: ${result.failed.error}`,
        ...result.failed.details ? { details: result.failed.details } : {}
      }
    } : {}
  };
  const warned = () => warnings.length > 0 ? { warning: warnings.join(" ") } : {};
  const scenarios = feature.scenarios.map((s, index) => {
    const written = result.cases.find((c) => c.index === index);
    if (written)
      return withLinkOfProgram(s, QTEST_TOOL, { program: QTEST_TOOL, ticket: written.pid, url: written.url });
    return result.unlinked.includes(index) ? withLinkOfProgram(s, QTEST_TOOL, null) : s;
  });
  const next = withLinkOfProgram({ ...feature, scenarios }, QTEST_TOOL, {
    program: QTEST_TOOL,
    ticket: result.module.pid,
    url: result.module.url
  });
  const recorded = () => saveFeaturePluginRecord(dir, params.file, PLUGIN_ID, { id: result.module.id, parentUrl });
  if (serializeFeature(next) === serializeFeature(feature)) {
    return json({ ...await recorded(), ...summary, ...warned(), message: "test case links unchanged" });
  }
  try {
    await saveFeature(dir, params.file, serializeFeature(next));
    return json({ ...await recorded(), ...summary, ...warned() });
  } catch (e) {
    warnings.push(`The test case links were not saved: ${e.message}`);
    return json({ ...view, ...summary, ...warned() });
  }
});
var plugin = {
  name: PLUGIN_ID,
  inject: ["routes", "data", "linkClaims"],
  async apply(ctx, config) {
    const routes = ctx.need("routes");
    const data = ctx.need("data");
    ctx.effect(() => ctx.need("linkClaims").add({ program: QTEST_TOOL, refusal: QTEST_REFUSAL }));
    await config.settings.adopt([PARENT_URL_KEY]);
    for (const [method, pattern, handler] of [
      ["GET", "/api/qtest/tokens", getTokens],
      ["POST", "/api/qtest/tokens", postToken],
      ["DELETE", "/api/qtest/tokens", deleteToken],
      ["POST", "/api/features/:file/qtest", publish(data, config)]
    ]) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
  }
};
var host_default2 = plugin;
export {
  PARENT_URL_KEY,
  host_default2 as default
};

//# debugId=B7B5F73016F7EE3264756E2164756E21
//# sourceMappingURL=host.js.map
