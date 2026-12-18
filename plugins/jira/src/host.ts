// Jira's host half (specs/jira-integration/jira-plugin.feature.md): the
// routes behind Settings → Jira — the Jira sites and the MCP server each is
// reached through, signed in to at the browser — and the reader the app's
// Import from Jira/Wiki asks for an issue. Both exist only while the plugin
// is mounted — switched off, the routes answer 404 and the import takes no
// Jira url — and neither in the hosted app nor the demo, which keep nothing
// on a device. Jira is reached through a site's MCP server only: the plugin
// holds no Jira token and never calls Jira's own API.

import {
  HOSTED_REFUSAL,
  isDemoMode,
  isHostedMode,
  json,
  normalizeJiraBase,
  type Context,
  type Handler,
  type HostConfig,
  type ImportReader,
  type Plugin,
  type PluginSettings,
} from "@specdriven/host";
import { CHAT_USE_SPEC, handOverModels } from "./server/chatModel";
import { setChatSecrets } from "./server/conversation";
import { JiraError } from "./server/errors";
import { forgetHoursState } from "./server/hours";
import { issueToolNamed, readIssueThroughMcp } from "./server/mcp";
import { forgetMcpSignIn, mcpSignedIn, setMcpSecrets } from "./server/mcpAuth";
import { HOURS_ACTIONS, pickHoursTool, type HoursAction } from "./server/mcpHours";
import type { McpTool } from "./server/mcpIssue";
import {
  listMcpServers,
  mcpServerFor,
  normalizeMcpUrl,
  removeMcpServer,
  saveMcpServer,
  type McpServer,
} from "./server/mcpServers";
import {
  CALLBACK_ROUTE,
  connectMcp,
  finishMcpSignIn,
  forgetMcpSignInState,
  mcpSignInState,
  signInResponse,
} from "./server/mcpSignIn";
import { forgetPaneState, paneRoutes } from "./server/paneRoutes";

/** No route of the plugin's in the hosted app. */
const unlessHosted =
  (handler: Handler): Handler =>
  (req, params) =>
    isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);

// --- Sites read through an MCP server ------------------------------------------------

/** No route of the Jira tab's in the demo, which reads no Jira. */
const unlessDemo =
  (handler: Handler): Handler =>
  (req, params) =>
    isDemoMode() ? json({ error: "The demo reads no Jira." }, 403) : handler(req, params);

/** A site's MCP server as Settings lists it: never what signs in to it. */
async function describeMcp(server: McpServer) {
  const { page, tools, listed, error } = mcpSignInState(server.url);
  return {
    site: server.site,
    url: server.url,
    ...(server.tool ? { tool: server.tool } : {}),
    signedIn: await mcpSignedIn(server.url),
    // A sign-in is waiting for the browser, at this page.
    ...(page ? { page } : {}),
    ...(error ? { error } : {}),
    // Known once the server has been asked since the app started.
    ...(tools ? { tools, reads: issueToolNamed(tools, server.tool) } : {}),
    // The tools for the Jira tab's hours: the ones chosen, and — once the server was asked — the ones found.
    ...(server.tools ? { chosen: server.tools } : {}),
    ...(listed ? { hours: hoursTools(listed, server) } : {}),
  };
}

/** The tool for each of the hours' actions among a server's tools: the chosen one, else the one found by its name; null when none. */
function hoursTools(tools: McpTool[], server: McpServer): Record<HoursAction, string | null> {
  const out = {} as Record<HoursAction, string | null>;
  for (const action of HOURS_ACTIONS) out[action] = pickHoursTool(tools, action, server.tools?.[action])?.name ?? null;
  return out;
}

const mcpList = async (settings: PluginSettings) => ({
  servers: await Promise.all((await listMcpServers(settings)).map(describeMcp)),
});

/** Where the browser reaches the app: its http(s) origin, or null for the desktop app's own pages. */
function appOrigin(req: Request): string | null {
  const { origin } = new URL(req.url);
  return /^https?:\/\//.test(origin) ? origin : null;
}

/** Forget what signs in to a server no site is read through any more. */
async function forgetIfUnused(settings: PluginSettings, url: string): Promise<void> {
  if ((await listMcpServers(settings)).some((s) => s.url === url)) return;
  forgetMcpSignInState(url);
  await forgetMcpSignIn(url);
}

/**
 * Connect to a server and answer with the list — and the page to open, when
 * it asks for a sign-in. `was` is the server the site had when this one is
 * new to it: the site is kept with the new one once that answers.
 */
async function connectAndList(
  settings: PluginSettings,
  server: McpServer,
  req: Request,
  was?: McpServer | null,
): Promise<Response> {
  try {
    const connection = await connectMcp(server, appOrigin(req));
    if (was !== undefined) {
      await saveMcpServer(settings, server);
      if (was && was.url !== server.url) await forgetIfUnused(settings, was.url);
    }
    return json({ ...(await mcpList(settings)), ...("page" in connection ? { page: connection.page } : {}) });
  } catch (e) {
    const details = e instanceof JiraError ? e.details : undefined;
    return json({ error: (e as Error).message, ...(details ? { details } : {}) }, 400);
  }
}

const getMcp =
  (settings: PluginSettings): Handler =>
  async () =>
    json(await mcpList(settings));

// "A Jira site can be read through an MCP server": the server is asked
// before the site is kept — one that does not answer as an MCP server, or
// offers no sign-in, is not kept.
const postMcp =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const body = (await req.json().catch(() => ({}))) as { site?: unknown; url?: unknown };
    const site = typeof body.site === "string" ? normalizeJiraBase(body.site) : null;
    if (!site) {
      return json({ error: "Enter the Jira site's url, like https://jira.acme.com or https://acme.com/jira" }, 400);
    }
    const url = typeof body.url === "string" && body.url.length <= 2048 ? normalizeMcpUrl(body.url) : null;
    if (!url) return json({ error: "Enter the MCP server's url, like https://mcp.acme.com/jira/mcp" }, 400);
    // The tools chosen for the site stay while its server does.
    const was = await mcpServerFor(settings, site);
    return connectAndList(settings, was?.url === url ? { ...was, site, url } : { site, url }, req, was);
  };

const siteOf = async (settings: PluginSettings, req: Request) => {
  const body = (await req.json().catch(() => ({}))) as { site?: unknown; tool?: unknown; action?: unknown };
  const server = typeof body.site === "string" ? await mcpServerFor(settings, body.site) : null;
  return { server, body };
};

const NO_SUCH_SERVER = "No MCP server is kept for this Jira site";

// "An MCP server is signed in to at the browser": for a site already kept.
const postMcpSignIn =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const { server } = await siteOf(settings, req);
    if (!server) return json({ error: NO_SUCH_SERVER }, 404);
    return connectAndList(settings, server, req);
  };

// The browser comes back here when the app is a web server.
const getMcpCallback: Handler = async (req) => signInResponse(await finishMcpSignIn(new URL(req.url).searchParams));

// "The tool that reads an issue can be chosen", and with an `action` "The
// tools for hours can be chosen": blank is the one found by its name.
const putMcpTool =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const { server, body } = await siteOf(settings, req);
    if (!server) return json({ error: NO_SUCH_SERVER }, 404);
    if (typeof body.tool !== "string" || body.tool.length > 200) return json({ error: "tool is the name of a tool, or blank" }, 400);
    const tool = body.tool.trim();
    if (body.action === undefined) {
      const { tool: _was, ...rest } = server;
      await saveMcpServer(settings, { ...rest, ...(tool ? { tool } : {}) });
      return json(await mcpList(settings));
    }
    const action = HOURS_ACTIONS.find((a) => a === body.action);
    if (!action) return json({ error: `action is one of ${HOURS_ACTIONS.join(", ")}` }, 400);
    const tools = { ...server.tools };
    if (tool) tools[action] = tool;
    else delete tools[action];
    const { tools: _was, ...rest } = server;
    await saveMcpServer(settings, { ...rest, ...(Object.keys(tools).length > 0 ? { tools } : {}) });
    // Who is signed in, and what the site can do, are asked again with the new tool.
    forgetHoursState(server.url);
    forgetPaneState();
    return json(await mcpList(settings));
  };

const deleteMcp =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const { server } = await siteOf(settings, req);
    if (server) {
      await removeMcpServer(settings, server.site);
      // Another site read through the same server keeps its sign-in.
      await forgetIfUnused(settings, server.url);
    }
    return json(await mcpList(settings));
  };

/**
 * "The plugin reads issues for the app's import": the issue a url names, as
 * the text its site's MCP server answers. A site with no server, and
 * whatever the server refuses, is a JiraError — its status is the import's
 * answer.
 */
const jiraReader = (settings: PluginSettings): ImportReader => ({
  async sites() {
    return (await listMcpServers(settings)).map(({ site }) => ({ base: site }));
  },
  async read({ base, key }) {
    const server = await mcpServerFor(settings, base);
    if (!server) throw new JiraError(`No MCP server for ${base} — add one in Settings → Jira.`, 401);
    return readIssueThroughMcp(server, key);
  },
});

const plugin: Plugin<Context, HostConfig> = {
  name: "jira",
  // `ai` is what the manifest's `requires` names: the chat asks the app's AI service.
  inject: ["routes", "importReaders", "ai"],
  async apply(ctx, config) {
    const routes = ctx.need("routes");
    const ai = ctx.need("ai");
    // "The chat asks the app's AI service": one use, listed in Settings → AI while the plugin is on.
    const chatModel = ai.use(CHAT_USE_SPEC);
    ctx.effect(() => () => chatModel.dispose());
    for (const [method, pattern, handler] of [
      ["GET", "/api/jira/mcp", getMcp(config.settings)],
      ["POST", "/api/jira/mcp", postMcp(config.settings)],
      ["DELETE", "/api/jira/mcp", deleteMcp(config.settings)],
      ["POST", "/api/jira/mcp/sign-in", postMcpSignIn(config.settings)],
      ["PUT", "/api/jira/mcp/tool", putMcpTool(config.settings)],
      ["GET", CALLBACK_ROUTE, getMcpCallback],
    ] as const) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
    // The Jira tab and its chat: "Not in the demo or the hosted app".
    for (const [method, pattern, handler] of paneRoutes(config.settings, chatModel)) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(unlessDemo(handler))));
    }
    // The conversation is kept in a secret store of the plugin's: on this
    // device only.
    ctx.effect(() => {
      setChatSecrets(config.secrets("chat"));
      return () => {
        setChatSecrets(null);
        forgetHoursState();
        forgetPaneState();
      };
    });
    // What signs in to an MCP server is kept in a secret store of the
    // plugin's; a sign-in still waiting for the browser ends with the plugin.
    ctx.effect(() => {
      setMcpSecrets(config.secrets("mcp"));
      return () => {
        forgetMcpSignInState();
        setMcpSecrets(null);
      };
    });
    // "Not in the demo or the hosted app": no reader there, so no Jira import.
    if (!isHostedMode() && !isDemoMode()) {
      ctx.effect(() => ctx.need("importReaders").add("jira", jiraReader(config.settings)));
      // "Models saved before are handed to the AI service once": before the
      // plugin counts as started, so the first look at the chat finds them.
      // A handover that fails leaves the plugin as it is and is tried again
      // at the next start.
      await handOverModels(config.settings, config.secrets("llm"), ai).catch((e) => {
        console.warn(`[jira] The models saved for the chat were not handed to the AI service: ${(e as Error).message}`);
      });
    }
  },
};

export default plugin;
