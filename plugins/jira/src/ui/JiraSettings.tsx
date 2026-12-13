// Settings → Jira (specs/jira-integration/jira-plugin.feature.md): the
// section the plugin adds while it is on — the Jira sites and the MCP
// server each is reached through, the form that adds one, and the models
// the Jira tab's chat asks (specs/jira-integration/jira-pane.feature.md). Read from the
// plugin's routes when the section shows. Not in the demo or the hosted
// app, which keep nothing on a device.

import { useEffect, useState } from "react";
import { JiraMcp, fetchJiraMcp, type JiraMcpServer } from "./JiraMcp";
import { JiraModels, useJiraModels } from "./JiraModels";

export function JiraSettings() {
  const [servers, setServers] = useState<JiraMcpServer[]>([]);
  const [models, setModels] = useJiraModels();
  useEffect(() => {
    let live = true;
    void fetchJiraMcp().then((next) => {
      if (live) setServers(next);
    });
    return () => {
      live = false;
    };
  }, []);
  return (
    <>
      <div className="settings-row">
        <span className="settings-row-label">
          Jira sites
          <span className="settings-row-hint">
            Jira is reached through a Jira MCP server, signed in to at your
            browser. With a site here, "Import from Jira…" in a folder&apos;s ⋯
            menu reads its issues into a new feature, and the Jira tab shows the
            hours logged on your issues.
          </span>
          <JiraMcp servers={servers} onChange={setServers} />
        </span>
      </div>
      <div className="settings-row">
        <span className="settings-row-label">
          Models for the chat
          <span className="settings-row-hint">
            The Jira tab&apos;s chat field asks one of these. The tab&apos;s
            lists and forms work without any.
          </span>
          <JiraModels models={models} onChange={setModels} />
        </span>
      </div>
    </>
  );
}
