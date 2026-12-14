// The plugin as an MCP client
// (specs/jira-integration/jira-plugin.feature.md "An issue is read through
// the site's MCP server"): one session with a Jira MCP server over
// streamable HTTP — the handshake, the server's tools, one tool call — made
// with the MCP SDK, which also carries the sign-in (./mcpAuth.ts). A
// session lasts one question: it is opened, asked and closed. Only tools
// are used; the import only reads, and the Jira tab's one write is a
// worklog (./hours.ts).

import { UnauthorizedError, type OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport, StreamableHTTPError } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CallToolResultSchema, ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";
import { bodyExcerpt, failureAttributes, getLogger, jiraIssueUrl } from "@specdriven/host";
import { JiraError } from "./errors";
import { SignInNeeded, mcpAuthProvider, noteMcpReached } from "./mcpAuth";
import { issueArguments, pickIssueTool, resultText, resultValue, resultWords, type McpTool, type McpToolResult } from "./mcpIssue";
import type { McpServer } from "./mcpServers";

const log = getLogger("jira");

/** How long the server gets for each answer. */
export const MCP_TIMEOUT_MS = 30_000;

/** The most pages of tools a server is asked for. */
const MAX_TOOL_PAGES = 20;

/** One open session with a server. */
export interface McpSession {
  tools(): Promise<McpTool[]>;
  call(tool: string, args: Record<string, unknown>): Promise<McpToolResult>;
}

/** What the plugin calls itself in the handshake. */
const CLIENT = { name: "specdriven-jira", version: "1" };

// The plugin reads a tool's answer as text whatever shape the tool declares
// for it, so no answer is held to the tool's output schema.
const unchecked = { getValidator: () => (input: unknown) => ({ valid: true as const, data: input as never, errorMessage: undefined }) };

// The SDK times each MCP request itself and hands its own signal along; the
// calls it makes to sign in — finding the authorization server, registering,
// trading a code or a refresh token — carry none, so they get the same limit.
const timedFetch = (url: string | URL, init?: RequestInit) =>
  fetch(url, { ...init, signal: init?.signal ?? AbortSignal.timeout(MCP_TIMEOUT_MS) });

/** A transport and client for a server, not yet connected. */
export function mcpClient(url: string, provider: OAuthClientProvider) {
  const transport = new StreamableHTTPClientTransport(new URL(url), { authProvider: provider, fetch: timedFetch });
  const client = new Client(CLIENT, { capabilities: {}, jsonSchemaValidator: unchecked });
  return { transport, client };
}

/** Open a session with a server, ask it, and close it — whatever the asking ends in. */
export async function withMcpSession<T>(
  url: string,
  provider: OAuthClientProvider,
  ask: (session: McpSession) => Promise<T>,
): Promise<T> {
  const { transport, client } = mcpClient(url, provider);
  const options = { timeout: MCP_TIMEOUT_MS };
  try {
    await client.connect(transport, options);
    return await ask({
      async tools() {
        const tools: McpTool[] = [];
        let cursor: string | undefined;
        for (let page = 0; page < MAX_TOOL_PAGES; page++) {
          const answer = await client.listTools(cursor ? { cursor } : undefined, options);
          tools.push(...(answer.tools as McpTool[]));
          cursor = answer.nextCursor;
          if (!cursor) break;
        }
        return tools;
      },
      async call(tool, args) {
        const started = performance.now();
        const result = (await client.request(
          { method: "tools/call", params: { name: tool, arguments: args } },
          CallToolResultSchema,
          options,
        )) as McpToolResult;
        log.debug(`tools/call ${tool} → ${result.isError ? "error" : "answered"}`, callAttributes(url, tool, args, result, started));
        return result;
      },
    });
  } finally {
    // Tell the server the session is over, when it keeps one; then hang up.
    await transport.terminateSession().catch(() => {});
    await client.close().catch(() => {});
  }
}

/**
 * A tool's answer as text a person can read in the log or an error's box:
 * JSON when it answered some — unwrapped, where the server wrapped it — else
 * its words.
 */
export function resultExcerpt(result: McpToolResult): string {
  const value = resultValue(result);
  if (value && typeof value === "object") return bodyExcerpt(JSON.stringify(value, null, 2), "application/json");
  return bodyExcerpt(typeof value === "string" ? value : resultWords(result));
}

/** What a tool call was asked and answered, as log attributes. */
function callAttributes(url: string, tool: string, args: Record<string, unknown>, result: McpToolResult, started: number) {
  const parts = (result.content ?? []).map((p) => p.type);
  return {
    "url.full": url,
    "mcp.tool.name": tool,
    "mcp.tool.arguments": JSON.stringify(args),
    "mcp.result.is_error": result.isError === true,
    "mcp.result.content_types": parts.join(",") || "none",
    "mcp.result.structured": result.structuredContent !== undefined,
    "http.response.body": resultExcerpt(result),
    duration_ms: Math.round(performance.now() - started),
  };
}

/** Whether a failure is the server asking for a sign-in the plugin does not hold. */
export const needsSignIn = (e: unknown): boolean => e instanceof SignInNeeded || e instanceof UnauthorizedError;

/** A failed call to an MCP server as one sentence, with the status the import answers. */
export function mcpFailure(e: unknown, url: string): JiraError {
  if (e instanceof JiraError) return e;
  const time = new Date().toISOString();
  const cause = e instanceof Error ? e.message : String(e);
  if (needsSignIn(e)) {
    return new JiraError(`The MCP server at ${url} asks for a sign-in — sign in under Settings → Jira.`, 401);
  }
  if (e instanceof StreamableHTTPError && typeof e.code === "number" && e.code >= 300) {
    const details = { method: "POST", url, status: e.code, body: bodyExcerpt(cause), time };
    if (e.code === 401 || e.code === 403) {
      return new JiraError(`The MCP server at ${url} refused the sign-in it was given — sign in again under Settings → Jira.`, e.code, details);
    }
    if (e.code === 404 || e.code === 405) {
      return new JiraError(`No MCP server answers at ${url} (HTTP ${e.code}) — check the url.`, 502, details);
    }
    return new JiraError(`The MCP server at ${url} answered HTTP ${e.code}.`, 502, details);
  }
  if (e instanceof McpError) {
    if (e.code === ErrorCode.RequestTimeout) {
      return new JiraError(`The MCP server at ${url} did not answer in ${MCP_TIMEOUT_MS / 1000} seconds.`, 504, { method: "POST", url, cause, time });
    }
    return new JiraError(`The MCP server at ${url} refused the call: ${e.message}`, 502, { method: "POST", url, cause, time });
  }
  return new JiraError(`Could not reach the MCP server at ${url}: ${cause}`, 502, { method: "POST", url, cause, time });
}

/** Record a failed call in the app's log: what cannot be reached or breaks as an error, a refusal as a warning. */
export function logged(error: JiraError, url: string): JiraError {
  log[error.status >= 500 ? "error" : "warn"](error.message, error.details ? failureAttributes(error.details) : { "url.full": url });
  return error;
}

/** The tool that reads an issue among a server's tools, by their names: the chosen one, else the one found. */
export const issueToolNamed = (tools: string[], chosen?: string): string | null =>
  pickIssueTool(tools.map((name) => ({ name })), chosen)?.name ?? null;

/**
 * Ask a server for its tools with the sign-in that is kept. A JiraError
 * when it cannot be reached; whatever the SDK threw when it asks for a
 * sign-in (`needsSignIn`), which the caller may answer with a browser.
 */
export async function mcpTools(server: McpServer): Promise<McpTool[]> {
  try {
    const tools = await withMcpSession(server.url, await mcpAuthProvider(server.url), (session) => session.tools());
    await noteMcpReached(server.url);
    return tools;
  } catch (e) {
    throw needsSignIn(e) ? e : logged(mcpFailure(e, server.url), server.url);
  }
}

/** What the tool said of an issue it would not give, as the status the import answers. */
const NOT_FOUND = /\b(not found|does not exist|doesn't exist|no such issue|404)\b/i;

/**
 * An issue read through a site's MCP server: the tool that reads one is
 * found among the server's, called with the key, and its answer is the
 * issue's text. A JiraError — its status the import's answer — when the
 * server wants a sign-in, has no such tool, or the tool refuses.
 */
export async function readIssueThroughMcp(
  server: McpServer,
  key: string,
): Promise<{ url: string; title: string; text: string }> {
  try {
    return await withMcpSession(server.url, await mcpAuthProvider(server.url), async (session) => {
      const tools = await session.tools();
      const tool = pickIssueTool(tools, server.tool);
      if (!tool) {
        const names = tools.map((t) => t.name).join(", ") || "none";
        throw new JiraError(
          server.tool
            ? `The MCP server at ${server.url} has no tool named ${server.tool} — choose the tool that reads an issue under Settings → Jira. Its tools: ${names}.`
            : `No tool of the MCP server at ${server.url} is named as one that reads an issue — choose it under Settings → Jira. Its tools: ${names}.`,
          502,
        );
      }
      const args = issueArguments(tool, { base: server.site, key });
      if (!args) {
        throw new JiraError(`The MCP server's tool ${tool.name} names no argument an issue's key goes in — choose another under Settings → Jira.`, 502);
      }
      const result = await session.call(tool.name, args);
      if (result.isError) {
        const said = resultWords(result) || "no reason given";
        throw new JiraError(`The MCP server could not read ${key}: ${bodyExcerpt(said).slice(0, 500)}`, NOT_FOUND.test(said) ? 404 : 502);
      }
      const text = resultText(result);
      if (!text) throw new JiraError(`The MCP server's tool ${tool.name} answered nothing for ${key}.`, 502);
      return { url: jiraIssueUrl(server.site, key), title: key, text };
    });
  } catch (e) {
    throw logged(mcpFailure(e, server.url), server.url);
  }
}
