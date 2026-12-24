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
var GitHubError = m.GitHubError;
var HOSTED_REFUSAL = m.HOSTED_REFUSAL;
var IMAGES_ROUTE = m.IMAGES_ROUTE;
var MAX_ESTIMATE_MINUTES = m.MAX_ESTIMATE_MINUTES;
var MAX_FEATURE_TICKETS = m.MAX_FEATURE_TICKETS;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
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
var githubApi = m.githubApi;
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
var newFileDoc = m.newFileDoc;
var newTestingDoc = m.newTestingDoc;
var normalizeAhaBase = m.normalizeAhaBase;
var normalizeConfluenceBase = m.normalizeConfluenceBase;
var normalizeEffort = m.normalizeEffort;
var normalizeJiraBase = m.normalizeJiraBase;
var normalizeModel = m.normalizeModel;
var normalizePermissionMode = m.normalizePermissionMode;
var onConfluenceBase = m.onConfluenceBase;
var pageFolderHost = m.pageFolderHost;
var pageFolderNamed = m.pageFolderNamed;
var parseAhaRecordUrl = m.parseAhaRecordUrl;
var parseAhaRef = m.parseAhaRef;
var parseConfluencePageUrl = m.parseConfluencePageUrl;
var parseFolderPage = m.parseFolderPage;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var parseTestRef = m.parseTestRef;
var pauseBefore = m.pauseBefore;
var pluginGate = m.pluginGate;
var readFeatureView = m.readFeatureView;
var readFolderPage = m.readFolderPage;
var readImage = m.readImage;
var readIssuesRepo = m.readIssuesRepo;
var readTextFile = m.readTextFile;
var referencedImageNames = m.referencedImageNames;
var removeAndPush = m.removeAndPush;
var removeFileDoc = m.removeFileDoc;
var renderTestInEditor = m.renderTestInEditor;
var requestBody = m.requestBody;
var run = m.run;
var sameAhaBase = m.sameAhaBase;
var sameConfluenceBase = m.sameConfluenceBase;
var sameJiraBase = m.sameJiraBase;
var saveConfluencePage = m.saveConfluencePage;
var saveFeature = m.saveFeature;
var saveFeaturePluginRecord = m.saveFeaturePluginRecord;
var saveFileDoc = m.saveFileDoc;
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
var titleFromFileName = m.titleFromFileName;
var unzipEntries = m.unzipEntries;
var webLinkEnd = m.webLinkEnd;
var which = m.which;
var withLinkOfProgram = m.withLinkOfProgram;
var withSpan = m.withSpan;
var writeTextFile = m.writeTextFile;
var zipEntries = m.zipEntries;

// plugins/github-issues/src/ids.ts
var PLUGIN_ID = "github-issues";

// plugins/github-issues/src/server/issues.ts
function toIssue(raw) {
  return {
    number: raw.number,
    title: raw.title,
    body: raw.body ?? "",
    state: raw.state === "closed" ? "closed" : "open",
    stateReason: raw.state_reason ?? null,
    url: raw.html_url,
    author: raw.user?.login ?? null,
    assignees: (raw.assignees ?? []).map((a) => a.login ?? "").filter(Boolean),
    labels: (raw.labels ?? []).map((l) => typeof l === "string" ? { name: l, color: "" } : { name: l.name ?? "", color: l.color ?? "" }).filter((l) => l.name),
    comments: raw.comments ?? 0,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    closedAt: raw.closed_at ?? null
  };
}
function toComment(raw) {
  return {
    id: raw.id,
    body: raw.body ?? "",
    author: raw.user?.login ?? null,
    url: raw.html_url,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at
  };
}
var repoPath = (repo) => `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
async function listIssues(repo, state = "open") {
  const raw = await githubApi(repo.host, `${repoPath(repo)}/issues?state=${state}&sort=updated&direction=desc&per_page=100`);
  return raw.filter((i) => i.pull_request === undefined).map(toIssue);
}
async function getIssue(repo, number) {
  const raw = await githubApi(repo.host, `${repoPath(repo)}/issues/${number}`);
  if (raw.pull_request !== undefined) {
    throw new GitHubError(`#${number} is a pull request, not an issue`, 404);
  }
  return toIssue(raw);
}
async function listComments(repo, number) {
  const raw = await githubApi(repo.host, `${repoPath(repo)}/issues/${number}/comments?per_page=100`);
  return raw.map(toComment);
}
var ISSUE_IMAGES_DIR = ".specdriven/issue-images";
async function uploadIssueImage(repo, name, bytes) {
  const stored = currentImageName(name, bytes);
  const path = `${repoPath(repo)}/contents/${ISSUE_IMAGES_DIR}/${encodeURIComponent(stored)}`;
  const existing = await githubApi(repo.host, path).catch(() => null);
  const htmlUrl = existing?.html_url ?? (await githubApi(repo.host, path, {
    method: "PUT",
    json: { message: `Add issue image: ${stored}`, content: Buffer.from(bytes).toString("base64") }
  })).content?.html_url;
  return htmlUrl ? `${htmlUrl}?raw=true` : null;
}
async function uploadBodyImages(repo, dataDir, body) {
  const names = referencedImageNames(body);
  if (names.size === 0)
    return body;
  const uploaded = new Map;
  for (const name of names) {
    const bytes = await readImage(dataDir, name);
    if (!bytes)
      continue;
    const url = await uploadIssueImage(repo, name, bytes).catch(() => null);
    if (url)
      uploaded.set(name, url);
  }
  let rewritten = body;
  for (const [name, url] of uploaded) {
    rewritten = rewritten.replaceAll(`${IMAGES_ROUTE}${name}`, url);
  }
  return rewritten;
}
function requireTitle(value) {
  const title = typeof value === "string" ? cleanLine(value) : "";
  if (!title)
    throw new GitHubError("An issue needs a title", 400);
  return title;
}
async function createIssue(repo, dataDir, input) {
  const payload = { title: requireTitle(input.title) };
  if (typeof input.body === "string" && input.body.trim()) {
    payload.body = await uploadBodyImages(repo, dataDir, cleanText(input.body));
  }
  return toIssue(await githubApi(repo.host, `${repoPath(repo)}/issues`, { method: "POST", json: payload }));
}
async function updateIssue(repo, dataDir, number, input) {
  const payload = {};
  if (input.title !== undefined)
    payload.title = requireTitle(input.title);
  if (input.body !== undefined) {
    if (typeof input.body !== "string")
      throw new GitHubError("body must be a string", 400);
    payload.body = await uploadBodyImages(repo, dataDir, cleanText(input.body));
  }
  if (input.state !== undefined) {
    if (input.state !== "open" && input.state !== "closed") {
      throw new GitHubError("state must be open or closed", 400);
    }
    payload.state = input.state;
    if (input.state === "closed") {
      payload.state_reason = input.stateReason === "not_planned" ? "not_planned" : "completed";
    } else {
      payload.state_reason = null;
    }
  }
  if (Object.keys(payload).length === 0) {
    throw new GitHubError("Nothing to change: give a title, body or state", 400);
  }
  return toIssue(await githubApi(repo.host, `${repoPath(repo)}/issues/${number}`, { method: "PATCH", json: payload }));
}
async function addComment(repo, dataDir, number, body) {
  const text = typeof body === "string" ? cleanText(body) : "";
  if (!text.trim())
    throw new GitHubError("A comment needs some text", 400);
  return toComment(await githubApi(repo.host, `${repoPath(repo)}/issues/${number}/comments`, {
    method: "POST",
    json: { body: await uploadBodyImages(repo, dataDir, text) }
  }));
}
function parseIssueNumber(segment) {
  const n = Number(segment);
  if (!Number.isInteger(n) || n <= 0)
    throw new GitHubError("An issue number is a positive integer", 400);
  return n;
}

// plugins/github-issues/src/host.ts
var ISSUE_STATES = ["open", "closed", "all"];
var guarded = (data) => (handler, { readOnlyInDemo = false } = {}) => data.withDir(async (dir, req, params) => {
  if (readOnlyInDemo && isDemoMode()) {
    return json({ error: "The demo cannot change GitHub issues" }, 403);
  }
  const repo = await readIssuesRepo(dir);
  if (repo === null) {
    return json({ error: "No GitHub code repo: the default code repo in Project settings must push to GitHub" }, 404);
  }
  try {
    return await handler(repo, dir, req, params);
  } catch (e) {
    const status = e instanceof GitHubError ? e.status : 502;
    return json({ error: e.message }, status);
  }
});
var plugin = {
  name: PLUGIN_ID,
  inject: ["routes", "data"],
  apply(ctx) {
    const routes = ctx.need("routes");
    const on = guarded(ctx.need("data"));
    const add = (method, pattern, handler) => ctx.effect(() => routes.add(method, pattern, handler));
    add("GET", "/api/issues", on(async (repo, _dir, req) => {
      const wanted = new URL(req.url).searchParams.get("state");
      const state = ISSUE_STATES.find((s) => s === wanted) ?? "open";
      return json({ repo, state, issues: await listIssues(repo, state) });
    }));
    add("POST", "/api/issues", on(async (repo, dir, req) => json({ issue: await createIssue(repo, dir, await requestBody(req)) }, 201), {
      readOnlyInDemo: true
    }));
    add("GET", "/api/issues/:number", on(async (repo, _dir, _req, params) => {
      const number = parseIssueNumber(params.number);
      const [issue, comments] = await Promise.all([getIssue(repo, number), listComments(repo, number)]);
      return json({ issue, comments });
    }));
    add("PUT", "/api/issues/:number", on(async (repo, dir, req, params) => json({ issue: await updateIssue(repo, dir, parseIssueNumber(params.number), await requestBody(req)) }), { readOnlyInDemo: true }));
    add("POST", "/api/issues/:number/comments", on(async (repo, dir, req, params) => json({ comment: await addComment(repo, dir, parseIssueNumber(params.number), (await requestBody(req)).body) }, 201), { readOnlyInDemo: true }));
  }
};
var host_default2 = plugin;
export {
  host_default2 as default
};

//# debugId=44BAA945F56061D464756E2164756E21
//# sourceMappingURL=host.js.map
