// Settings → Jira (specs/jira-integration/jira-plugin.feature.md): the
// section the plugin adds while it is on — the Jira sites this device holds
// a token for and the form that adds one, the sites read through an MCP
// server instead, and the pause between the plugin's calls to a site. Read
// from the plugin's routes when the section shows. Not in the demo or the
// hosted app, which keep no device tokens.

import { useEffect, useState } from "react";
import { toast } from "@specdriven/client";
import { JiraMcp, fetchJiraMcp, type JiraMcpServer } from "./JiraMcp";
import { DEFAULT_JIRA_PAUSE_SECONDS, JiraPause, fetchJiraPause, saveJiraPause } from "./JiraPause";
import { JiraTokens, fetchJiraTokens, type JiraSite } from "./JiraToken";

export function JiraSettings() {
  const [sites, setSites] = useState<JiraSite[]>([]);
  const [servers, setServers] = useState<JiraMcpServer[]>([]);
  const [pause, setPause] = useState(DEFAULT_JIRA_PAUSE_SECONDS);
  useEffect(() => {
    let live = true;
    void fetchJiraTokens().then((next) => {
      if (live) setSites(next);
    });
    void fetchJiraMcp().then((next) => {
      if (live) setServers(next);
    });
    void fetchJiraPause().then((next) => {
      if (live) setPause(next);
    });
    return () => {
      live = false;
    };
  }, []);
  // A pause that could not be saved is said, and the field goes back to the one kept.
  const [attempt, setAttempt] = useState(0);
  const save = (seconds: number) =>
    saveJiraPause(seconds).then(setPause, (e: Error) => {
      toast.error(e.message);
      setAttempt((n) => n + 1);
    });
  return (
    <>
      <div className="settings-row">
        <span className="settings-row-label">
          Jira personal access tokens
          <span className="settings-row-hint">
            With a token for the site, "Import from Jira…" in a folder's ⋯ menu reads Jira issues into a new feature.
            With Confluence on too, the combined "Import from Jira/Wiki…" reads both.
          </span>
          <JiraTokens sites={sites} onChange={setSites} />
        </span>
      </div>
      <div className="settings-row">
        <span className="settings-row-label">
          Jira through an MCP server
          <span className="settings-row-hint">
            Where Jira&apos;s own API takes no token, a Jira MCP server reads the issues instead. A site listed here is
            read through its server, whether or not it also has a token.
          </span>
          <JiraMcp servers={servers} onChange={setServers} />
        </span>
      </div>
      <JiraPause key={attempt} seconds={pause} onSave={save} />
    </>
  );
}
