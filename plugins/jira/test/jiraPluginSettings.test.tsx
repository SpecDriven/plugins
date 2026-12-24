// The Jira plugin's browser half (specs/jira-integration/jira-plugin
// .feature.md "Jira is on while the plugin is on", "A Jira site can be read
// through an MCP server"): Settings → Jira is the plugin's section, there
// while the plugin is on and never in the demo or the hosted app; and the
// sites reached through an MCP server, as static markup, with what their
// form sends the plugin.

import { afterEach, describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CORE_SETTINGS_ORDER, sectionsAfter, settingsSections, visibleSettingsSections } from "@specdriven/app/src/plugins/client/settings";
import jiraClient from "../src/client";
import { JiraMcp, deleteJiraMcp, fetchJiraMcp, postJiraMcp, putJiraMcpTool, signInJiraMcp, type JiraMcpServer } from "../src/ui/JiraMcp";
import { JiraSettings } from "../src/ui/JiraSettings";
import { manifest, mountJiraClient } from "./app";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const JIRA = { base: "https://jira.acme.com", user: "David V" };
let unmount: (() => Promise<void>) | null = null;
/** The browser half mounted or not, as the client loader mounts an installed plugin while it is on. */
const jiraOn = async (on: boolean) => {
  await unmount?.();
  unmount = on ? await mountJiraClient({ demo: false }) : null;
};

afterEach(async () => {
  await jiraOn(false);
});

describe("Settings → Jira is the plugin's section", () => {
  const section = () => settingsSections.list().find((s) => s.id === "jira");

  test("the browser half goes by the id package.json names", () => {
    expect(manifest.id).toBe("jira");
    expect(jiraClient.name).toBe(manifest.id);
  });

  test("there while the plugin is on, after qTest and before Confluence, and gone with it", async () => {
    expect(section()).toBeUndefined();
    await jiraOn(true);
    expect(section()?.title).toBe("Jira");
    // Drawn after one of the app's own sections, qTest's until 0.1.344.
    const own = Object.keys(CORE_SETTINGS_ORDER) as (keyof typeof CORE_SETTINGS_ORDER)[];
    expect(own.flatMap((after) => sectionsAfter(settingsSections.list(), after)).map((s) => s.id)).toContain("jira");
    // Confluence's section is at 800, the app's own up to 0.1.327 and its plugin's since.
    expect(section()!.order).toBeLessThan(800);
    await jiraOn(false);
    expect(section()).toBeUndefined();
  });

  test("not in the demo or the hosted app", async () => {
    await jiraOn(true);
    const shown = (ctx: { demo: boolean; hosted: boolean }) =>
      visibleSettingsSections(settingsSections.list(), ctx).some((s) => s.id === "jira");
    expect(shown({ demo: false, hosted: false })).toBe(true);
    expect(shown({ demo: true, hosted: false })).toBe(false);
    expect(shown({ demo: false, hosted: true })).toBe(false);
  });
});

describe("the section", () => {
  test("it holds the sites reached through an MCP server, and no token or pause", () => {
    const markup = html(<JiraSettings />);
    expect(markup).toContain("Jira sites");
    expect(markup).toContain("Jira is reached through a Jira MCP server");
    expect(markup).not.toContain("personal access token");
    expect(markup).not.toContain("Pause between calls");
  });
});

// "A Jira site can be read through an MCP server", "An MCP server is signed
// in to at the browser", "The tool that reads an issue can be chosen": the
// row under the tokens, and its calls to the plugin's routes.
describe("the MCP servers", () => {
  const MCP = "https://mcp.acme.com/jira/mcp";
  const server = (more: Partial<JiraMcpServer> = {}): JiraMcpServer => ({ site: "https://jira.acme.com", url: MCP, signedIn: true, ...more });
  const realFetch = globalThis.fetch;
  let sent: { url: string; method: string; body: unknown }[] = [];
  const answer = (res: () => Response | Error) => {
    sent = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      sent.push({ url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const r = res();
      if (r instanceof Error) throw r;
      return r;
    }) as unknown as typeof fetch;
  };
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("the section offers a site's url and its MCP server's", () => {
    const markup = html(<JiraMcp servers={[]} onChange={noop} />);
    expect(markup).toContain('aria-label="Jira url, for its MCP server"');
    expect(markup).toContain('aria-label="MCP server url"');
    expect(markup).toMatch(/<button class="secondary" disabled="">Connect<\/button>/);
    expect(markup).toContain("&quot;transport&quot;: &quot;http&quot;");
    expect(markup).toContain("the page opens in your browser");
    expect(markup).toContain("kept on this device only");
  });

  test("lists each site with its server and where its sign-in stands, each with Sign in or Check, and Remove", () => {
    const markup = html(
      <JiraMcp
        servers={[server(), server({ site: "https://acme.com/jira", signedIn: false }), server({ site: "https://jira.other.com", signedIn: false, page: "https://sso.acme.com/authorize?state=s" })]}
        onChange={noop}
      />,
    );
    expect(markup).toContain(`<strong>https://jira.acme.com</strong><span class="hint"> — through ${MCP}, signed in</span>`);
    expect(markup).toContain(`<strong>https://acme.com/jira</strong><span class="hint"> — through ${MCP}, not signed in</span>`);
    expect(markup).toContain("waiting for the sign-in in your browser");
    expect(markup).toContain('<a href="https://sso.acme.com/authorize?state=s" target="_blank" rel="noreferrer">Open the sign-in page</a>');
    expect(markup).toContain('aria-label="Check the MCP server for https://jira.acme.com">Check</button>');
    expect(markup).toContain('aria-label="Sign in to the MCP server for https://acme.com/jira">Sign in</button>');
    expect(markup).toContain('aria-label="Remove the MCP server for https://jira.acme.com"');
    expect(markup).toContain("Add another Jira site");
    // What a server offers is not shown until it has been asked.
    expect(markup).not.toContain("<select");
  });

  test("a sign-in page that is no web address is given no link", () => {
    const markup = html(<JiraMcp servers={[server({ signedIn: false, page: "javascript:alert(1)" })]} onChange={noop} />);
    expect(markup).not.toContain("javascript:");
    expect(markup).not.toContain("Open the sign-in page");
  });

  test("the tool that reads an issue is the one found by its name until another is chosen, and a server with none says so", () => {
    const tools = ["jira_search", "jira_get_issue"];
    const found = html(<JiraMcp servers={[server({ tools, reads: "jira_get_issue" })]} onChange={noop} />);
    expect(found).toContain('<select aria-label="The tool that reads an issue of https://jira.acme.com">');
    expect(found).toContain('<option value="" selected="">jira_get_issue (found by its name)</option>');
    expect(found).toContain('<option value="jira_search">jira_search</option>');
    const chosen = html(<JiraMcp servers={[server({ tools, tool: "jira_search", reads: "jira_search" })]} onChange={noop} />);
    expect(chosen).toContain('<option value="">the tool found by its name</option>');
    expect(chosen).toContain('<option value="jira_search" selected="">jira_search</option>');
    const none = html(<JiraMcp servers={[server({ tools: ["jira_search"], reads: null })]} onChange={noop} />);
    expect(none).toContain("None of the server&#x27;s tools is named as one that reads an issue — choose it.");
    const gone = html(<JiraMcp servers={[server({ tools, tool: "fetch_story", reads: null })]} onChange={noop} />);
    expect(gone).toContain("The server has no tool named fetch_story — choose another.");
    const failed = html(<JiraMcp servers={[server({ signedIn: false, error: "The sign-in was refused" })]} onChange={noop} />);
    expect(failed).toContain('<span class="error">The sign-in was refused</span>');
  });

  test("the list is read from the plugin, empty when it cannot be", async () => {
    answer(() => Response.json({ servers: [server()] }));
    expect(await fetchJiraMcp()).toEqual([server()]);
    expect(sent).toEqual([{ url: "/api/jira/mcp", method: "GET", body: undefined }]);
    answer(() => Response.json({ error: "Not found" }, { status: 404 }));
    expect(await fetchJiraMcp()).toEqual([]);
    answer(() => new Error("offline"));
    expect(await fetchJiraMcp()).toEqual([]);
  });

  test("adding, signing in, choosing a tool and removing each go to the plugin, and what it refuses is said", async () => {
    const page = "https://sso.acme.com/authorize?state=s";
    answer(() => Response.json({ servers: [server({ signedIn: false, page })], page }));
    expect(await postJiraMcp("https://jira.acme.com", MCP)).toEqual({ servers: [server({ signedIn: false, page })], page });
    expect(sent).toEqual([{ url: "/api/jira/mcp", method: "POST", body: { site: "https://jira.acme.com", url: MCP } }]);
    answer(() => Response.json({ servers: [server()] }));
    expect(await signInJiraMcp("https://jira.acme.com")).toEqual({ servers: [server()] });
    expect(sent).toEqual([{ url: "/api/jira/mcp/sign-in", method: "POST", body: { site: "https://jira.acme.com" } }]);
    await putJiraMcpTool("https://jira.acme.com", "jira_get_issue");
    expect(sent.at(-1)).toEqual({ url: "/api/jira/mcp/tool", method: "PUT", body: { site: "https://jira.acme.com", tool: "jira_get_issue" } });
    await deleteJiraMcp("https://jira.acme.com");
    expect(sent.at(-1)).toEqual({ url: "/api/jira/mcp", method: "DELETE", body: { site: "https://jira.acme.com" } });
    answer(() => Response.json({ error: "No MCP server answers at https://mcp.acme.com/x (HTTP 404) — check the url." }, { status: 400 }));
    expect(await postJiraMcp("https://jira.acme.com", "https://mcp.acme.com/x")).toEqual({
      error: "No MCP server answers at https://mcp.acme.com/x (HTTP 404) — check the url.",
    });
    answer(() => new Error("offline"));
    expect(await signInJiraMcp("https://jira.acme.com")).toEqual({ error: "The MCP server was not reached — is the server running?" });
  });
});
