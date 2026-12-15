import { useEffect, useState } from "react";
import { normalizeJiraBase } from "@specdriven/client";
import { ACTION_LABELS, HOURS_ACTIONS, type HoursAction } from "../pane/actions";

// Settings → Jira, "Jira through an MCP server"
// (specs/jira-integration/jira-plugin.feature.md "A Jira site can be read
// through an MCP server", "An MCP server is signed in to at the browser",
// "The tool that reads an issue can be chosen"): the Jira sites whose
// issues an MCP server reads, for where Jira's own API takes no token, and
// a form to add one — the site's url and the server's. Signing in happens
// in the browser, at a page the plugin's host half works out; this half
// opens it and asks, while it waits, whether the browser has come back.
// What signs in is never sent here.

/** A Jira site and its MCP server, as the plugin lists it. */
export interface JiraMcpServer {
  site: string;
  url: string;
  /** The tool chosen to read an issue; absent while it is found by its name. */
  tool?: string;
  signedIn: boolean;
  /** A sign-in is waiting for the browser, at this page. */
  page?: string;
  /** Why the last sign-in failed. */
  error?: string;
  /** The server's tools, once it has been asked since the app started. */
  tools?: string[];
  /** The tool that reads an issue among them, or null when none is named so. */
  reads?: string | null;
  /** The tools chosen for the Jira tab — its hours, and changing an issue — by action. */
  chosen?: Partial<Record<HoursAction, string>>;
  /** The tool each action uses — the chosen one, else the one found by its name — or null when the server has none. */
  hours?: Record<HoursAction, string | null>;
}

/** What a change answers: the servers as they are now, and the page to open when one asks for a sign-in. */
export type JiraMcpAnswer = { servers: JiraMcpServer[]; page?: string } | { error: string };

/** How often, while a sign-in waits, the plugin is asked whether the browser came back. */
export const SIGN_IN_POLL_MS = 2000;

export async function fetchJiraMcp(): Promise<JiraMcpServer[]> {
  try {
    const res = await fetch("/api/jira/mcp");
    if (!res.ok) return [];
    return ((await res.json()) as { servers?: JiraMcpServer[] }).servers ?? [];
  } catch {
    return [];
  }
}

async function send(method: string, path: string, body: unknown, failed: string): Promise<JiraMcpAnswer> {
  try {
    const res = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { servers?: JiraMcpServer[]; page?: string; error?: string };
    if (!res.ok || !data.servers) return { error: data.error ?? failed };
    return { servers: data.servers, ...(data.page ? { page: data.page } : {}) };
  } catch {
    return { error: `${failed} — is the server running?` };
  }
}

/** Keep a site's MCP server, once it answers; a server that asks for a sign-in answers with the page to open. */
export const postJiraMcp = (site: string, url: string) =>
  send("POST", "/api/jira/mcp", { site, url }, "The MCP server was not added");

/** Connect to a site's server again: its tools, or the page a new sign-in goes on at. */
export const signInJiraMcp = (site: string) =>
  send("POST", "/api/jira/mcp/sign-in", { site }, "The MCP server was not reached");

/** Choose the tool that reads an issue — or, with an action, the one the Jira tab's hours use for it; blank is the one found by its name. */
export const putJiraMcpTool = (site: string, tool: string, action?: HoursAction) =>
  send("PUT", "/api/jira/mcp/tool", { site, tool, ...(action ? { action } : {}) }, "The tool was not saved");

export const deleteJiraMcp = (site: string) =>
  send("DELETE", "/api/jira/mcp", { site }, "The MCP server was not removed");

/** Whether text is an http(s) url. */
function isHttpUrl(text: string): boolean {
  try {
    return /^https?:$/.test(new URL(text.trim()).protocol);
  } catch {
    return false;
  }
}

/** Where a server stands, in a few words. */
function standing(server: JiraMcpServer): string {
  if (server.page) return "waiting for the sign-in in your browser";
  return server.signedIn ? "signed in" : "not signed in";
}

/** The sites read through an MCP server, each with its sign-in and Remove, and the form that adds one. */
export function JiraMcp({
  servers,
  onChange,
  open = (page) => void window.open(page, "_blank", "noopener"),
}: {
  servers: JiraMcpServer[];
  onChange: (servers: JiraMcpServer[]) => void;
  /** Open the sign-in page in the browser. */
  open?: (page: string) => void;
}) {
  const [site, setSite] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const cleanSite = normalizeJiraBase(site);
  const ready = cleanSite !== null && isHttpUrl(url);

  // While a sign-in waits for the browser, ask whether it has come back.
  const waits = servers.some((s) => s.page);
  useEffect(() => {
    if (!waits) return;
    const timer = setInterval(() => void fetchJiraMcp().then(onChange), SIGN_IN_POLL_MS);
    return () => clearInterval(timer);
  }, [waits, onChange]);

  /** Take an answer: the list as it is now, the sign-in page opened, or what went wrong said. */
  const take = (answer: JiraMcpAnswer): boolean => {
    if ("error" in answer) {
      setStatus(answer.error);
      return false;
    }
    onChange(answer.servers);
    if (answer.page && isHttpUrl(answer.page)) open(answer.page);
    return true;
  };

  const act = async (what: string, call: () => Promise<JiraMcpAnswer>) => {
    setBusy(what);
    setStatus(null);
    const done = take(await call());
    setBusy(null);
    return done;
  };

  const add = async () => {
    if (!ready) return;
    if (await act("add", () => postJiraMcp(cleanSite, url.trim()))) {
      setSite("");
      setUrl("");
    }
  };

  return (
    <div className="paste-token confluence-tokens jira-mcp">
      {servers.length > 0 && (
        <ul className="confluence-wikis jira-mcp-servers">
          {servers.map((s) => (
            <li key={s.site}>
              <span>
                <strong>{s.site}</strong>
                <span className="hint">
                  {" "}
                  — through {s.url}, {standing(s)}
                </span>
                {s.page && isHttpUrl(s.page) && (
                  <>
                    <br />
                    <span className="hint">
                      <a href={s.page} target="_blank" rel="noreferrer">
                        Open the sign-in page
                      </a>{" "}
                      if your browser did not.
                    </span>
                  </>
                )}
                {s.tools && (
                  <>
                    <br />
                    <label className="hint">
                      Reads an issue with{" "}
                      <select
                        aria-label={`The tool that reads an issue of ${s.site}`}
                        value={s.tool ?? ""}
                        onChange={(e) => void act(`tool ${s.site}`, () => putJiraMcpTool(s.site, e.target.value))}
                      >
                        <option value="">{s.tool || !s.reads ? "the tool found by its name" : `${s.reads} (found by its name)`}</option>
                        {s.tools.map((tool) => (
                          <option key={tool} value={tool}>
                            {tool}
                          </option>
                        ))}
                      </select>
                    </label>
                    {s.reads === null && (
                      <>
                        <br />
                        <span className="error">
                          {s.tool
                            ? `The server has no tool named ${s.tool} — choose another.`
                            : "None of the server's tools is named as one that reads an issue — choose it."}
                        </span>
                      </>
                    )}
                  </>
                )}
                {/* "The tools for hours can be chosen", and the two for a change to an issue (jira-pane.feature.md) */}
                {s.tools && s.hours && (
                  <details className="hint">
                    <summary>
                      Tools for the Jira tab
                      {HOURS_ACTIONS.some((a) => s.hours![a] === null) && " — some are missing"}
                    </summary>
                    <div className="jira-mcp-hours">
                      {HOURS_ACTIONS.map((action) => {
                        const chosen = s.chosen?.[action] ?? "";
                        const found = s.hours![action];
                        return (
                          <label key={action} style={{ display: "contents" }}>
                            <span>{ACTION_LABELS[action]}</span>
                            <select
                              aria-label={`The tool that ${ACTION_LABELS[action].toLowerCase()} on ${s.site}`}
                              value={chosen}
                              onChange={(e) => void act(`tool ${s.site}`, () => putJiraMcpTool(s.site, e.target.value, action))}
                            >
                              <option value="">{chosen ? "the tool found by its name" : found ? `${found} (found by its name)` : "none found — not available"}</option>
                              {s.tools!.map((tool) => (
                                <option key={tool} value={tool}>
                                  {tool}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      })}
                    </div>
                  </details>
                )}
                {s.error && (
                  <>
                    <br />
                    <span className="error">{s.error}</span>
                  </>
                )}
              </span>
              <button
                className="link"
                disabled={busy !== null}
                onClick={() => void act(`sign in ${s.site}`, () => signInJiraMcp(s.site))}
                aria-label={`${s.signedIn ? "Check" : "Sign in to"} the MCP server for ${s.site}`}
              >
                {busy === `sign in ${s.site}` ? "Connecting…" : s.signedIn ? "Check" : "Sign in"}
              </button>
              <button
                className="link"
                disabled={busy !== null}
                onClick={() => void act(`remove ${s.site}`, () => deleteJiraMcp(s.site))}
                aria-label={`Remove the MCP server for ${s.site}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <span className="settings-row-hint">
        {servers.length > 0 ? "Add another Jira site" : "Add a Jira site"} — its url and its MCP server&apos;s:
      </span>
      <div className="auth-row">
        <input
          aria-label="Jira url, for its MCP server"
          className="paste-token-host"
          value={site}
          onChange={(e) => setSite(e.target.value)}
          placeholder="https://jira.acme.com"
        />
        <input
          aria-label="MCP server url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void add();
          }}
          placeholder="https://mcp.acme.com/jira/mcp"
        />
        <button className="secondary" disabled={busy !== null || !ready} onClick={() => void add()}>
          {busy === "add" ? "Connecting…" : "Connect"}
        </button>
      </div>
      <span className="hint">
        The server is reached over HTTP (&quot;transport&quot;: &quot;http&quot;). When it asks for a sign-in, the page
        opens in your browser; what signs in is kept on this device only. The import writes nothing to Jira; the Jira tab writes worklogs and
        the changes to an issue its chat proposed, each only when you press the button that says so.
      </span>
      {status && <p className="error">{status}</p>}
    </div>
  );
}
