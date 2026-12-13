// Jira's host half (specs/jira-integration/jira-plugin.feature.md): the
// token routes behind Settings → Jira, and the reader the app's Import from
// Jira/Wiki asks for an issue. Both exist only while the plugin is mounted
// — switched off, the routes answer 404 and the import takes no Jira url —
// and neither in the hosted app nor the demo, which keep no device tokens.
// The pause the plugin keeps between its calls to a site is its own
// setting, read and saved through two more routes. A site whose own API
// takes no token is read through an MCP server instead: more routes keep
// the site's server and sign in to it at the browser.

import {
  HOSTED_REFUSAL,
  MAX_PAUSE_SECONDS,
  isDemoMode,
  isHostedMode,
  isPauseSeconds,
  json,
  normalizeJiraBase,
  sameJiraBase,
  type Context,
  type Handler,
  type HostConfig,
  type ImportReader,
  type Plugin,
  type PluginSettings,
} from "@specdriven/host";
import { issueText } from "./server/issueText";
import { JiraError, getJiraIssue, validateJiraToken } from "./server/jira";
import { issueToolNamed, readIssueThroughMcp } from "./server/mcp";
import { forgetMcpSignIn, mcpSignedIn, setMcpSecrets } from "./server/mcpAuth";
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
import { PAUSE_KEY, jiraPauseSeconds, paced, setJiraPause } from "./server/pace";
import { clearJiraToken, jiraToken, listJiraTokens, saveJiraToken } from "./server/tokens";

/** No route of the plugin's in the hosted app. */
const unlessHosted =
  (handler: Handler): Handler =>
  (req, params) =>
    isHostedMode() ? json({ error: HOSTED_REFUSAL }, 403) : handler(req, params);

// "Saved sites are listed, never their tokens": the list never carries a token.
const getTokens: Handler = async () => json({ tokens: await listJiraTokens() });

// "A Jira token is checked before it is kept": Jira says who the token
// signs in as, and one it refuses — or that names nobody — is not kept.
const postToken: Handler = async (req) => {
  const body = (await req.json().catch(() => ({}))) as { base?: unknown; token?: unknown };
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
    // What Jira answered goes along, for the error's detail box.
    const details = e instanceof JiraError ? e.details : undefined;
    return json({ error: (e as Error).message, ...(details ? { details } : {}) }, 400);
  }
};

const deleteToken: Handler = async (req) => {
  const body = (await req.json().catch(() => ({}))) as { base?: unknown };
  if (typeof body.base !== "string" || !body.base.trim()) return json({ error: "base is required" }, 400);
  await clearJiraToken(body.base);
  return json({ tokens: await listJiraTokens() });
};

// "The plugin pauses between its calls to Jira": the pause is the plugin's
// own setting, 1.5 seconds until one is saved.
const readPause = async (settings: PluginSettings) => jiraPauseSeconds((await settings.read())[PAUSE_KEY]);

const getPause =
  (settings: PluginSettings): Handler =>
  async () =>
    json({ pauseSeconds: await readPause(settings) });

const putPause =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const body = (await req.json().catch(() => ({}))) as { pauseSeconds?: unknown };
    if (!isPauseSeconds(body.pauseSeconds)) {
      return json({ error: `The pause is a number of seconds from 0 to ${MAX_PAUSE_SECONDS}` }, 400);
    }
    await settings.write({ [PAUSE_KEY]: Math.round(body.pauseSeconds * 1000) / 1000 });
    return json({ pauseSeconds: await readPause(settings) });
  };

// --- Sites read through an MCP server ------------------------------------------------

/** A site's MCP server as Settings lists it: never what signs in to it. */
async function describeMcp(server: McpServer) {
  const { page, tools, error } = mcpSignInState(server.url);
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
  };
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
    // The tool chosen for the site stays while its server does.
    const was = await mcpServerFor(settings, site);
    const tool = was?.url === url ? was.tool : undefined;
    return connectAndList(settings, { site, url, ...(tool ? { tool } : {}) }, req, was);
  };

const siteOf = async (settings: PluginSettings, req: Request) => {
  const body = (await req.json().catch(() => ({}))) as { site?: unknown; tool?: unknown };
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

// "The tool that reads an issue can be chosen": blank is the one found by its name.
const putMcpTool =
  (settings: PluginSettings): Handler =>
  async (req) => {
    const { server, body } = await siteOf(settings, req);
    if (!server) return json({ error: NO_SUCH_SERVER }, 404);
    if (typeof body.tool !== "string" || body.tool.length > 200) return json({ error: "tool is the name of a tool, or blank" }, 400);
    const tool = body.tool.trim();
    await saveMcpServer(settings, { site: server.site, url: server.url, ...(tool ? { tool } : {}) });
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
 * markdown — through the site's MCP server when it has one, else from
 * Jira's own API with the site's token. A site with neither, and whatever
 * Jira or the server refuses, is a JiraError — its status is the import's
 * answer.
 */
const jiraReader = (settings: PluginSettings): ImportReader => ({
  async sites() {
    const sites = (await listJiraTokens()).map(({ base }) => ({ base }));
    for (const { site } of await listMcpServers(settings)) {
      if (!sites.some((s) => sameJiraBase(s.base, site))) sites.push({ base: site });
    }
    return sites;
  },
  async read({ base, key }) {
    // A site given an MCP server is read through it: its API is the one that takes no token.
    const server = await mcpServerFor(settings, base);
    if (server) return paced(base, () => readIssueThroughMcp(server, key));
    const record = await jiraToken(base);
    if (!record) throw new JiraError(`No Jira token for ${base} — add one in Settings → Jira.`, 401);
    const issue = await getJiraIssue(base, record.token, key);
    return { url: issue.url, title: issue.key, text: issueText(issue) };
  },
});

const plugin: Plugin<Context, HostConfig> = {
  name: "jira",
  inject: ["routes", "importReaders"],
  apply(ctx, config) {
    const routes = ctx.need("routes");
    for (const [method, pattern, handler] of [
      ["GET", "/api/jira/tokens", getTokens],
      ["POST", "/api/jira/tokens", postToken],
      ["DELETE", "/api/jira/tokens", deleteToken],
      ["GET", "/api/jira/pause", getPause(config.settings)],
      ["PUT", "/api/jira/pause", putPause(config.settings)],
      ["GET", "/api/jira/mcp", getMcp(config.settings)],
      ["POST", "/api/jira/mcp", postMcp(config.settings)],
      ["DELETE", "/api/jira/mcp", deleteMcp(config.settings)],
      ["POST", "/api/jira/mcp/sign-in", postMcpSignIn(config.settings)],
      ["PUT", "/api/jira/mcp/tool", putMcpTool(config.settings)],
      ["GET", CALLBACK_ROUTE, getMcpCallback],
    ] as const) {
      ctx.effect(() => routes.add(method, pattern, unlessHosted(handler)));
    }
    // Every call to Jira reads the pause as it is saved now.
    ctx.effect(() => {
      setJiraPause(() => readPause(config.settings));
      return () => setJiraPause(null);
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
    }
  },
};

export default plugin;
