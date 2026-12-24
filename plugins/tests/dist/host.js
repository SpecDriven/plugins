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

// plugins/tests/src/server/testing.ts
import { randomUUID } from "node:crypto";
var log = getLogger("testing");

class NotFoundError extends Error {
}
function isResultStatus(value) {
  return typeof value === "string" && RESULT_STATUSES.includes(value);
}
function isPriority(value) {
  return typeof value === "string" && CASE_PRIORITIES.includes(value);
}
function parseSpecRefs(value) {
  if (!Array.isArray(value))
    return null;
  const refs = [];
  const seen = new Set;
  for (const entry of value) {
    const { fileName, scenario } = entry ?? {};
    if (typeof fileName !== "string" || !fileName.trim())
      return null;
    let ref = { fileName: fileName.trim() };
    if (scenario !== undefined && scenario !== null) {
      const { name, version } = scenario ?? {};
      if (typeof name !== "string" || !Number.isInteger(version) || version < 1) {
        return null;
      }
      ref = { fileName: fileName.trim(), scenario: { name: name.trim(), version } };
    }
    const key = refKey(ref);
    if (seen.has(key))
      continue;
    seen.add(key);
    refs.push(ref);
  }
  return refs;
}
function refKey(ref) {
  return ref.scenario ? `${ref.fileName}#${ref.scenario.name}@v${ref.scenario.version}` : ref.fileName;
}
async function readTesting(dataDir) {
  const loaded = await loadTestingDoc(dataDir);
  return loaded === null ? { cases: [], plans: [], executions: [] } : viewOf(loaded.doc);
}
function viewOf(doc) {
  const js = A.toJS(doc);
  const byCreated = (a, b) => a.createdAt.localeCompare(b.createdAt);
  return {
    cases: Object.values(js.cases).sort(byCreated),
    plans: Object.values(js.plans).sort(byCreated),
    executions: Object.values(js.executions).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  };
}
async function mutate(dataDir, message, change) {
  return withSpan("testing.mutate", { "specdriven.dir": dataDir, "testing.op": message }, async () => {
    const loaded = await loadTestingDoc(dataDir) ?? await createTestingDoc(dataDir, newTestingDoc());
    const now = new Date().toISOString();
    const next = A.change(loaded.doc, { message }, (d) => change(d, now));
    await saveTestingDoc(dataDir, next, loaded.heads);
    log.debug(message);
    return next;
  });
}
function plain(value) {
  return JSON.parse(JSON.stringify(value));
}
function requireCase(d, id) {
  const c = d.cases[id];
  if (!c)
    throw new NotFoundError(`Test case not found: ${id}`);
  return c;
}
function requirePlan(d, id) {
  const p = d.plans[id];
  if (!p)
    throw new NotFoundError(`Test plan not found: ${id}`);
  return p;
}
function requireExecution(d, id) {
  const e = d.executions[id];
  if (!e)
    throw new NotFoundError(`Test execution not found: ${id}`);
  return e;
}
function requiredName(value, what) {
  const name = typeof value === "string" ? cleanLine(value) : "";
  if (!name)
    throw new Error(`${what} is required`);
  return name;
}
function setText(obj, key, value) {
  if (obj[key] !== value)
    A.updateText(obj, [key], value);
}
function setAssigned(obj, value) {
  if (value === undefined)
    return;
  const name = value?.trim() ?? "";
  if (name) {
    if (obj.assigned !== name)
      obj.assigned = name;
  } else if (obj.assigned !== undefined) {
    delete obj.assigned;
  }
}
function reconcileIds(list, target) {
  const want = new Set(target);
  for (let i = list.length - 1;i >= 0; i--) {
    if (!want.has(list[i]))
      A.deleteAt(list, i);
  }
  for (let i = 0;i < target.length; i++) {
    const id = target[i];
    if (list[i] === id)
      continue;
    const j = list.indexOf(id, i + 1);
    if (j !== -1)
      A.deleteAt(list, j);
    A.insertAt(list, i, id);
  }
}
function caseFields(input) {
  const out = {};
  if (input.title !== undefined)
    out.title = requiredName(input.title, "Test case title");
  if (input.body !== undefined) {
    if (typeof input.body !== "string")
      throw new Error("body must be a string");
    out.body = cleanText(input.body);
  }
  if (input.priority !== undefined) {
    if (!isPriority(input.priority)) {
      throw new Error(`priority must be one of ${CASE_PRIORITIES.join(", ")}`);
    }
    out.priority = input.priority;
  }
  if (input.refs !== undefined) {
    const refs = parseSpecRefs(input.refs);
    if (refs === null)
      throw new Error("refs must be a list of feature or scenario references");
    out.refs = refs;
  }
  return out;
}
async function createCase(dataDir, input) {
  const fields = caseFields({ priority: "medium", body: "", refs: [], ...input });
  const title = requiredName(fields.title, "Test case title");
  const id = randomUUID();
  const doc = await mutate(dataDir, `Create test case: ${title}`, (d, now) => {
    d.cases[id] = {
      id,
      title,
      body: fields.body ?? "",
      priority: fields.priority ?? "medium",
      refs: fields.refs ?? [],
      createdAt: now,
      updatedAt: now
    };
  });
  return plain(doc.cases[id]);
}
async function updateCase(dataDir, id, input) {
  const fields = caseFields(input);
  const doc = await mutate(dataDir, `Update test case ${id}`, (d, now) => {
    const c = requireCase(d, id);
    if (fields.title !== undefined)
      setText(c, "title", fields.title);
    if (fields.body !== undefined)
      setText(c, "body", fields.body);
    if (fields.priority !== undefined && c.priority !== fields.priority)
      c.priority = fields.priority;
    if (fields.refs !== undefined && !sameRefs(c.refs, fields.refs))
      c.refs = fields.refs;
    c.updatedAt = now;
  });
  return plain(doc.cases[id]);
}
function sameRefs(a, b) {
  return a.length === b.length && a.every((ref, i) => refKey(ref) === refKey(b[i]));
}
async function deleteCase(dataDir, id) {
  await mutate(dataDir, `Delete test case ${id}`, (d, now) => {
    requireCase(d, id);
    delete d.cases[id];
    for (const plan of Object.values(d.plans)) {
      for (let i = plan.caseIds.length - 1;i >= 0; i--) {
        if (plan.caseIds[i] === id) {
          A.deleteAt(plan.caseIds, i);
          plan.updatedAt = now;
        }
      }
    }
  });
}
function planFields(input) {
  const out = {};
  if (input.name !== undefined)
    out.name = requiredName(input.name, "Test plan name");
  if (input.description !== undefined) {
    if (typeof input.description !== "string")
      throw new Error("description must be a string");
    out.description = cleanText(input.description);
  }
  if (input.caseIds !== undefined) {
    if (!Array.isArray(input.caseIds) || input.caseIds.some((x) => typeof x !== "string")) {
      throw new Error("caseIds must be a list of test case ids");
    }
    out.caseIds = [...new Set(input.caseIds)];
  }
  if (input.assigned !== undefined) {
    if (input.assigned !== null && typeof input.assigned !== "string") {
      throw new Error("assigned must be a member name or null");
    }
    out.assigned = input.assigned;
  }
  return out;
}
async function createPlan(dataDir, input) {
  const fields = planFields(input);
  const name = requiredName(fields.name, "Test plan name");
  const id = randomUUID();
  const doc = await mutate(dataDir, `Create test plan: ${name}`, (d, now) => {
    for (const caseId of fields.caseIds ?? [])
      requireCase(d, caseId);
    d.plans[id] = {
      id,
      name,
      description: fields.description ?? "",
      caseIds: fields.caseIds ?? [],
      createdAt: now,
      updatedAt: now
    };
    setAssigned(d.plans[id], fields.assigned);
  });
  return plain(doc.plans[id]);
}
async function updatePlan(dataDir, id, input) {
  const fields = planFields(input);
  const doc = await mutate(dataDir, `Update test plan ${id}`, (d, now) => {
    const p = requirePlan(d, id);
    if (fields.name !== undefined)
      setText(p, "name", fields.name);
    if (fields.description !== undefined)
      setText(p, "description", fields.description);
    if (fields.caseIds !== undefined) {
      for (const caseId of fields.caseIds)
        requireCase(d, caseId);
      reconcileIds(p.caseIds, fields.caseIds);
    }
    setAssigned(p, fields.assigned);
    p.updatedAt = now;
  });
  return plain(doc.plans[id]);
}
async function deletePlan(dataDir, id) {
  await mutate(dataDir, `Delete test plan ${id}`, (d) => {
    requirePlan(d, id);
    delete d.plans[id];
  });
}
function executionFields(input) {
  const out = {};
  if (input.name !== undefined)
    out.name = requiredName(input.name, "Execution name");
  if (input.assigned !== undefined) {
    if (input.assigned !== null && typeof input.assigned !== "string") {
      throw new Error("assigned must be a member name or null");
    }
    out.assigned = input.assigned;
  }
  if (input.finish !== undefined) {
    if (typeof input.finish !== "boolean")
      throw new Error("finish must be a boolean");
    out.finish = input.finish;
  }
  return out;
}
async function startExecution(dataDir, planId, input = {}) {
  const fields = executionFields(input);
  const id = randomUUID();
  const doc = await mutate(dataDir, `Start test execution of plan ${planId}`, (d, now) => {
    const plan = requirePlan(d, planId);
    if (plan.caseIds.length === 0)
      throw new Error("The plan has no test cases to run");
    const ordinal = Object.values(d.executions).filter((e) => e.planId === planId).length + 1;
    const caseIds = [...plan.caseIds];
    const results = {};
    for (const caseId of caseIds)
      results[caseId] = { status: "untested", comment: "" };
    d.executions[id] = {
      id,
      planId,
      name: fields.name ?? `Run ${ordinal} — ${now.slice(0, 10)}`,
      caseIds,
      results,
      startedAt: now
    };
    setAssigned(d.executions[id], fields.assigned);
  });
  return plain(doc.executions[id]);
}
async function setResult(dataDir, executionId, caseId, input) {
  if (!isResultStatus(input.status)) {
    throw new Error(`status must be one of ${RESULT_STATUSES.join(", ")}`);
  }
  if (input.comment !== undefined && typeof input.comment !== "string") {
    throw new Error("comment must be a string");
  }
  const status = input.status;
  const doc = await mutate(dataDir, `Record ${status} for case ${caseId}`, (d, now) => {
    const e = requireExecution(d, executionId);
    if (!e.caseIds.includes(caseId))
      throw new NotFoundError("That case is not part of this run");
    const previous = e.results[caseId];
    const result = {
      status,
      comment: input.comment !== undefined ? cleanLine(input.comment) : previous?.comment ?? "",
      at: now
    };
    if (input.by)
      result.by = input.by;
    e.results[caseId] = result;
  });
  return plain(doc.executions[executionId]);
}
async function updateExecution(dataDir, id, input) {
  const fields = executionFields(input);
  const doc = await mutate(dataDir, `Update test execution ${id}`, (d, now) => {
    const e = requireExecution(d, id);
    if (fields.name !== undefined)
      setText(e, "name", fields.name);
    setAssigned(e, fields.assigned);
    if (fields.finish === true && e.finishedAt === undefined)
      e.finishedAt = now;
    if (fields.finish === false && e.finishedAt !== undefined)
      delete e.finishedAt;
  });
  return plain(doc.executions[id]);
}
async function deleteExecution(dataDir, id) {
  await mutate(dataDir, `Delete test execution ${id}`, (d) => {
    requireExecution(d, id);
    delete d.executions[id];
  });
}

// plugins/tests/src/ids.ts
var PLUGIN_ID = "tests";

// plugins/tests/src/host.ts
var guarded = (data) => (handler) => data.withDir(async (dir, req, params) => {
  try {
    return await handler(dir, req, params);
  } catch (e) {
    const status = e instanceof NotFoundError ? 404 : 400;
    return json({ error: e.message }, status);
  }
});
var plugin = {
  name: PLUGIN_ID,
  inject: ["routes", "data"],
  apply(ctx) {
    const routes = ctx.need("routes");
    const on = guarded(ctx.need("data"));
    const add = (method, pattern, handler) => ctx.effect(() => routes.add(method, pattern, on(handler)));
    add("GET", "/api/tests", async (dir) => json(await readTesting(dir)));
    add("POST", "/api/tests/cases", async (dir, req) => json({ case: await createCase(dir, await requestBody(req)) }, 201));
    add("PUT", "/api/tests/cases/:id", async (dir, req, params) => json({ case: await updateCase(dir, params.id ?? "", await requestBody(req)) }));
    add("DELETE", "/api/tests/cases/:id", async (dir, _req, params) => {
      await deleteCase(dir, params.id ?? "");
      return json({ ok: true });
    });
    add("POST", "/api/tests/plans", async (dir, req) => json({ plan: await createPlan(dir, await requestBody(req)) }, 201));
    add("PUT", "/api/tests/plans/:id", async (dir, req, params) => json({ plan: await updatePlan(dir, params.id ?? "", await requestBody(req)) }));
    add("DELETE", "/api/tests/plans/:id", async (dir, _req, params) => {
      await deletePlan(dir, params.id ?? "");
      return json({ ok: true });
    });
    add("POST", "/api/tests/plans/:id/executions", async (dir, req, params) => {
      const body = await req.json().catch(() => ({}));
      return json({ execution: await startExecution(dir, params.id ?? "", body) }, 201);
    });
    add("PUT", "/api/tests/executions/:id", async (dir, req, params) => json({ execution: await updateExecution(dir, params.id ?? "", await requestBody(req)) }));
    add("PUT", "/api/tests/executions/:id/results/:caseId", async (dir, req, params) => {
      const body = await requestBody(req);
      const user = await getCurrentUser();
      const by = user.name ?? user.login ?? user.username;
      return json({
        execution: await setResult(dir, params.id ?? "", params.caseId ?? "", { ...body, by })
      });
    });
    add("DELETE", "/api/tests/executions/:id", async (dir, _req, params) => {
      await deleteExecution(dir, params.id ?? "");
      return json({ ok: true });
    });
  }
};
var host_default2 = plugin;
export {
  host_default2 as default
};

//# debugId=3C47951DE3BDA9CD64756E2164756E21
//# sourceMappingURL=host.js.map
