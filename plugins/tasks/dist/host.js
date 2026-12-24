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
var readTextFile = m.readTextFile;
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

// plugins/tasks/src/ids.ts
var PLUGIN_ID = "tasks";
var CALENDAR_KEY = "googleCalendar";
var SETTINGS_ROUTE = "/api/tasks-settings";

// plugins/tasks/src/server/estimate.ts
class EstimateError extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
var ESTIMATE_CLI_MISSING = "No agent can estimate — install the Claude agent plugin";
var ESTIMATE_TIMEOUT_MS = 60000;
var BODY_MAX = 4000;
var SYSTEM_PROMPT = "You estimate how long a small software or project task will take one person to accomplish. " + "Read the task and answer with a single realistic estimate in minutes — an integer from 1 to " + `${MAX_ESTIMATE_MINUTES}. Round to a sensible unit: 15, 30, 45, 60, 90, 120, 180, 240, 480 and so ` + "on. Do not explain, do not ask questions, do not use any tools.";
function estimatePrompt(page) {
  const body = page.body.trim();
  const text = body.length > BODY_MAX ? `${body.slice(0, BODY_MAX)}…` : body;
  return [
    `Task: ${page.name || "(untitled)"}`,
    "",
    text || "(no further description)",
    "",
    "Reply with only an integer number of minutes."
  ].join(`
`);
}
function firstInteger(text) {
  const m = text.match(/\d+/);
  return m ? Number(m[0]) : null;
}
var ESTIMATE_SCHEMA = {
  type: "object",
  properties: { minutes: { type: "integer", minimum: 1, maximum: MAX_ESTIMATE_MINUTES } },
  required: ["minutes"]
};
function minutesFromResult(result) {
  if (result.isError)
    return null;
  const structured = result.structured?.minutes;
  const minutes = typeof structured === "number" ? structured : firstInteger(result.text);
  if (minutes === null || !Number.isInteger(minutes))
    return null;
  return minutes >= 1 && minutes <= MAX_ESTIMATE_MINUTES ? minutes : null;
}
var estimating = ai.use({ id: "tasks.estimate", label: "Estimate a task" });
async function estimateMinutes(page, cwd, options = {}) {
  const model = await estimating.resolve();
  if (!model)
    throw new EstimateError(503, ESTIMATE_CLI_MISSING);
  const who = model.label;
  try {
    const result = await model.complete({
      cwd,
      system: SYSTEM_PROMPT,
      prompt: estimatePrompt(page),
      schema: ESTIMATE_SCHEMA,
      timeoutMs: options.timeoutMs ?? ESTIMATE_TIMEOUT_MS
    });
    if (result.isError) {
      throw new EstimateError(502, `${who} could not estimate the task: ${result.text.trim() || "the turn failed"}`);
    }
    const minutes = minutesFromResult(result);
    if (minutes === null)
      throw new EstimateError(502, `${who} did not answer with a number of minutes`);
    return minutes;
  } catch (e) {
    if (e instanceof EstimateError)
      throw e;
    throw new EstimateError(502, `${who} could not estimate the task: ${e.message}`);
  }
}

// plugins/tasks/src/host.ts
var DEMO_ESTIMATE_MINUTES = 30;
async function calendarOn(settings) {
  await settings.adopt([CALENDAR_KEY]);
  return (await settings.read())[CALENDAR_KEY] === true;
}
var estimateTask = (settings) => async (dir, _req, params) => {
  if (!await calendarOn(settings))
    return json({ error: "Google Calendar is switched off in Settings" }, 404);
  const page = await readFolderPage(dir, pageFolderNamed(PLUGIN_ID), params.file ?? "");
  if (page === null)
    return json({ error: "Task not found" }, 404);
  if (isDemoMode())
    return json({ minutes: DEMO_ESTIMATE_MINUTES });
  if (isHostedMode())
    return json({ error: HOSTED_REFUSAL }, 403);
  try {
    return json({ minutes: await estimateMinutes(parseFolderPage(page.content), dir) });
  } catch (e) {
    return json({ error: e.message }, e instanceof EstimateError ? e.status : 502);
  }
};
var tasks = {
  name: PLUGIN_ID,
  inject: ["routes", "data", "sync"],
  apply(ctx, { settings }) {
    return pageFolderHost(PLUGIN_ID, {
      routes(add) {
        add("GET", SETTINGS_ROUTE, async () => json({ [CALENDAR_KEY]: await calendarOn(settings) }));
        add("PUT", SETTINGS_ROUTE, async (_dir, req) => {
          const on = (await requestBody(req))?.[CALENDAR_KEY];
          if (typeof on !== "boolean")
            return json({ error: `${CALENDAR_KEY} must be a boolean` }, 400);
          await settings.write({ [CALENDAR_KEY]: on });
          return json({ [CALENDAR_KEY]: on });
        });
        add("POST", "/api/tasks/:file/estimate", estimateTask(settings));
      }
    }).apply(ctx, undefined);
  }
};
var host_default2 = tasks;
export {
  host_default2 as default
};

//# debugId=5814B9F62F016A8964756E2164756E21
//# sourceMappingURL=host.js.map
