// Settings → Jira (specs/jira-integration/jira-plugin.feature.md): the
// section the plugin adds while it is on — the Jira sites and the MCP
// server each is reached through, and the form that adds one. Read from the
// plugin's routes when the section shows. The model the Jira tab's chat
// asks is no longer kept here (specs/jira-integration/jira-pane.feature.md
// "The chat asks the app's AI service"): the section says where it is. Not in the demo or the hosted
// app, which keep nothing on a device.

import { useEffect, useState } from "react";
import { JiraMcp, fetchJiraMcp, type JiraMcpServer } from "./JiraMcp";

export function JiraSettings() {
  const [servers, setServers] = useState<JiraMcpServer[]>([]);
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
          Model for the chat
          <span className="settings-row-hint">
            The Jira tab&apos;s chat field asks the model picked for
            &ldquo;Jira chat&rdquo; in Settings → AI — a model&apos;s own
            server added there, since the chat needs one that takes tools.
            The tab&apos;s lists and forms work without any.
          </span>
        </span>
      </div>
    </>
  );
}
