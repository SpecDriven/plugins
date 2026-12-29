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

// plugins/confluence/src/server/confluence.ts
import { AsyncLocalStorage } from "node:async_hooks";
var log = getLogger("confluence");

class ConfluenceError extends Error {
  status;
  details;
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
function logFailure(error) {
  const d = error.details;
  const attributes = d ? failureAttributes(d) : undefined;
  const serious = d?.status === undefined || d.status >= 500;
  log[serious ? "error" : "warn"](error.message, attributes);
  return error;
}
var wallClock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
};
var pacing = new AsyncLocalStorage;
var lastCallEnded = new Map;
var turns = new Map;
function withCallPause(pauseMs, run, clock = wallClock) {
  return pacing.run({ pauseMs, clock }, run);
}
async function paced(base, send) {
  const pace = pacing.getStore();
  if (!pace || pace.pauseMs <= 0)
    return send();
  const before = turns.get(base) ?? Promise.resolve();
  let done;
  const sent = new Promise((resolve) => done = resolve);
  const mine = before.then(() => sent);
  turns.set(base, mine);
  await before;
  try {
    const wait = pauseBefore(lastCallEnded.get(base), pace.clock.now(), pace.pauseMs);
    if (wait > 0)
      await pace.clock.sleep(wait);
    return await send();
  } finally {
    lastCallEnded.set(base, pace.clock.now());
    if (turns.get(base) === mine)
      turns.delete(base);
    done();
  }
}
async function confluenceRequest(base, path, token, init = {}) {
  const headers = {
    Accept: "application/json",
    "User-Agent": "SpecDriven",
    Authorization: `Bearer ${token}`
  };
  if (init.json !== undefined)
    headers["Content-Type"] = "application/json";
  if (init.form !== undefined)
    headers["X-Atlassian-Token"] = "nocheck";
  const method = init.method ?? "GET";
  const url = `${base}${path}`;
  let res;
  try {
    res = await paced(base, () => fetch(url, {
      method,
      headers,
      body: init.json !== undefined ? JSON.stringify(init.json) : init.form,
      redirect: "manual"
    }));
  } catch (e) {
    const cause = e.message;
    throw logFailure(new ConfluenceError(`Could not reach Confluence at ${base}: ${cause}`, 502, {
      method,
      url,
      cause,
      time: new Date().toISOString()
    }));
  }
  if (res.status >= 300 && res.status < 400) {
    throw logFailure(new ConfluenceError("Confluence redirected the request — check the wiki url, and that the token is a personal access token", 401, { ...await answered(method, url, res), location: res.headers.get("location") ?? undefined }));
  }
  if (!res.ok) {
    const error = describeFailure(res, await answered(method, url, res));
    throw init.expected?.includes(res.status) ? error : logFailure(error);
  }
  return res;
}
async function answered(method, url, res) {
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text().catch(() => "");
  return {
    method,
    url,
    status: res.status,
    ...res.statusText ? { statusText: res.statusText } : {},
    ...contentType ? { contentType } : {},
    ...text ? { body: bodyExcerpt(text, contentType) } : {},
    time: new Date().toISOString()
  };
}
async function confluence(base, path, token, init = {}) {
  const res = await confluenceRequest(base, path, token, init);
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const contentType = res.headers.get("content-type") ?? "";
    throw logFailure(new ConfluenceError("Confluence answered with something that is not JSON — check the wiki url", 502, {
      method: init.method ?? "GET",
      url: `${base}${path}`,
      status: res.status,
      ...contentType ? { contentType } : {},
      ...text ? { body: bodyExcerpt(text, contentType) } : {},
      time: new Date().toISOString()
    }));
  }
}
function describeFailure(res, details) {
  const err = (message, status) => new ConfluenceError(message, status, details);
  let detail;
  try {
    detail = JSON.parse(details.body ?? "")?.message;
  } catch {}
  if (res.status === 401) {
    return err("Confluence rejected the token; save a new one in Settings → Confluence.", 401);
  }
  if (res.status === 403) {
    return err(`Confluence refused the request — the token cannot write to this space${detail ? `: ${detail}` : ""}`, 403);
  }
  if (res.status === 404) {
    return err("Confluence reports no such page, or the token cannot see it.", 404);
  }
  if (res.status === 413) {
    return err("The page is too large for Confluence to accept.", 413);
  }
  if (res.status === 409) {
    return err("Confluence reports the page changed while it was being published — publish again.", 409);
  }
  return err(`Confluence answered HTTP ${res.status}${detail ? `: ${detail}` : ""}`, 502);
}

class ConfluenceConflict extends ConfluenceError {
  conflict;
  constructor(conflict) {
    const who = conflict.by ? ` by ${conflict.by}` : "";
    super(`The page was changed in Confluence since it was last published from here (version ${conflict.version}${who}); publishing would replace those changes.`, 409);
    this.conflict = conflict;
  }
}
var VERSION_MESSAGE = "Published from SpecDriven";
function pageUrl(base, raw) {
  const webui = raw._links?.webui;
  if (!webui)
    return `${base}/pages/viewpage.action?pageId=${raw.id}`;
  if (/^https?:\/\//.test(webui))
    return webui;
  return `${(raw._links?.base ?? base).replace(/\/+$/, "")}${webui}`;
}
function pageInfo(base, raw, spaceKey) {
  const by = raw.version?.by;
  const who = by?.displayName || by?.username || by?.userKey;
  return {
    id: String(raw.id),
    title: raw.title,
    spaceKey: raw.space?.key ?? spaceKey ?? "",
    version: raw.version?.number ?? 1,
    ...who ? { by: who } : {},
    ...raw.version?.when ? { when: raw.version.when } : {},
    ancestors: (raw.ancestors ?? []).map((a) => String(a.id)),
    url: pageUrl(base, raw)
  };
}
async function validateToken(base, token) {
  const refused = new ConfluenceError("Confluence did not accept this token — check it and its expiry", 401);
  let user;
  try {
    user = await confluence(base, "/rest/api/user/current", token);
  } catch (e) {
    throw e instanceof ConfluenceError && e.status === 401 ? refused : e;
  }
  if (user.type === "anonymous" || user.username === "anonymous" || !user.username && !user.userKey) {
    throw refused;
  }
  return { user: user.displayName || user.username || user.userKey };
}
async function getPage(base, token, id, expand = ["space", "version", "ancestors"]) {
  try {
    const raw = await confluence(base, `/rest/api/content/${encodeURIComponent(id)}?expand=${expand.join(",")}`, token);
    return pageInfo(base, raw);
  } catch (e) {
    if (e instanceof ConfluenceError && e.status === 404)
      return null;
    throw e;
  }
}
async function getPageBody(base, token, id) {
  const raw = await confluence(base, `/rest/api/content/${encodeURIComponent(id)}?expand=body.export_view,body.view,space,version`, token);
  const html = raw.body?.export_view?.value ?? raw.body?.view?.value ?? "";
  return {
    id: String(raw.id),
    title: raw.title,
    url: pageUrl(base, raw),
    html,
    ...raw.space?.key ? { spaceKey: raw.space.key } : {},
    ...raw.version?.number ? { version: raw.version.number } : {}
  };
}
async function findPageByTitle(base, token, spaceKey, title, expand = ["space", "version", "ancestors"]) {
  const query = `spaceKey=${encodeURIComponent(spaceKey)}&title=${encodeURIComponent(title)}&type=page&status=current&limit=1&expand=${expand.join(",")}`;
  const found = await confluence(base, `/rest/api/content?${query}`, token);
  const raw = found.results?.[0];
  return raw ? pageInfo(base, raw, spaceKey) : null;
}
async function resolveParent(base, token, ref) {
  if (ref.pageId) {
    const page = await getPage(base, token, ref.pageId, ["space"]);
    if (!page)
      throw new ConfluenceError(`Confluence has no page ${ref.pageId}, or the token cannot see it.`, 404);
    return { id: page.id, spaceKey: page.spaceKey || ref.spaceKey || "" };
  }
  if (ref.spaceKey && ref.title) {
    const page = await findPageByTitle(base, token, ref.spaceKey, ref.title, ["space"]);
    if (!page) {
      throw new ConfluenceError(`Confluence has no page titled “${ref.title}” in space ${ref.spaceKey}.`, 404);
    }
    return { id: page.id, spaceKey: page.spaceKey };
  }
  throw new ConfluenceError("The parent page url names no page", 400);
}
var PARENT_MEMORY_MS = 5 * 60000;
var resolvedParents = new Map;
var parentKey = (ref) => [ref.base, ref.pageId ?? "", ref.spaceKey ?? "", ref.title ?? ""].join(`
`);
async function resolveParentOnce(base, token, ref, now = Date.now()) {
  const key = parentKey(ref);
  const known = resolvedParents.get(key);
  if (known && now - known.at < PARENT_MEMORY_MS)
    return known.parent;
  resolvedParents.delete(key);
  const parent = await resolveParent(base, token, ref);
  resolvedParents.set(key, { parent, at: now });
  return parent;
}
function forgetResolvedParent(ref) {
  if (ref)
    resolvedParents.delete(parentKey(ref));
  else
    resolvedParents.clear();
}
function contentBody(p) {
  return {
    type: "page",
    title: p.title,
    space: { key: p.spaceKey },
    ancestors: [{ id: p.parentId }],
    body: { storage: { value: p.body, representation: "storage" } }
  };
}
async function createPage(base, token, p, expected) {
  const raw = await confluence(base, "/rest/api/content", token, {
    method: "POST",
    json: contentBody(p),
    expected
  });
  return pageInfo(base, raw, p.spaceKey);
}
async function updatePage(base, token, p) {
  const raw = await confluence(base, `/rest/api/content/${encodeURIComponent(p.id)}`, token, {
    method: "PUT",
    json: { id: p.id, ...contentBody(p), version: { number: p.version + 1, message: VERSION_MESSAGE } }
  });
  return pageInfo(base, raw, p.spaceKey);
}
async function publishFeaturePage(p) {
  const fields = { title: p.title, spaceKey: p.parent.spaceKey, parentId: p.parent.id, body: p.body };
  const published = (page, created) => ({
    id: page.id,
    url: page.url,
    created,
    version: page.version
  });
  if (p.existingPageId) {
    const linked = await getPage(p.base, p.token, p.existingPageId, ["space", "version"]);
    if (linked) {
      if (p.lastVersion !== undefined && linked.version > p.lastVersion && !p.force) {
        throw new ConfluenceConflict({
          pageId: linked.id,
          url: linked.url,
          version: linked.version,
          lastVersion: p.lastVersion,
          ...linked.by ? { by: linked.by } : {},
          ...linked.when ? { when: linked.when } : {}
        });
      }
      const page = await updatePage(p.base, p.token, {
        ...fields,
        spaceKey: linked.spaceKey || fields.spaceKey,
        id: linked.id,
        version: linked.version
      });
      return published(page, false);
    }
  }
  let refused;
  try {
    return published(await createPage(p.base, p.token, fields, [400]), true);
  } catch (e) {
    if (!(e instanceof ConfluenceError) || e.details?.status !== 400)
      throw e;
    refused = e;
  }
  const same = await findPageByTitle(p.base, p.token, p.parent.spaceKey, p.title, ["version", "ancestors"]);
  if (!same)
    throw logFailure(refused);
  if (!same.ancestors.includes(p.parent.id)) {
    throw new ConfluenceError(`A page titled “${p.title}” already exists elsewhere in space ${p.parent.spaceKey}: ${same.url}`, 409);
  }
  const page = await updatePage(p.base, p.token, { ...fields, id: same.id, version: same.version });
  return published(page, false);
}
async function attachmentNamesOf(base, token, pageId) {
  const names = new Set;
  const path = `/rest/api/content/${encodeURIComponent(pageId)}/child/attachment`;
  for (let start = 0;; ) {
    const page = await confluence(base, `${path}?limit=200&start=${start}`, token);
    for (const a of page.results ?? [])
      if (a.title)
        names.add(a.title);
    if (!page._links?.next || !page.results?.length)
      break;
    start += page.results.length;
  }
  return names;
}
async function attachFiles(base, token, pageId, files) {
  if (files.length === 0)
    return 0;
  const present = await attachmentNamesOf(base, token, pageId);
  const missing = files.filter((f) => !present.has(f.name));
  if (missing.length === 0)
    return 0;
  const form = new FormData;
  for (const f of missing) {
    form.append("file", new Blob([f.bytes], { type: f.mime }), f.name);
    form.append("minorEdit", "true");
  }
  await confluenceRequest(base, `/rest/api/content/${encodeURIComponent(pageId)}/child/attachment`, token, {
    method: "POST",
    form
  });
  return missing.length;
}

// plugins/confluence/src/server/pause.ts
var DEFAULT_PAUSE_SECONDS = 1.5;
var PAUSE_KEY = "confluencePauseSeconds";

// plugins/confluence/src/server/pauseSetting.ts
async function readPause(settings) {
  const stored = (await settings.read())[PAUSE_KEY];
  return isPauseSeconds(stored) ? stored : DEFAULT_PAUSE_SECONDS;
}
async function savePause(settings, seconds) {
  await settings.write({ [PAUSE_KEY]: Math.round(seconds * 1000) / 1000 });
}

// plugins/confluence/src/server/pageFile.ts
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "#39" }[c]};`);
}
var PUBLISH_WARNING_HEADER = "x-specdriven-warning";
var MACRO = new RegExp([
  `<ac:structured-macro ac:name="code" ac:schema-version="1">(?:<ac:parameter ac:name="language">(?<lang>[^<]*)</ac:parameter>)?<ac:plain-text-body><!\\[CDATA\\[(?<code>[\\s\\S]*?)\\]\\]></ac:plain-text-body></ac:structured-macro>`,
  `<ac:image(?: ac:alt="(?<alt>[^"]*)")?><ri:(?<kind>url ri:value|attachment ri:filename)="(?<src>[^"]*)" /></ac:image>`,
  `<ac:structured-macro ac:name="anchor" ac:schema-version="1"><ac:parameter ac:name="">(?<anchor>[^<]*)</ac:parameter></ac:structured-macro><ac:link ac:anchor="[^"]*"><ac:plain-text-link-body><!\\[CDATA\\[[^\\]]*\\]\\]></ac:plain-text-link-body></ac:link>`
].join("|"), "g");
var ATTRS = `(?:[^>"']|"[^"]*"|'[^']*')*`;
var TEMPLATE_MACRO = new RegExp([
  `<!\\[CDATA\\[(?<text>[\\s\\S]*?)\\]\\]>`,
  `<ac:parameter\\b${ATTRS}/>`,
  `<ac:parameter\\b${ATTRS}>[\\s\\S]*?</ac:parameter>`,
  `</?(?:ac|ri):${ATTRS}>`
].join("|"), "g");
function storageToHtml(body, imageUrl = () => null) {
  const html = body.replace(MACRO, (...args) => {
    const g = args.at(-1);
    if (g.code !== undefined) {
      const code = g.code.replaceAll("]]]]><![CDATA[>", "]]>");
      const lang = g.lang ? ` class="language-${g.lang}"` : "";
      return `<pre><code${lang}>${escapeHtml(code)}</code></pre>`;
    }
    if (g.anchor !== undefined)
      return `<span id="${g.anchor}">${g.anchor}</span>`;
    const alt = g.alt ?? "";
    const src = g.kind === "url ri:value" ? g.src : imageUrl(g.src);
    return src === null ? `<em>${alt || "image"}</em>` : `<img src="${src}" alt="${alt}" />`;
  });
  return html.replace(TEMPLATE_MACRO, (...args) => {
    const text = args.at(-1).text;
    return text === undefined ? "" : escapeHtml(text);
  });
}
function dataUrl(mime, bytes) {
  return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
}
function publishFileName(featureFile) {
  const stem = (featureFile.split("/").pop() ?? "").replace(/\.feature\.md$/i, "").replace(/\.md$/i, "");
  return `${stem || "feature"}.html`;
}
var STYLE = `
body { font: 15px/1.55 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #172b4d; margin: 0; background: #fff; }
.sd-howto { background: #f4f5f7; border-bottom: 1px solid #dfe1e6; padding: 14px 24px; font-size: 14px; }
.sd-howto p { margin: 0 0 8px; max-width: 760px; }
.sd-howto button { font: inherit; padding: 5px 12px; border: 1px solid #0052cc; border-radius: 4px; background: #0052cc; color: #fff; cursor: pointer; }
.sd-howto span { margin-left: 10px; color: #42526e; }
.sd-title, #page { max-width: 820px; margin: 0 auto; padding: 0 24px; }
.sd-title { margin-top: 28px; font-size: 28px; }
#page { padding-bottom: 48px; }
#page h1, #page h2, #page h3, #page h4 { margin: 1.4em 0 0.4em; line-height: 1.25; }
#page table { border-collapse: collapse; }
#page th, #page td { border: 1px solid #c1c7d0; padding: 6px 10px; text-align: left; vertical-align: top; }
#page th { background: #f4f5f7; }
#page pre { background: #f4f5f7; border: 1px solid #dfe1e6; border-radius: 3px; padding: 10px 12px; overflow-x: auto; }
#page code { font: 13px/1.45 SFMono-Regular, Menlo, Consolas, monospace; }
#page blockquote { margin: 1em 0; padding-left: 14px; border-left: 3px solid #dfe1e6; color: #42526e; }
#page img { max-width: 100%; }
@media print { .sd-howto { display: none; } }
`;
var SCRIPT = `
document.getElementById("sd-copy").addEventListener("click", function () {
  var range = document.createRange();
  range.selectNodeContents(document.getElementById("page"));
  var selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  var copied = false;
  try { copied = document.execCommand("copy"); } catch (e) {}
  if (copied) selection.removeAllRanges();
  document.getElementById("sd-copied").textContent = copied
    ? "Copied. Paste it into the page in Confluence."
    : "The page is selected below: copy it, then paste it into the page in Confluence.";
});
`;
function featureHtmlFile(title, body) {
  const name = escapeHtml(title);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="generator" content="SpecDriven">
<title>${name}</title>
<style>${STYLE}</style>
</head>
<body>
<div class="sd-howto">
<p>To put this page in Confluence: create a page there titled <strong>${name}</strong>, copy the page below, and paste it into the editor.</p>
<button type="button" id="sd-copy">Copy page</button><span id="sd-copied" role="status"></span>
</div>
<h1 class="sd-title">${name}</h1>
<div id="page">
${body}
</div>
<script>${SCRIPT}</script>
</body>
</html>
`;
}

// plugins/confluence/src/server/template.ts
var TEMPLATE_PLACEHOLDERS = [
  { name: "jira", where: "page", kind: "markup", holds: "the feature's Jira tickets, each a link named by its number, ABC-123; empty when it has none" },
  { name: "feature", where: "page", kind: "text", holds: "the feature's name" },
  { name: "description", where: "page", kind: "markup", holds: "the feature's description" },
  { name: "scenarios", where: "page", kind: "list", holds: "each scenario being published, in the feature's order — inside a group, the group's" },
  { name: "noScenarios", where: "page", kind: "text", holds: "the note for a page with no scenario to show" },
  { name: "groups", where: "page", kind: "list", holds: "the scenarios as one group — or, with “Positive and negative scenarios” on, a Positive group and a Negative one" },
  { name: "polarity", where: "group", kind: "text", holds: "Positive or Negative; empty when the scenarios are not grouped" },
  { name: "polarityColour", where: "group", kind: "text", holds: "the group's colour: green for Positive, red for Negative" },
  { name: "number", where: "scenario", kind: "markup", holds: "the scenario's number, S1, as an anchor a reader can link to; empty for a draft" },
  { name: "name", where: "scenario", kind: "text", holds: "the scenario's name" },
  { name: "body", where: "scenario", kind: "markup", holds: "the scenario's steps" },
  { name: "status", where: "scenario", kind: "text", holds: "draft, proposed, published or implemented" },
  { name: "version", where: "scenario", kind: "text", holds: "the scenario's version number" },
  { name: "hasTests", where: "scenario", kind: "flag", holds: "whether the scenario links any test" },
  { name: "tests", where: "scenario", kind: "list", holds: "each test the scenario links" },
  { name: "test", where: "test", kind: "markup", holds: "a link to the test, named after it" }
];
var PLACEHOLDERS = new Map(TEMPLATE_PLACEHOLDERS.map((p) => [p.name, p]));
var SCOPE_SECTION = {
  group: "groups",
  scenario: "scenarios",
  test: "tests"
};
var DEFAULT_CONFLUENCE_TEMPLATE = `{{#jira}}
<p><strong>Jira:</strong> {{jira}}</p>
{{/jira}}
{{description}}
{{^scenarios}}
<p><em>{{noScenarios}}</em></p>
{{/scenarios}}
{{#groups}}
{{#polarity}}
<h1><span style="color: {{polarityColour}};">{{polarity}}</span></h1>
{{/polarity}}
{{#scenarios}}
<h2>{{#number}}{{number}} · {{/number}}{{name}}</h2>
{{body}}
{{#hasTests}}
<p><strong>Tests</strong></p>
<ul>
{{#tests}}
<li>{{test}}</li>
{{/tests}}
</ul>
{{/hasTests}}
{{/scenarios}}
{{/groups}}`;
var MAX_TEMPLATE_CHARS = 50000;
var tidyTemplate = (text) => text.replace(/\r\n?/g, `
`).trim();
function isDefaultTemplate(text) {
  const tidy = tidyTemplate(text ?? "");
  return tidy === "" || tidy === DEFAULT_CONFLUENCE_TEMPLATE;
}
var TOKEN = /<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|\{\{[ \t]*([#^/]?)[ \t]*([A-Za-z][A-Za-z0-9]*)[ \t]*\}\}|\{\{/g;
var LAYOUT = /[ \t]*\n[ \t]*/g;
var tag = (name, sigil = "") => `{{${sigil}${name}}}`;
function parse(template) {
  const root = [];
  const open = [];
  const sections = [];
  const markupValues = [];
  const masked = [];
  let problem = null;
  const fail = (at, message) => {
    problem ??= { at, message };
  };
  const nodes = () => open.at(-1)?.nodes ?? root;
  const text = (literal, verbatim = false) => {
    masked.push(literal);
    const kept = verbatim ? literal : literal.replace(LAYOUT, "");
    if (kept)
      nodes().push({ kind: "text", text: kept });
  };
  const inScope = (scope) => scope === "page" || open.some((s) => !s.inverted && s.name === SCOPE_SECTION[scope]);
  let last = 0;
  for (const m of template.matchAll(TOKEN)) {
    const at = m.index;
    text(template.slice(last, at));
    last = at + m[0].length;
    if (m[0].startsWith("<![CDATA[")) {
      text(m[0], true);
      continue;
    }
    const name = m[2];
    if (name === undefined) {
      fail(at, "{{ starts no placeholder — a placeholder is a name in double braces, like {{name}}");
      text(m[0], true);
      continue;
    }
    const sigil = m[1];
    const known = PLACEHOLDERS.get(name);
    if (!known)
      fail(at, `${tag(name, sigil)} is not a placeholder`);
    if (sigil === "/") {
      masked.push(" ".repeat(m[0].length));
      const section = open.at(-1);
      if (!section) {
        fail(at, `${tag(name, "/")} closes nothing`);
      } else if (section.name !== name) {
        fail(at, `${tag(name, "/")} closes ${tag(section.name, section.inverted ? "^" : "#")}, which wants ${tag(section.name, "/")}`);
      } else {
        open.pop();
        sections.push({ name, inner: [section.innerStart, at] });
      }
      continue;
    }
    if (known && !inScope(known.where)) {
      const giver = SCOPE_SECTION[known.where];
      fail(at, `${tag(name, sigil)} belongs inside ${tag(giver, "#")} … ${tag(giver, "/")}`);
    }
    if (sigil === "") {
      masked.push("x".repeat(m[0].length));
      if (known?.kind === "markup")
        markupValues.push({ name, at });
      nodes().push({ kind: "value", name });
      continue;
    }
    masked.push(" ".repeat(m[0].length));
    const section = { kind: "section", name, inverted: sigil === "^", nodes: [] };
    nodes().push(section);
    open.push({ name, inverted: section.inverted, nodes: section.nodes, at, innerStart: last });
  }
  text(template.slice(last));
  const unclosed = open.at(-1);
  if (unclosed) {
    fail(unclosed.at, `${tag(unclosed.name, unclosed.inverted ? "^" : "#")} is never closed — add ${tag(unclosed.name, "/")}`);
  }
  return { nodes: root, problem, markup: masked.join(""), sections, markupValues };
}
var empty = (value) => value === undefined || value === false || value === "" || Array.isArray(value) && value.length === 0;
function renderNodes(nodes, views) {
  const lookup = (name) => {
    for (let i = views.length - 1;i >= 0; i--) {
      const value = views[i][name];
      if (value !== undefined)
        return value;
    }
    return;
  };
  let out = "";
  for (const node of nodes) {
    if (node.kind === "text") {
      out += node.text;
      continue;
    }
    const value = lookup(node.name);
    if (node.kind === "value") {
      if (typeof value === "string")
        out += value;
      continue;
    }
    if (node.inverted) {
      if (empty(value))
        out += renderNodes(node.nodes, views);
    } else if (typeof value === "object") {
      for (const item of value)
        out += renderNodes(node.nodes, [...views, item]);
    } else if (!empty(value)) {
      out += renderNodes(node.nodes, views);
    }
  }
  return out;
}
function renderTemplate(template, view) {
  return renderNodes(parse(tidyTemplate(template)).nodes, [view]);
}
var OPEN_TAG = /<([A-Za-z][\w:.-]*)(?:\s+[A-Za-z_:][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*(\/?)>/y;
var CLOSE_TAG = /<\/([A-Za-z][\w:.-]*)\s*>/y;
var ENTITY = /&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/y;
var BARE_AMP = /&(?!(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);)/;
var STANDS_ALONE = /^(?:br|hr|img|col|input|meta|link)$/i;
function checkMarkup(markup, [from, to], within) {
  const tags = [];
  const open = [];
  const done = (problem) => ({ problem, tags });
  const whole = within ? ` — the inside of ${tag(within, "#")} must hold whole tags` : "";
  let i = from;
  while (i < to) {
    const c = markup[i];
    if (c === "&") {
      ENTITY.lastIndex = i;
      const entity = ENTITY.exec(markup);
      if (!entity)
        return done({ at: i, message: "a bare & — write &amp;" });
      i += entity[0].length;
      continue;
    }
    if (c !== "<") {
      i++;
      continue;
    }
    if (markup.startsWith("<![CDATA[", i)) {
      const end = markup.indexOf("]]>", i);
      if (end < 0 || end + 3 > to)
        return done({ at: i, message: "<![CDATA[ is never closed — add ]]>" });
      i = end + 3;
      continue;
    }
    if (markup.startsWith("<!--", i)) {
      const end = markup.indexOf("-->", i);
      if (end < 0 || end + 3 > to)
        return done({ at: i, message: "<!-- is never closed — add -->" });
      i = end + 3;
      continue;
    }
    CLOSE_TAG.lastIndex = i;
    const close = CLOSE_TAG.exec(markup);
    if (close && i + close[0].length <= to) {
      const opened = open.pop();
      if (!opened) {
        return done({ at: i, message: within ? `</${close[1]}> closes a tag opened outside${whole}` : `</${close[1]}> closes nothing` });
      }
      if (opened.name !== close[1]) {
        if (STANDS_ALONE.test(opened.name)) {
          return done({ at: opened.at, message: `<${opened.name}> is never closed — write <${opened.name} />` });
        }
        return done({ at: i, message: `</${close[1]}> closes <${opened.name}>, which wants </${opened.name}>` });
      }
      tags.push([i, i + close[0].length]);
      i += close[0].length;
      continue;
    }
    OPEN_TAG.lastIndex = i;
    const opening = OPEN_TAG.exec(markup);
    if (!opening || i + opening[0].length > to) {
      return done({ at: i, message: "a < that starts no tag — write &lt;, or check the tag's attributes are quoted" });
    }
    const amp = BARE_AMP.exec(opening[0]);
    if (amp)
      return done({ at: i + amp.index, message: "a bare & — write &amp;" });
    if (opening[2] !== "/")
      open.push({ name: opening[1], at: i });
    tags.push([i, i + opening[0].length]);
    i += opening[0].length;
  }
  const unclosed = open.at(-1);
  if (unclosed) {
    const alone = STANDS_ALONE.test(unclosed.name) ? ` — write <${unclosed.name} />` : whole;
    return done({ at: unclosed.at, message: `<${unclosed.name}> is never closed${alone}` });
  }
  return done(null);
}
function templateProblem(text) {
  const template = text.replace(/\r\n?/g, `
`);
  if (tidyTemplate(template).length > MAX_TEMPLATE_CHARS) {
    return `The template is too long: ${tidyTemplate(template).length.toLocaleString("en-US")} characters, and at most ${MAX_TEMPLATE_CHARS.toLocaleString("en-US")} fit`;
  }
  const said = ({ at, message }) => `Line ${template.slice(0, at).split(`
`).length}: ${message}`;
  const parsed = parse(template);
  if (parsed.problem)
    return said(parsed.problem);
  const { markup } = parsed;
  const page = checkMarkup(markup, [0, markup.length], null);
  if (page.problem)
    return said(page.problem);
  for (const section of parsed.sections) {
    const inside = checkMarkup(markup, section.inner, section.name);
    if (inside.problem)
      return said(inside.problem);
  }
  for (const value of parsed.markupValues) {
    if (page.tags.some(([start, end]) => value.at > start && value.at < end)) {
      return said({ at: value.at, message: `${tag(value.name)} holds markup, so it cannot sit inside a tag` });
    }
  }
  const attachment = /<ri:attachment\b/.exec(markup);
  if (attachment) {
    return said({ at: attachment.index, message: 'a template cannot show an attachment — show an image by its url, with <ri:url ri:value="…" />' });
  }
  return null;
}

// plugins/confluence/src/server/storage.ts
var {
  BLOCK_START,
  HR,
  INLINE,
  TABLE_DIVIDER,
  TASK_ITEM,
  imageTagAttrs,
  listLine,
  listRun,
  safeUrl,
  spanStyle,
  spanStyleDeclarations
} = markdownSyntax;
function codeMacro(code, language) {
  const lang = language && /^[\w#+.-]+$/.test(language) ? `<ac:parameter ac:name="language">${language}</ac:parameter>` : "";
  const cdata = code.replaceAll("]]>", "]]]]><![CDATA[>");
  return `<ac:structured-macro ac:name="code" ac:schema-version="1">${lang}<ac:plain-text-body><![CDATA[${cdata}]]></ac:plain-text-body></ac:structured-macro>`;
}
function link(href, text) {
  return `<a href="${escapeXml(href)}">${text}</a>`;
}
function image(src, alt, snippet) {
  const url = src === undefined ? null : safeUrl(src);
  if (!url)
    return escapeXml(snippet);
  const altAttr = alt ? ` ac:alt="${escapeXml(alt)}"` : "";
  if (/^https?:\/\//i.test(url))
    return `<ac:image${altAttr}><ri:url ri:value="${escapeXml(url)}" /></ac:image>`;
  const stored = storedImageName(url);
  if (stored)
    return `<ac:image${altAttr}><ri:attachment ri:filename="${escapeXml(stored)}" /></ac:image>`;
  return `<em>${escapeXml(alt || "image")}</em>`;
}
function attachmentNames(body) {
  const names = new Set;
  for (const m of body.matchAll(/<ri:attachment ri:filename="([^"]+)" \/>/g))
    names.add(m[1]);
  return [...names];
}
function renameAttachments(body, names) {
  return body.replace(/<ri:attachment ri:filename="([^"]+)" \/>/g, (tag, name) => {
    const attached = names.get(name);
    return attached === undefined || attached === name ? tag : `<ri:attachment ri:filename="${escapeXml(attached)}" />`;
  });
}
function testLink(url, name) {
  const { label, href, title } = renderTestInEditor.render(url, name);
  return href ? `<a href="${escapeXml(href)}" title="${escapeXml(title)}">${escapeXml(label)}</a>` : null;
}
function renderInlineStorage(input, links = true) {
  let out = "";
  let rest = input;
  while (rest.length > 0) {
    const m = INLINE.exec(rest);
    if (!m) {
      out += escapeXml(rest);
      break;
    }
    out += escapeXml(rest.slice(0, m.index));
    const g = m.groups;
    let used = m[0].length;
    if (g.code !== undefined) {
      out += `<code>${escapeXml(g.code)}</code>`;
    } else if (g.angle !== undefined) {
      out += links ? link(g.angle, escapeXml(g.angle)) : escapeXml(m[0]);
    } else if (g.web !== undefined) {
      const len = webLinkEnd(g.web);
      used = len || g.web.length;
      const url = g.web.slice(0, used);
      out += links && len > 0 ? link(url, escapeXml(url)) : escapeXml(url);
    } else if (g.bold !== undefined) {
      out += `<strong>${renderInlineStorage(g.bold, links)}</strong>`;
    } else if (g.star !== undefined) {
      out += `<em>${renderInlineStorage(g.star, links)}</em>`;
    } else if (g.under !== undefined) {
      out += `<em>${renderInlineStorage(g.under, links)}</em>`;
    } else if (g.strike !== undefined) {
      out += `<del>${renderInlineStorage(g.strike, links)}</del>`;
    } else if (g.colored !== undefined) {
      const decls = spanStyleDeclarations(spanStyle(g.style));
      const inner = renderInlineStorage(g.colored, links);
      out += decls.length > 0 ? `<span style="${decls.map((d) => `${d};`).join(" ")}">${inner}</span>` : inner;
    } else if (g.src !== undefined) {
      out += image(g.src, g.alt ?? "", m[0]);
    } else if (g.tag !== undefined) {
      const a = imageTagAttrs(g.tag);
      out += image(a.src, a.alt ?? "", m[0]);
    } else if (g.test !== undefined) {
      out += testLink(g.test, g.testname) ?? escapeXml(m[0]);
    } else {
      const href = safeUrl(g.href);
      out += href ? link(href, renderInlineStorage(g.text, false)) : renderInlineStorage(g.text, links);
    }
    rest = rest.slice(m.index + used);
  }
  return out;
}
function tableCells(line) {
  let text = line.trim();
  if (text.startsWith("|"))
    text = text.slice(1);
  if (text.endsWith("|"))
    text = text.slice(0, -1);
  return text.split("|").map((c) => c.trim());
}
function renderMarkdownStorage(src, headingShift = 0) {
  return renderBlocks(src.replaceAll(`\r
`, `
`).split(`
`), headingShift);
}
function renderBlocks(lines, shift) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w#+.-]*)/);
    if (fence) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i]))
        buf.push(lines[i++]);
      i++;
      out.push(codeMacro(buf.join(`
`), fence[1] || undefined));
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = Math.min(6, h[1].length + shift);
      out.push(`<h${level}>${renderInlineStorage(h[2])}</h${level}>`);
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }
    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i]))
        buf.push(lines[i++].replace(/^\s*> ?/, ""));
      out.push(`<blockquote>${renderBlocks(buf, shift)}</blockquote>`);
      continue;
    }
    if (listLine(line)) {
      const run = listRun(lines, i, (l) => l);
      const renderList = (list) => {
        const tag = list.ordered ? "ol" : "ul";
        const items = list.items.map((item) => {
          const task = list.ordered ? null : item.line.content.match(TASK_ITEM);
          const text = task ? `${task[1] === " " ? "☐" : "☑"} ${renderInlineStorage(task[2])}` : renderInlineStorage(item.line.content);
          return `<li>${text}${item.lists.map(renderList).join("")}</li>`;
        });
        return `<${tag}>${items.join("")}</${tag}>`;
      };
      out.push(...run.lists.map(renderList));
      i = run.end;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && TABLE_DIVIDER.test(lines[i + 1])) {
      const headers = tableCells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "")
        rows.push(tableCells(lines[i++]));
      const head = `<tr>${headers.map((c) => `<th>${renderInlineStorage(c)}</th>`).join("")}</tr>`;
      const body = rows.map((r) => `<tr>${r.map((c) => `<td>${renderInlineStorage(c)}</td>`).join("")}</tr>`);
      out.push(`<table><tbody>${head}${body.join("")}</tbody></table>`);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() !== "" && !BLOCK_START.test(lines[i]))
      buf.push(lines[i++]);
    if (buf.length === 0)
      buf.push(lines[i++]);
    out.push(`<p>${buf.map((l) => renderInlineStorage(l)).join("<br />")}</p>`);
  }
  return out.join("");
}
function isPublished(status) {
  return status === "published" || status === "implemented";
}
function scenariosInScope(feature, scope) {
  return scope === "published" ? feature.scenarios.filter((s) => isPublished(s.status)) : feature.scenarios;
}
function numberAnchor(n) {
  const name = `S${n}`;
  return `<ac:structured-macro ac:name="anchor" ac:schema-version="1"><ac:parameter ac:name="">${name}</ac:parameter></ac:structured-macro>` + `<ac:link ac:anchor="${name}"><ac:plain-text-link-body><![CDATA[${name}]]></ac:plain-text-link-body></ac:link>`;
}
var POLARITY = {
  positive: { polarity: "Positive", polarityColour: "rgb(0,135,90)" },
  negative: { polarity: "Negative", polarityColour: "rgb(222,53,11)" }
};
function scenarioView(s, number) {
  return {
    number: number === null ? "" : numberAnchor(number),
    name: escapeXml(s.name),
    body: s.body.trim() ? renderMarkdownStorage(s.body, 2) : "",
    status: escapeXml(s.status),
    version: String(s.version),
    hasTests: s.tests.length > 0,
    tests: s.tests.map((t) => {
      const ref = parseTestRef(t);
      return { test: testLink(ref.url, ref.name) ?? escapeXml(t) };
    })
  };
}
function jiraTickets(feature) {
  return (feature.links ?? []).filter((l) => l.program.trim().toLowerCase() === "jira").map((l) => {
    const href = safeUrl(l.url);
    return href ? link(href, escapeXml(l.ticket)) : escapeXml(l.ticket);
  }).join(", ");
}
function featureView(feature, scope, polarity = false) {
  const inScope = scenariosInScope(feature, scope);
  const numbers = scenarioNumbers(feature.scenarios);
  const view = (s) => scenarioView(s, numbers[feature.scenarios.indexOf(s)] ?? null);
  const scenarios = inScope.map(view);
  const groups = [];
  if (!polarity) {
    if (scenarios.length > 0)
      groups.push({ polarity: "", polarityColour: "", scenarios });
  } else {
    for (const negative of [false, true]) {
      const held = inScope.filter((s) => !!s.negative === negative).map(view);
      if (held.length > 0)
        groups.push({ ...POLARITY[negative ? "negative" : "positive"], scenarios: held });
    }
  }
  return {
    jira: jiraTickets(feature),
    feature: escapeXml(feature.name.trim()),
    description: feature.description.trim() ? renderMarkdownStorage(feature.description, 1) : "",
    noScenarios: scope === "published" ? "No published scenarios yet." : "No scenarios yet.",
    scenarios,
    groups
  };
}
function renderFeatureStorage(feature, scope, { polarity = false, template = DEFAULT_CONFLUENCE_TEMPLATE } = {}) {
  return renderTemplate(template, featureView(feature, scope, polarity));
}

// plugins/confluence/src/server/templateFile.ts
import { rm } from "node:fs/promises";
import { join } from "node:path";
var CONFLUENCE_TEMPLATE_FILE = ".specdriven/confluence-page-template.xhtml";
async function readConfluenceTemplate(dataDir) {
  const text = await readTextFile(join(dataDir, CONFLUENCE_TEMPLATE_FILE));
  if (isDefaultTemplate(text)) {
    return { file: CONFLUENCE_TEMPLATE_FILE, template: DEFAULT_CONFLUENCE_TEMPLATE, isDefault: true };
  }
  const template = tidyTemplate(text);
  const problem = templateProblem(template);
  return { file: CONFLUENCE_TEMPLATE_FILE, template, isDefault: false, ...problem ? { problem } : {} };
}
async function writeConfluenceTemplate(dataDir, text) {
  const path = join(dataDir, CONFLUENCE_TEMPLATE_FILE);
  if (isDefaultTemplate(text)) {
    await rm(path, { force: true });
  } else {
    const template = tidyTemplate(text);
    const problem = templateProblem(template);
    if (problem)
      throw new Error(problem);
    await writeTextFile(path, `${template}
`);
  }
  return readConfluenceTemplate(dataDir);
}
async function publishTemplate(dataDir) {
  const { template, problem } = await readConfluenceTemplate(dataDir);
  if (!problem)
    return { template };
  return {
    error: `The page template (${CONFLUENCE_TEMPLATE_FILE}) has a problem — ${problem}. Fix it in Settings → Confluence, or reset it to the default there.`
  };
}

// plugins/confluence/src/server/tokens.ts
var CONFLUENCE_TOKENS = {
  name: "confluence",
  file: "confluence-tokens.json",
  same: sameConfluenceBase
};
var confluence2 = siteTokens(CONFLUENCE_TOKENS);
var createConfluenceFileBackend = confluence2.fileBackend;
var setConfluenceTokenBackend = confluence2.setBackend;
var listConfluenceTokens = confluence2.list;
var confluenceToken = confluence2.token;
var saveConfluenceToken = confluence2.save;
var clearConfluenceToken = confluence2.clear;

// plugins/confluence/src/server/publish.ts
var log2 = getLogger("confluence");
var postPublish = (settings) => async (dir, req, params) => {
  const body = await req.json().catch(() => ({}));
  const scope = body.scope ?? "all";
  const force = body.force === true;
  if (!isPublishScope(scope))
    return json({ error: "scope must be all or published" }, 400);
  const parentUrl = typeof body.parentUrl === "string" ? body.parentUrl.trim() : "";
  const ref = parseConfluencePageUrl(parentUrl);
  if (!ref) {
    return json({ error: "Paste the parent page's url, like https://wiki.acme.com/spaces/ABC/pages/99999/Parent" }, 400);
  }
  const record = await confluenceToken(ref.base);
  if (!record) {
    return json({ error: `No Confluence token for ${ref.base} — add one in Settings → Confluence` }, 401);
  }
  const view = await readFeatureView(dir, params.file);
  if (!view)
    return json({ error: "Feature not found" }, 404);
  const feature = view.parsed;
  const title = (feature.name.trim() || titleFromFileName(params.file)).slice(0, 255);
  const linked = feature.confluence;
  const existingPageId = linked && /^\d+$/.test(linked.ticket) && onConfluenceBase(linked.url, ref.base) ? linked.ticket : undefined;
  const lastVersion = existingPageId !== undefined && feature.confluencePage?.id === existingPageId ? feature.confluencePage.version : undefined;
  const polarity = await scenarioPolarityOn();
  const layout = await publishTemplate(dir);
  if ("error" in layout)
    return json({ error: layout.error }, 400);
  const pauseMs = await readPause(settings) * 1000;
  const rendered = renderFeatureStorage(feature, scope, { polarity, template: layout.template });
  const images = await Promise.all(attachmentNames(rendered).map(async (stored) => {
    const bytes = await readImage(dir, stored);
    const name = bytes ? currentImageName(stored, bytes) : stored;
    return { stored, name, mime: imageMime(name), bytes };
  }));
  const xhtml = renameAttachments(rendered, new Map(images.map((i) => [i.stored, i.name])));
  let page;
  try {
    page = await withCallPause(pauseMs, async () => {
      const parent = await resolveParentOnce(ref.base, record.token, ref);
      return publishFeaturePage({
        base: ref.base,
        token: record.token,
        parent,
        title,
        body: xhtml,
        existingPageId,
        lastVersion,
        force
      });
    });
  } catch (e) {
    if (e instanceof ConfluenceConflict)
      return json({ error: e.message, conflict: e.conflict }, 409);
    if (e instanceof ConfluenceError && [400, 403, 404].includes(e.details?.status ?? 0))
      forgetResolvedParent(ref);
    if (e instanceof ConfluenceError)
      return json({ error: e.message, ...e.details ? { details: e.details } : {} }, e.status);
    log2.error("Publishing to Confluence failed", {
      "feature.file": params.file,
      "exception.message": e.message,
      ...e.stack ? { "exception.stacktrace": e.stack } : {}
    });
    return json({ error: e.message }, 502);
  }
  const warnings = [];
  const missing = images.filter((i) => i.bytes === null).map((i) => i.stored);
  if (missing.length > 0)
    warnings.push(`Not stored in the data repo, so not attached: ${missing.join(", ")}`);
  try {
    await withCallPause(pauseMs, () => attachFiles(ref.base, record.token, page.id, images.flatMap((i) => i.bytes ? [{ name: i.name, mime: i.mime, bytes: i.bytes }] : [])));
  } catch (e) {
    warnings.push(`The page's images were not attached: ${e.message}`);
  }
  const result = { id: page.id, url: page.url, created: page.created, version: page.version, title, parentUrl };
  const link = { program: CONFLUENCE_PROGRAM, ticket: page.id, url: page.url };
  const warned = () => warnings.length > 0 ? { warning: warnings.join(" ") } : {};
  const recorded = () => saveConfluencePage(dir, params.file, { id: page.id, version: page.version, parentUrl });
  try {
    if (linked && linked.ticket === link.ticket && linked.url === link.url) {
      return json({ ...await recorded(), ...result, ...warned(), message: "page link unchanged" });
    }
    const next = { ...feature, confluence: link };
    const saved = await saveFeature(dir, params.file, serializeFeature(next));
    return json({ ...saved, ...await recorded(), ...result, ...warned() });
  } catch (e) {
    warnings.push(`The page link was not saved: ${e.message}`);
    return json({ ...view, ...result, ...warned() });
  }
};
var getTemplate = async (dir) => {
  return json(await readConfluenceTemplate(dir));
};
var putTemplate = async (dir, req) => {
  const body = await req.json().catch(() => null);
  if (typeof body?.template !== "string")
    return json({ error: "template is required" }, 400);
  try {
    return json(await writeConfluenceTemplate(dir, body.template));
  } catch (e) {
    return json({ error: e.message }, 400);
  }
};
var getFolder = async (dir, _req, params) => {
  const prefix = `${params.path.replace(/\/+$/, "")}/`;
  const listed = (await listFeatures(dir)).filter((f) => f.fileName.startsWith(prefix));
  const features = await Promise.all(listed.map(async (f) => {
    const parsed = (await readFeatureView(dir, f.fileName))?.parsed;
    return {
      file: f.fileName,
      name: f.name,
      ...parsed?.confluence ? { linkedUrl: parsed.confluence.url } : {},
      ...parsed?.confluencePage?.parentUrl ? { parentUrl: parsed.confluencePage.parentUrl } : {}
    };
  }));
  return json({ features });
};
async function featurePageFile(dir, file, scope, polarity, template) {
  const view = await readFeatureView(dir, file);
  if (!view)
    return null;
  const feature = view.parsed;
  const title = feature.name.trim() || titleFromFileName(file);
  const rendered = renderFeatureStorage(feature, scope, { polarity, template });
  const urls = new Map;
  for (const stored of attachmentNames(rendered)) {
    const bytes = await readImage(dir, stored);
    urls.set(stored, bytes ? dataUrl(imageMime(stored), bytes) : null);
  }
  const html = featureHtmlFile(title, storageToHtml(rendered, (name) => urls.get(name) ?? null));
  const missing = [...urls].flatMap(([name, url]) => url === null ? [name] : []);
  return { page: { name: publishFileName(file), html }, missing };
}
function download(bytes, name, warnings) {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return new Response(bytes, {
    headers: {
      "content-type": "application/octet-stream",
      "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; sandbox",
      "x-content-type-options": "nosniff",
      ...warnings.length > 0 ? { [PUBLISH_WARNING_HEADER]: encodeURIComponent(warnings.join(" ")) } : {}
    }
  });
}
var missingImages = (names) => `Not stored in the data repo, so not shown: ${names.join(", ")}`;
var postPublishFile = async (dir, req, params) => {
  const body = await req.json().catch(() => ({}));
  const scope = body.scope ?? "all";
  if (!isPublishScope(scope))
    return json({ error: "scope must be all or published" }, 400);
  const layout = await publishTemplate(dir);
  if ("error" in layout)
    return json({ error: layout.error }, 400);
  const polarity = await scenarioPolarityOn();
  const made = await featurePageFile(dir, params.file, scope, polarity, layout.template);
  if (!made)
    return json({ error: "Feature not found" }, 404);
  const warnings = made.missing.length > 0 ? [missingImages(made.missing)] : [];
  return download(new TextEncoder().encode(made.page.html), made.page.name, warnings);
};
var postPublishFolderFile = async (dir, req, params) => {
  const body = await req.json().catch(() => ({}));
  const scope = body.scope ?? "all";
  if (!isPublishScope(scope))
    return json({ error: "scope must be all or published" }, 400);
  if (body.files !== undefined && !(Array.isArray(body.files) && body.files.every((f) => typeof f === "string"))) {
    return json({ error: "files must be a list of feature files" }, 400);
  }
  const folder = params.path.replace(/\/+$/, "");
  const prefix = `${folder}/`;
  const wanted = body.files === undefined ? null : new Set(body.files);
  const listed = (await listFeatures(dir)).filter((f) => f.fileName.startsWith(prefix) && (wanted === null || wanted.has(f.fileName)));
  if (listed.length === 0)
    return json({ error: "No features to publish in this folder" }, 400);
  const layout = await publishTemplate(dir);
  if ("error" in layout)
    return json({ error: layout.error }, 400);
  const polarity = await scenarioPolarityOn();
  const entries = [];
  const missing = [];
  for (const f of listed) {
    const made = await featurePageFile(dir, f.fileName, scope, polarity, layout.template);
    if (!made)
      continue;
    const within = f.fileName.slice(prefix.length).split("/").slice(0, -1);
    entries.push({ path: [...within, made.page.name].join("/"), data: new TextEncoder().encode(made.page.html) });
    for (const name of made.missing)
      if (!missing.includes(name))
        missing.push(name);
  }
  const name = `${folder.split("/").pop() || "features"}-confluence.zip`;
  const zip = zipEntries(entries);
  return download(zip, name, missing.length > 0 ? [missingImages(missing)] : []);
};

// plugins/confluence/src/host.ts
var unlessHosted = (handler) => (req, params) => isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);
var getTokens = async () => json({ tokens: await listConfluenceTokens() });
var postToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.token !== "string" || !body.token.trim() || body.token.length > 1024) {
    return json({ error: "Paste a Confluence personal access token" }, 400);
  }
  const base = typeof body.base === "string" ? normalizeConfluenceBase(body.base) : null;
  if (!base) {
    return json({ error: "Enter the wiki's url, like https://wiki.acme.com or https://acme.com/wiki" }, 400);
  }
  try {
    const { user } = await validateToken(base, body.token.trim());
    await saveConfluenceToken({ base, token: body.token.trim(), user });
    return json({ base, user });
  } catch (e) {
    return json({ error: e.message }, 400);
  }
};
var deleteToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.base !== "string" || !body.base.trim())
    return json({ error: "base is required" }, 400);
  await clearConfluenceToken(body.base);
  return json({ tokens: await listConfluenceTokens() });
};
var getPause = (settings) => async () => json({ pauseSeconds: await readPause(settings) });
var putPause = (settings) => async (req) => {
  const body = await req.json().catch(() => ({}));
  if (!isPauseSeconds(body.pauseSeconds)) {
    return json({ error: `The pause is a number of seconds from 0 to ${MAX_PAUSE_SECONDS}` }, 400);
  }
  await savePause(settings, body.pauseSeconds);
  return json({ pauseSeconds: await readPause(settings) });
};
var wikiReader = {
  sites: async () => (await listConfluenceTokens()).map(({ base }) => ({ base })),
  async read({ url, base }) {
    const ref = parseConfluencePageUrl(url);
    if (!ref)
      throw new ConfluenceError("Not a Confluence page url", 400);
    const record = await confluenceToken(base);
    if (!record)
      throw new ConfluenceError(`No Confluence token for ${base} — add one in Settings → Confluence.`, 401);
    const { id } = await resolveParent(base, record.token, ref);
    const page = await getPageBody(base, record.token, id);
    return { url: page.url, title: page.title, text: htmlToMarkdown(page.html) };
  }
};
var plugin = {
  name: "confluence",
  inject: ["routes", "data", "importReaders"],
  async apply(ctx, { settings }) {
    const routes = ctx.need("routes");
    const data = ctx.need("data");
    for (const [method, pattern, handler] of [
      ["GET", "/api/confluence/tokens", getTokens],
      ["POST", "/api/confluence/tokens", postToken],
      ["DELETE", "/api/confluence/tokens", deleteToken],
      ["GET", "/api/confluence/pause", getPause(settings)],
      ["PUT", "/api/confluence/pause", putPause(settings)],
      ["GET", "/api/confluence/template", data.withDir(getTemplate)],
      ["PUT", "/api/confluence/template", data.withDir(putTemplate)],
      ["POST", "/api/features/:file/confluence", data.withDir(postPublish(settings))],
      ["POST", "/api/features/:file/confluence/file", data.withDir(postPublishFile)],
      ["GET", "/api/folders/:path/confluence", data.withDir(getFolder)],
      ["POST", "/api/folders/:path/confluence/file", data.withDir(postPublishFolderFile)]
    ]) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
    if (!isHostedMode() && !isDemoMode()) {
      ctx.effect(() => ctx.need("importReaders").add("wiki", wikiReader));
    }
    await settings.adopt([PAUSE_KEY]).catch((e) => {
      getLogger("confluence").warn("The pause between calls could not be taken over", { "exception.message": e.message });
    });
  }
};
var host_default2 = plugin;
export {
  host_default2 as default
};

//# debugId=4F71C7FD6B204BF364756E2164756E21
//# sourceMappingURL=host.js.map
