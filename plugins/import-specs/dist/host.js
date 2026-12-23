// specdriven-shim:@specdriven/host
var m = globalThis.__specdriven?.modules?.["@specdriven/host"];
if (!m)
  throw new Error("SpecDriven did not publish @specdriven/host for plugins");
var host_default = m.default ?? m;
var A = m.A;
var AgentError = m.AgentError;
var AiError = m.AiError;
var AiModelError = m.AiModelError;
var BODY_EXCERPT_CHARS = m.BODY_EXCERPT_CHARS;
var CONFLUENCE_PROGRAM = m.CONFLUENCE_PROGRAM;
var EFFORT_LEVELS = m.EFFORT_LEVELS;
var HOSTED_REFUSAL = m.HOSTED_REFUSAL;
var MAX_FEATURE_TICKETS = m.MAX_FEATURE_TICKETS;
var MAX_PAUSE_SECONDS = m.MAX_PAUSE_SECONDS;
var QTEST_PROGRAM = m.QTEST_PROGRAM;
var agentConnection = m.agentConnection;
var agentOfConnection = m.agentOfConnection;
var agentPick = m.agentPick;
var agents = m.agents;
var ahaRecordUrl = m.ahaRecordUrl;
var ai = m.ai;
var bodyExcerpt = m.bodyExcerpt;
var cleanSpecName = m.cleanSpecName;
var commitAndPush = m.commitAndPush;
var createFeature = m.createFeature;
var createFileDoc = m.createFileDoc;
var currentImageName = m.currentImageName;
var dedupeTicketLinks = m.dedupeTicketLinks;
var endpointConnection = m.endpointConnection;
var escapeXml = m.escapeXml;
var failureAttributes = m.failureAttributes;
var fileDocDirRel = m.fileDocDirRel;
var fileExists = m.fileExists;
var formatExternalLink = m.formatExternalLink;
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
var listFeatures = m.listFeatures;
var listFileDocs = m.listFileDocs;
var loadFileDoc = m.loadFileDoc;
var markdownSyntax = m.markdownSyntax;
var moduleIdFromUrl = m.moduleIdFromUrl;
var moduleWebUrl = m.moduleWebUrl;
var newFileDoc = m.newFileDoc;
var normalizeAhaBase = m.normalizeAhaBase;
var normalizeConfluenceBase = m.normalizeConfluenceBase;
var normalizeEffort = m.normalizeEffort;
var normalizeJiraBase = m.normalizeJiraBase;
var normalizeModel = m.normalizeModel;
var normalizePermissionMode = m.normalizePermissionMode;
var normalizeQtestBase = m.normalizeQtestBase;
var onConfluenceBase = m.onConfluenceBase;
var onQtestBase = m.onQtestBase;
var parseAhaRecordUrl = m.parseAhaRecordUrl;
var parseAhaRef = m.parseAhaRef;
var parseConfluencePageUrl = m.parseConfluencePageUrl;
var parseJiraIssueUrl = m.parseJiraIssueUrl;
var parseModuleUrl = m.parseModuleUrl;
var parseTestRef = m.parseTestRef;
var pauseBefore = m.pauseBefore;
var pluginGate = m.pluginGate;
var readFeatureView = m.readFeatureView;
var readImage = m.readImage;
var readTextFile = m.readTextFile;
var removeAndPush = m.removeAndPush;
var removeFileDoc = m.removeFileDoc;
var renderTestInEditor = m.renderTestInEditor;
var requirementWebUrl = m.requirementWebUrl;
var run = m.run;
var sameAhaBase = m.sameAhaBase;
var sameConfluenceBase = m.sameConfluenceBase;
var sameJiraBase = m.sameJiraBase;
var sameQtestBase = m.sameQtestBase;
var saveConfluencePage = m.saveConfluencePage;
var saveFeature = m.saveFeature;
var saveFileDoc = m.saveFileDoc;
var saveQtestModule = m.saveQtestModule;
var saveResourceLinks = m.saveResourceLinks;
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
var withSpan = m.withSpan;
var writeTextFile = m.writeTextFile;
var zipEntries = m.zipEntries;

// plugins/import-specs/src/server/aha.ts
class AhaError extends Error {
  status;
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
async function ahaRequest(base, path, key) {
  let res;
  try {
    res = await fetch(`${base}/api/v1${path}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "SpecDriven",
        Authorization: `Bearer ${key}`
      },
      redirect: "manual"
    });
  } catch (e) {
    throw new AhaError(`Could not reach Aha! at ${base}: ${e.message}`, 502);
  }
  if (res.status >= 300 && res.status < 400) {
    throw new AhaError("Aha! redirected the request — check the site url, and that the key is an API key", 401);
  }
  if (!res.ok)
    throw await describeFailure(res);
  return res;
}
async function aha(base, path, key) {
  const res = await ahaRequest(base, path, key);
  try {
    return await res.json();
  } catch {
    throw new AhaError("Aha! answered with something that is not JSON — check the site url", 502);
  }
}
async function describeFailure(res) {
  const body = await res.json().catch(() => null);
  const detail = [body?.error, body?.message].find((d) => typeof d === "string" && d.length > 0);
  if (res.status === 401) {
    return new AhaError("Aha! rejected the API key; save a new one in Settings → Import specs.", 401);
  }
  if (res.status === 403) {
    return new AhaError(`Aha! refused the request — the key cannot see this record${detail ? `: ${detail}` : ""}`, 403);
  }
  if (res.status === 404) {
    return new AhaError("Aha! has no such record, or the key cannot see it.", 404);
  }
  if (res.status === 429) {
    return new AhaError("Aha! is rate-limiting this key; try again in a minute.", 429);
  }
  return new AhaError(`Aha! answered HTTP ${res.status}${detail ? `: ${detail}` : ""}`, 502);
}
function requirementInfo(base, raw, fallbackRef) {
  const referenceNum = raw.reference_num ?? fallbackRef;
  return {
    referenceNum,
    name: raw.name ?? "",
    description: raw.description?.body ?? "",
    url: raw.url ?? ahaRecordUrl(base, "requirement", referenceNum)
  };
}
async function validateAhaKey(base, key) {
  const refused = new AhaError("Aha! did not accept this API key — check it, and the site url", 401);
  let me;
  try {
    me = await aha(base, "/me", key);
  } catch (e) {
    throw e instanceof AhaError && e.status === 401 ? refused : e;
  }
  const user = me?.user?.name?.trim() || me?.user?.email?.trim();
  if (!user)
    throw refused;
  return { user };
}
async function getAhaFeature(base, key, ref) {
  const { feature } = await aha(base, `/features/${encodeURIComponent(ref)}?fields=*`, key);
  if (!feature || typeof feature !== "object") {
    throw new AhaError("Aha! answered without a feature — check the url", 502);
  }
  const referenceNum = feature.reference_num ?? ref;
  let requirements = (feature.requirements ?? []).map((r, i) => requirementInfo(base, r, `${referenceNum}-${i + 1}`));
  if (requirements.some((r, i) => (feature.requirements?.[i]?.description ?? null) === null)) {
    requirements = await getAhaRequirements(base, key, referenceNum);
  }
  return {
    referenceNum,
    name: feature.name ?? referenceNum,
    description: feature.description?.body ?? "",
    url: feature.url ?? ahaRecordUrl(base, "feature", referenceNum),
    status: feature.workflow_status?.name ?? "",
    release: feature.release?.name ?? "",
    requirements
  };
}
async function getAhaRequirements(base, key, ref) {
  const out = [];
  for (let page = 1;page <= 20; page++) {
    const answer = await aha(base, `/features/${encodeURIComponent(ref)}/requirements?fields=*&per_page=200&page=${page}`, key);
    for (const raw of answer.requirements ?? [])
      out.push(requirementInfo(base, raw, `${ref}-${out.length + 1}`));
    if ((answer.pagination?.total_pages ?? 1) <= page)
      break;
  }
  return out;
}

// plugins/import-specs/src/server/ahaImport.ts
function isAhaImportScope(value) {
  return value === "requirements" || value === "description";
}
var TICKET_LINE_RE = /^\s{0,3}\[[^\[\]:\n]+:[^\[\]\n]+\]\(https?:\/\/[^\s()]+\)\s*$/;
function featureNameFromAha(name, fallback) {
  const clean = name.replace(/\s+/g, " ").replace(/\s*\/\s*/g, " - ").trim().slice(0, 200).trim();
  return clean || fallback;
}
function scenarioNameFromAha(name, fallback) {
  const clean = name.replace(/\s+/g, " ").trim().replace(/^S[1-9]\d*:\s+/, "").replace(/\s+@?v[1-9]\d*(?:\s+\[\w+\])?$/, "").trim().slice(0, 200).trim();
  return clean || fallback;
}
function descriptionMarkdown(html) {
  return htmlToMarkdown(html).split(`
`).map((line) => {
    if (TICKET_LINE_RE.test(line))
      return `\\${line.trimStart()}`;
    if (/^###\s+Tests\s*$/i.test(line))
      return `#${line}`;
    return line;
  }).join(`
`).trim();
}
function importLine(feature) {
  const facts = [feature.status.trim(), feature.release.trim() ? `release "${feature.release.trim()}"` : ""].filter(Boolean);
  return `_Imported from Aha! [${feature.referenceNum}](${feature.url})${facts.length ? ` — ${facts.join(", ")}` : ""}._`;
}
function planAhaImport(feature, scope) {
  const name = featureNameFromAha(feature.name, feature.referenceNum);
  const parts = [`# ${name}`, importLine(feature)];
  const description = descriptionMarkdown(feature.description);
  if (description)
    parts.push(description);
  const scenarioLinks = [];
  if (scope === "requirements") {
    const taken = new Set;
    feature.requirements.forEach((req, i) => {
      let heading = scenarioNameFromAha(req.name, `Requirement ${req.referenceNum || i + 1}`);
      for (let n = 2;taken.has(heading.toLowerCase()); n++)
        heading = `${heading.replace(/ \(\d+\)$/, "")} (${n})`;
      taken.add(heading.toLowerCase());
      parts.push(`## ${heading} @v1 [proposed]`);
      const body = descriptionMarkdown(req.description);
      if (body)
        parts.push(body);
      scenarioLinks.push({ name: heading, version: 1, link: { url: req.url, title: req.referenceNum } });
    });
  }
  return {
    name,
    text: parts.join(`

`) + `
`,
    featureLink: { url: feature.url, title: feature.referenceNum },
    scenarioLinks
  };
}

// plugins/import-specs/src/ids.ts
var AHA_IMPORT_KEY = "ahaImport";

// plugins/import-specs/src/server/ahaTokens.ts
var AHA_TOKENS = { name: "aha", file: "aha-tokens.json", same: sameAhaBase };
var aha2 = siteTokens(AHA_TOKENS);
var ahaTokenPath = aha2.path;
var createAhaFileBackend = aha2.fileBackend;
var setAhaTokenBackend = aha2.setBackend;
var listAhaTokens = aha2.list;
var ahaToken = aha2.token;
var saveAhaToken = aha2.save;
var clearAhaToken = aha2.clear;

// plugins/import-specs/src/server/ahaRoutes.ts
var AHA_IMPORT_OFF = "Import from Aha! is off; switch it on in Settings → Import specs.";
async function ahaImportOn(settings) {
  return (await settings.read())[AHA_IMPORT_KEY] === true;
}
var getAhaTokens = async () => json({ tokens: await listAhaTokens() });
var postAhaToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.token !== "string" || !body.token.trim() || body.token.length > 1024) {
    return json({ error: "Paste an Aha! API key" }, 400);
  }
  const base = typeof body.base === "string" ? normalizeAhaBase(body.base) : null;
  if (!base) {
    return json({ error: "Enter the Aha! site's url, like https://acme.aha.io" }, 400);
  }
  try {
    const { user } = await validateAhaKey(base, body.token.trim());
    await saveAhaToken({ base, token: body.token.trim(), user });
    return json({ base, user });
  } catch (e) {
    return json({ error: e.message }, 400);
  }
};
var deleteAhaToken = async (req) => {
  const body = await req.json().catch(() => ({}));
  if (typeof body.base !== "string" || !body.base.trim())
    return json({ error: "base is required" }, 400);
  await clearAhaToken(body.base);
  return json({ tokens: await listAhaTokens() });
};
var postAhaImport = (settings) => async (dir, req) => {
  if (!await ahaImportOn(settings))
    return json({ error: AHA_IMPORT_OFF }, 403);
  const body = await req.json().catch(() => ({}));
  const scope = body.scope ?? "requirements";
  if (!isAhaImportScope(scope))
    return json({ error: "scope must be requirements or description" }, 400);
  const raw = typeof body.url === "string" ? body.url.trim() : "";
  const ref = parseAhaRecordUrl(raw) ?? (typeof body.base === "string" ? parseAhaRef(raw, body.base) : null);
  if (!ref) {
    return json({ error: "Paste an Aha! feature url, like https://acme.aha.io/features/APP-123" }, 400);
  }
  if (ref.kind !== "feature") {
    return json({ error: `Only Aha! features can be imported for now; ${ref.ref} is an ${ref.kind}` }, 400);
  }
  const record = await ahaToken(ref.base);
  if (!record) {
    return json({ error: `No Aha! API key for ${ref.base} — add one in Settings → Import specs` }, 401);
  }
  const folder = typeof body.folder === "string" ? body.folder.trim().replace(/^\/+|\/+$/g, "") : "";
  let ahaFeature;
  try {
    ahaFeature = await getAhaFeature(ref.base, record.token, ref.ref);
  } catch (e) {
    if (e instanceof AhaError)
      return json({ error: e.message }, e.status);
    return json({ error: e.message }, 502);
  }
  const plan = planAhaImport(ahaFeature, scope);
  let fileName;
  try {
    fileName = await createFeature(dir, folder ? `${folder}/${plan.name}` : plan.name, plan.text, (n) => `Import feature from Aha!: ${n} (${ahaFeature.referenceNum})`);
  } catch (e) {
    const message = e.message;
    const exists = message.match(/^Feature file already exists: (.+)$/);
    if (exists)
      return json({ error: `Already imported as ${exists[1]} — open it instead.`, fileName: exists[1] }, 409);
    return json({ error: message }, 400);
  }
  const warnings = [];
  try {
    await saveResourceLinks(dir, fileName, null, "aha", [plan.featureLink]);
    for (const s of plan.scenarioLinks) {
      await saveResourceLinks(dir, fileName, { name: s.name, version: s.version }, "aha", [s.link]);
    }
  } catch (e) {
    warnings.push(`The Aha! links were not saved: ${e.message}`);
  }
  await switchOnAhaLinks();
  return json({
    fileName,
    title: plan.name,
    url: ahaFeature.url,
    reference: ahaFeature.referenceNum,
    scenarios: plan.scenarioLinks.length,
    ahaLinks: true,
    ...warnings.length > 0 ? { warning: warnings.join(" ") } : {}
  }, 201);
};

// plugins/import-specs/src/server/sources.ts
var MAX_JIRA_SOURCES = 5;
var MAX_WIKI_SOURCES = 5;
var MAX_SCENARIOS = 15;
function classifyWith(readers) {
  return (url) => {
    const trimmed = url.trim();
    const issue = readers.parseJiraIssueUrl(trimmed);
    if (issue)
      return { kind: "jira", url: trimmed, base: issue.base, key: issue.key };
    const page = readers.parseConfluencePageUrl(trimmed);
    if (page)
      return { kind: "wiki", url: trimmed, base: page.base, page };
    return null;
  };
}
function sourcesProblem(refs) {
  if (refs.length === 0)
    return "Add at least one Jira issue or Confluence page.";
  if (refs.filter((r) => r.kind === "jira").length > MAX_JIRA_SOURCES) {
    return `At most ${MAX_JIRA_SOURCES} Jira issues can be read at once.`;
  }
  if (refs.filter((r) => r.kind === "wiki").length > MAX_WIKI_SOURCES) {
    return `At most ${MAX_WIKI_SOURCES} Confluence pages can be read at once.`;
  }
  return null;
}
var JIRA_OFF = "Jira is off; turn on the Jira plugin in Settings → Plugins.";
var CONFLUENCE_OFF = "Confluence is off; turn on the Confluence plugin in Settings → Plugins.";

// plugins/import-specs/src/server/propose.ts
class ImportError extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
var classifySource = classifyWith({ parseJiraIssueUrl, parseConfluencePageUrl });
var IMPORT_AGENT_MISSING = "No agent can read the sources — install the Claude or Codex agent plugin";
var IMPORT_TIMEOUT_MS = 180000;
var SOURCE_MAX = 12000;
var TOTAL_MAX = 60000;
function cut(text, max) {
  const trimmed = text.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}
function statusOf(e) {
  const status = e?.status;
  return typeof status === "number" && status >= 400 && status < 600 ? status : undefined;
}
async function readSources(refs, readers = {}) {
  const problem = sourcesProblem(refs);
  if (problem)
    throw new ImportError(400, problem);
  const one = async (ref) => {
    const jira = ref.kind === "jira";
    try {
      const reader = readers[ref.kind];
      if (!reader)
        throw new ImportError(403, jira ? JIRA_OFF : CONFLUENCE_OFF);
      const same = jira ? sameJiraBase : sameConfluenceBase;
      if (!(await reader.sites()).some((site) => same(site.base, ref.base))) {
        const service = jira ? "Jira" : "Confluence";
        throw new ImportError(401, `No ${service} token for ${ref.base} — add one in Settings → ${service}.`);
      }
      const read = await reader.read({ url: ref.url, base: ref.base, key: ref.kind === "jira" ? ref.key : "" });
      return { kind: ref.kind, url: read.url, title: read.title, text: cut(read.text, SOURCE_MAX) };
    } catch (e) {
      if (e instanceof ImportError)
        throw e;
      throw new ImportError(statusOf(e) ?? 502, `${ref.url}: ${e.message}`);
    }
  };
  const texts = await Promise.all(refs.map(one));
  const total = texts.reduce((n, t) => n + t.text.length, 0);
  if (total <= TOTAL_MAX)
    return texts;
  const share = TOTAL_MAX / total;
  return texts.map((t) => ({ ...t, text: cut(t.text, Math.max(200, Math.floor(t.text.length * share))) }));
}
var SYSTEM_PROMPT = "You turn requirements — Jira issues and Confluence pages — into a specification: one feature " + "title and a set of scenarios in the Given/When/Then style. Each scenario has a short name, a " + "sentence or two, naming one behaviour, and a body of markdown bullets: `- Given: …`, `- When: …`, " + "`- Then: …`, with `- and: …` for further conditions or outcomes. Write what the system does for " + "whom, in the present tense, in plain English; never copy ticket boilerplate, never invent what " + "the sources do not say, never use headings, tables, status words or links in a body. Keep each " + "scenario to one behaviour; split a ticket into several when it describes several. Prefer the " + `sources' own words for names. Propose at most ${MAX_SCENARIOS} scenarios in order of importance. ` + "When the sources would justify more, list the names of the rest in `more`, without bodies, and " + "leave `more` empty when they would not. Do not explain, do not ask questions, do not use any tools. " + "Answer with JSON only.";
function proposePrompt(sources, exclude = []) {
  const lines = [];
  sources.forEach((s, i) => {
    const what = s.kind === "jira" ? `Jira issue ${s.title}` : `Confluence page “${s.title}”`;
    lines.push(`### Source ${i + 1}: ${what}`, s.url, "", s.text || "(empty)", "");
  });
  if (exclude.length > 0) {
    lines.push("These scenarios have been proposed already; do not repeat them, propose the next ones:", ...exclude.map((n) => `- ${n}`), "");
  }
  lines.push("Answer with one JSON object: " + '{"title": string, "scenarios": [{"name": string, "body": string, "sources": [string]}], "more": [string]}' + ` — at most ${MAX_SCENARIOS} scenarios, each naming the source keys or page titles it rests on.`);
  return lines.join(`
`);
}
var PROPOSAL_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    scenarios: {
      type: "array",
      maxItems: MAX_SCENARIOS,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          body: { type: "string" },
          sources: { type: "array", items: { type: "string" } }
        },
        required: ["name", "body"]
      }
    },
    more: { type: "array", items: { type: "string" } }
  },
  required: ["title", "scenarios", "more"]
};
var cleanName = cleanSpecName;
function firstJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start)
    return;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return;
  }
}
var strings = (v) => Array.isArray(v) ? v.filter((s) => typeof s === "string" && s.trim() !== "").map((s) => s.trim()) : [];
function proposalFromResult(result) {
  if (result.isError)
    return null;
  const raw = result.structured ?? firstJson(result.text);
  if (!raw || typeof raw !== "object" || typeof raw.title !== "string" || !Array.isArray(raw.scenarios))
    return null;
  const seen = new Set;
  const scenarios = [];
  for (const s of raw.scenarios) {
    if (!s || typeof s.name !== "string" || typeof s.body !== "string")
      continue;
    const name = cleanName(s.name);
    if (!name || seen.has(name.toLowerCase()))
      continue;
    seen.add(name.toLowerCase());
    scenarios.push({ name, body: s.body.trim(), sources: strings(s.sources) });
    if (scenarios.length === MAX_SCENARIOS)
      break;
  }
  const title = cleanName(raw.title);
  if (!title || scenarios.length === 0)
    return null;
  return { title, scenarios, more: strings(raw.more).map(cleanName).filter(Boolean) };
}
var proposing = ai.use({ id: "import.propose", label: "Import from Jira/Wiki" });
async function proposeFeature(sources, cwd, options = {}) {
  const provider = await proposing.resolve(agentPick(options.agent, options.model));
  if (!provider)
    throw new ImportError(503, IMPORT_AGENT_MISSING);
  const who = provider.label;
  try {
    const result = await provider.complete({
      cwd,
      system: SYSTEM_PROMPT,
      prompt: proposePrompt(sources, options.exclude ?? []),
      schema: PROPOSAL_SCHEMA,
      timeoutMs: options.timeoutMs ?? IMPORT_TIMEOUT_MS
    });
    if (result.isError) {
      throw new ImportError(502, `${who} could not read the sources: ${result.text.trim() || "the turn failed"}`);
    }
    const proposal = proposalFromResult(result);
    if (!proposal)
      throw new ImportError(502, `${who} did not answer with a title and scenarios`);
    return { ...proposal, agent: who };
  } catch (e) {
    if (e instanceof ImportError)
      throw e;
    throw new ImportError(502, `${who} could not read the sources: ${e.message}`);
  }
}
function escapeBodyLine(line) {
  if (/^(#|\[test:|\[(?:jira|github|linear|other|qtest|confluence):)/i.test(line))
    return `\\${line}`;
  return line;
}
function sourcesLine(sources) {
  const link = (s) => `[${s.title.replace(/[[\]]/g, "")}](${s.url})`;
  const jira = sources.filter((s) => s.kind === "jira").map(link);
  const wiki = sources.filter((s) => s.kind === "wiki").map(link);
  const parts = [jira.length ? `Jira ${jira.join(", ")}` : "", wiki.length ? `Confluence ${wiki.join(", ")}` : ""].filter(Boolean);
  return parts.length ? `_Imported from ${parts.join(" and ")}._` : "";
}
function ticketLines(sources) {
  const links = [];
  for (const s of sources) {
    if (s.kind !== "jira")
      continue;
    const key = /^[A-Z][A-Z0-9_]*-\d+$/i.test(s.title.trim()) ? s.title.trim().toUpperCase() : parseJiraIssueUrl(s.url)?.key;
    if (key)
      links.push({ program: "Jira", ticket: key, url: s.url });
  }
  return dedupeTicketLinks(links).slice(0, MAX_FEATURE_TICKETS).map(formatExternalLink);
}
function planImportedFeature(title, scenarios, sources) {
  const name = cleanName(title) || "Imported feature";
  const seen = new Map;
  const blocks = scenarios.map((s, i) => {
    let heading = cleanName(s.name) || "Scenario";
    const n = (seen.get(heading.toLowerCase()) ?? 0) + 1;
    seen.set(heading.toLowerCase(), n);
    if (n > 1)
      heading = `${heading} (${n})`;
    const body = s.body.split(`
`).map((l) => escapeBodyLine(l.trimEnd())).join(`
`).trim();
    const from = (s.sources ?? []).filter(Boolean);
    const lines = [`## S${i + 1}: ${heading} @v1 [proposed]`, ""];
    if (body)
      lines.push(body, "");
    if (from.length)
      lines.push(`_From ${from.join(", ")}._`, "");
    return lines.join(`
`);
  });
  const intro = sourcesLine(sources);
  const tickets = ticketLines(sources);
  const text = [`# ${name}`, "", ...tickets.length ? [...tickets, ""] : [], ...intro ? [intro, ""] : [], ...blocks].join(`
`).replace(/\n+$/, `
`);
  return { name, text };
}

// plugins/import-specs/src/server/routes.ts
var postImportPropose = (readers) => async (dir, req) => {
  if (isDemoMode())
    return json({ error: "Importing from Jira or Confluence is off in demo mode" }, 403);
  const body = await req.json().catch(() => ({}));
  const only = body.only === "jira" || body.only === "wiki" ? body.only : undefined;
  const urls = Array.isArray(body.sources) ? body.sources.filter((u) => typeof u === "string") : [];
  if (urls.length === 0)
    return json({ error: "Add at least one Jira issue or Confluence page url" }, 400);
  if (urls.length > MAX_JIRA_SOURCES + MAX_WIKI_SOURCES) {
    return json({ error: `At most ${MAX_JIRA_SOURCES} Jira issues and ${MAX_WIKI_SOURCES} Confluence pages` }, 400);
  }
  const refs = [];
  for (const url of urls) {
    const ref = classifySource(url);
    if (!ref)
      return json({ error: `Not a Jira issue or Confluence page url: ${url}` }, 400);
    if (only && ref.kind !== only) {
      return json({ error: only === "jira" ? `This import takes only Jira issues: ${url}` : `This import takes only Confluence pages: ${url}` }, 400);
    }
    refs.push(ref);
  }
  const needsJira = only === "jira" || refs.some((r) => r.kind === "jira");
  const needsWiki = only === "wiki" || refs.some((r) => r.kind === "wiki");
  const jira = readers.get("jira", pluginGate());
  if (needsJira && !jira)
    return json({ error: JIRA_OFF }, 403);
  const wiki = readers.get("wiki", pluginGate());
  if (needsWiki && !wiki)
    return json({ error: CONFLUENCE_OFF }, 403);
  const exclude = Array.isArray(body.exclude) ? body.exclude.filter((n) => typeof n === "string") : [];
  const agent = typeof body.agent === "string" && body.agent ? body.agent : undefined;
  const model = typeof body.model === "string" ? body.model.trim() : "";
  if (model && !/^(?!-)[\w.:/@[\]-]{1,100}$/.test(model)) {
    return json({ error: `Not a model name: ${model.slice(0, 100)}` }, 400);
  }
  try {
    const sources = await readSources(refs, { jira, wiki });
    const proposal = await proposeFeature(sources, dir, { agent, exclude, ...model ? { model } : {} });
    const links = sources.map((s) => ({ kind: s.kind, url: s.url, title: s.title }));
    return json({ ...proposal, sources: links });
  } catch (e) {
    if (e instanceof ImportError)
      return json({ error: e.message }, e.status);
    return json({ error: e.message }, 502);
  }
};
var getImportSites = (readers) => async () => {
  const gate = pluginGate();
  const sites = {};
  if (isDemoMode())
    return json(sites);
  for (const kind of readers.kinds(gate)) {
    sites[kind] = (await readers.get(kind, gate).sites()).map(({ base }) => ({ base }));
  }
  return json(sites);
};
var postImportCreate = (readers) => async (dir, req) => {
  if (isDemoMode())
    return json({ error: "Importing from Jira or Confluence is off in demo mode" }, 403);
  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title)
    return json({ error: "Give the feature a title" }, 400);
  const scenarios = Array.isArray(body.scenarios) ? body.scenarios.flatMap((s) => s && typeof s.name === "string" && s.name.trim() ? [
    {
      name: s.name,
      body: typeof s.body === "string" ? s.body : "",
      sources: Array.isArray(s.sources) ? s.sources.filter((x) => typeof x === "string") : []
    }
  ] : []) : [];
  if (scenarios.length === 0)
    return json({ error: "Keep at least one scenario" }, 400);
  const sources = Array.isArray(body.sources) ? body.sources.flatMap((s) => s && (s.kind === "jira" || s.kind === "wiki") && typeof s.url === "string" && typeof s.title === "string" ? [{ kind: s.kind, url: s.url, title: s.title }] : []) : [];
  if (sources.some((s) => s.kind === "jira") && !readers.get("jira", pluginGate())) {
    return json({ error: JIRA_OFF }, 403);
  }
  if (sources.some((s) => s.kind === "wiki") && !readers.get("wiki", pluginGate())) {
    return json({ error: CONFLUENCE_OFF }, 403);
  }
  const folder = typeof body.folder === "string" ? body.folder.trim().replace(/^\/+|\/+$/g, "") : "";
  const plan = planImportedFeature(title, scenarios, sources);
  try {
    const fileName = await createFeature(dir, folder ? `${folder}/${plan.name}` : plan.name, plan.text, (n) => `Import feature from Jira/Wiki: ${n}`);
    return json({ fileName, title: plan.name, scenarios: scenarios.length }, 201);
  } catch (e) {
    const message = e.message;
    const exists = message.match(/^Feature file already exists: (.+)$/);
    if (exists)
      return json({ error: `Already there as ${exists[1]} — open it instead.`, fileName: exists[1] }, 409);
    return json({ error: message }, 400);
  }
};

// plugins/import-specs/src/host.ts
var unlessHosted = (handler) => (req, params) => isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);
var plugin = {
  name: "import-specs",
  inject: ["routes", "data", "importReaders"],
  async apply(ctx, { settings }) {
    const routes = ctx.need("routes");
    const data = ctx.need("data");
    const readers = ctx.need("importReaders");
    for (const [method, pattern, handler] of [
      ["POST", "/api/import/propose", data.withDir(postImportPropose(readers))],
      ["POST", "/api/import/create", data.withDir(postImportCreate(readers))],
      ["GET", "/api/import/sites", getImportSites(readers)],
      ["GET", "/api/aha/tokens", getAhaTokens],
      ["POST", "/api/aha/tokens", postAhaToken],
      ["DELETE", "/api/aha/tokens", deleteAhaToken],
      ["POST", "/api/aha/import", data.withDir(postAhaImport(settings))]
    ]) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
    await settings.adopt([AHA_IMPORT_KEY]).catch((e) => {
      getLogger("import-specs").warn("The Aha! import switch could not be taken over", { "exception.message": e.message });
    });
  }
};
var host_default2 = plugin;
export {
  host_default2 as default
};

//# debugId=4BAC5FF085955A2164756E2164756E21
//# sourceMappingURL=host.js.map
