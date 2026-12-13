// The Jira sites read through an MCP server
// (specs/jira-integration/jira-plugin.feature.md "A Jira site can be read
// through an MCP server"): where a site's own API takes no token, an MCP
// server that fronts it reads its issues. Each site names one server by its
// url — streamable HTTP — and, when the user picked one, the tool that
// reads an issue. The list is the plugin's own setting; what signs in to a
// server is kept apart, on this device (./mcpAuth.ts).

import { normalizeJiraBase, sameJiraBase, type PluginSettings } from "@specdriven/host";

/** The plugin's setting the servers are kept under. */
export const MCP_KEY = "mcpServers";

/** A Jira site and the MCP server that reads it. */
export interface McpServer {
  /** The Jira site's base url, as an issue's url names it. */
  site: string;
  /** The MCP server's url. */
  url: string;
  /** The tool that reads an issue, when the user chose one; else it is found by its name. */
  tool?: string;
}

/** An MCP server's url as typed — http(s), without a fragment — or null when it is none. */
export function normalizeMcpUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    // Whoever is named before the host is no part of where the server is.
    url.username = "";
    url.password = "";
    return url.href;
  } catch {
    return null;
  }
}

/** The servers kept in a settings section: what is malformed there is left out. */
export function mcpServersOf(section: Record<string, unknown>): McpServer[] {
  const stored = section[MCP_KEY];
  if (!Array.isArray(stored)) return [];
  const out: McpServer[] = [];
  for (const entry of stored as unknown[]) {
    if (!entry || typeof entry !== "object") continue;
    const { site, url, tool } = entry as Record<string, unknown>;
    const base = typeof site === "string" ? normalizeJiraBase(site) : null;
    const server = typeof url === "string" ? normalizeMcpUrl(url) : null;
    if (!base || !server || out.some((s) => sameJiraBase(s.site, base))) continue;
    out.push({ site: base, url: server, ...(typeof tool === "string" && tool ? { tool } : {}) });
  }
  return out;
}

export const listMcpServers = async (settings: PluginSettings): Promise<McpServer[]> =>
  mcpServersOf(await settings.read());

/** The server that reads a site, or null. */
export async function mcpServerFor(settings: PluginSettings, site: string): Promise<McpServer | null> {
  return (await listMcpServers(settings)).find((s) => sameJiraBase(s.site, site)) ?? null;
}

/** Keep a site's server, in the place of the one it had. */
export async function saveMcpServer(settings: PluginSettings, server: McpServer): Promise<void> {
  const servers = await listMcpServers(settings);
  const at = servers.findIndex((s) => sameJiraBase(s.site, server.site));
  if (at === -1) servers.push(server);
  else servers[at] = server;
  await settings.write({ [MCP_KEY]: servers });
}

/** Forget a site's server; answers the one forgotten, or null when the site had none. */
export async function removeMcpServer(settings: PluginSettings, site: string): Promise<McpServer | null> {
  const servers = await listMcpServers(settings);
  const gone = servers.find((s) => sameJiraBase(s.site, site)) ?? null;
  if (gone) {
    const rest = servers.filter((s) => s !== gone);
    await settings.write({ [MCP_KEY]: rest.length > 0 ? rest : null });
  }
  return gone;
}
