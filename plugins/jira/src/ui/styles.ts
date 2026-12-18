// The Jira tab's own styles: the thread, its views and the chat field at
// its foot. Settings → Jira reuses the app's settings classes. Added to the
// page as a <style> while the plugin is mounted (../client.tsx), so the
// plugin needs no CSS loader of the app's.

export const JIRA_CSS = `
.jira-pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  font-size: 0.8125rem;
}

.jira-thread {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.jira-thread > * {
  width: 100%;
  max-width: 54rem;
  margin: 0 auto;
}

.jira-pane-off {
  padding: 1rem;
}

.jira-block {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-1);
  padding: 0.75rem 0.9rem;
}

.jira-block h3 {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
}

.jira-block h4 {
  margin: 0.75rem 0 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-2);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.jira-issue-head {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
}

.jira-issue-head h3 {
  flex: 1;
  min-width: 0;
}

.jira-issue-total {
  margin: 0.4rem 0 0;
}

.jira-issue-total strong {
  font-size: 1.125rem;
}

.jira-issues {
  width: 100%;
  margin-top: 0.4rem;
  border-collapse: collapse;
}

.jira-issues th {
  text-align: left;
  font-weight: 500;
  color: var(--text-2);
  padding: 0.2rem 0.5rem 0.2rem 0;
  border-bottom: 1px solid var(--border);
}

.jira-issues td {
  padding: 0.3rem 0.5rem 0.3rem 0;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.jira-issues td:first-child {
  white-space: nowrap;
}

.jira-issues tr:last-child td {
  border-bottom: none;
}

.jira-issues .jira-num {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  padding-right: 0;
}

.jira-worklogs {
  list-style: none;
  margin: 0;
  padding: 0;
}

.jira-worklogs li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding: 0.25rem 0;
  border-bottom: 1px solid var(--border);
}

.jira-worklogs li:last-child {
  border-bottom: none;
}

.jira-worklog-time {
  min-width: 4.5rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.jira-worklog-what {
  flex: 1;
  min-width: 0;
}

.jira-log-form,
.jira-worklog-editing,
.jira-proposal-buttons {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.6rem;
}

.jira-worklog-fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 0.4rem;
  min-width: 0;
}

.jira-worklog-fields input {
  height: 1.75rem;
  padding: 0 0.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
}

.jira-worklog-fields .jira-time {
  width: 6rem;
}

.jira-worklog-fields .jira-comment {
  flex: 1;
  min-width: 10rem;
}

.jira-danger,
button.link.jira-danger {
  color: var(--danger-fg);
}

.jira-proposal {
  border-color: var(--accent);
}

.jira-proposal-done,
.jira-proposal-dismissed,
.jira-proposal-expired {
  border-color: var(--border);
}

.jira-proposal-state {
  margin: 0.5rem 0 0;
  color: var(--text-2);
}

.jira-proposal-done .jira-proposal-state {
  color: var(--status-published, var(--text-1));
}

.jira-change {
  display: grid;
  gap: 0.5rem;
  margin: 0.6rem 0 0;
}

.jira-change dt {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 0.75rem;
  color: var(--text-2);
}

.jira-change dd {
  margin: 0.15rem 0 0;
}

.jira-change textarea,
.jira-change pre {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
  line-height: 1.4;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.jira-change textarea {
  resize: vertical;
}

.jira-change pre {
  border-color: var(--border);
  background: transparent;
}

.jira-change .jira-change-json {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 0.75rem;
}

.jira-block-foot {
  margin: 0.6rem 0 0;
  font-size: 0.75rem;
}

.jira-said {
  align-self: flex-end;
  width: auto;
  max-width: min(40rem, 85%);
  margin: 0 0 0 auto;
  padding: 0.45rem 0.75rem;
  border-radius: var(--radius-md);
  background: var(--accent-soft);
  white-space: pre-wrap;
}

.jira-thread > .jira-said {
  width: auto;
  margin-right: max(0px, calc((100% - 54rem) / 2));
}

.jira-answer,
.jira-note {
  margin-top: 0;
  margin-bottom: 0;
  white-space: pre-wrap;
  line-height: 1.5;
}

.jira-composer {
  padding: 0.6rem 1rem 0.8rem;
  border-top: 1px solid var(--border);
}

.jira-composer-box {
  max-width: 54rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-lg, 10px);
  background: var(--surface-2);
}

.jira-composer-box:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

.jira-composer-box[data-disabled] {
  background: var(--surface-1);
}

.jira-composer textarea {
  width: 100%;
  max-height: 40vh;
  padding: 0.6rem 0.75rem 0.3rem;
  border: none;
  background: transparent;
  color: var(--text-1);
  font: inherit;
  line-height: 1.45;
  resize: none;
}

.jira-composer textarea:focus {
  outline: none;
}

.jira-composer-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.3rem 0.5rem 0.45rem 0.75rem;
}

.jira-composer-bar select {
  max-width: 18rem;
  height: 1.6rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font: inherit;
}

/* The AI service's picker is laid out for a Settings row: here it sits at the bar's start, as wide as its menus. */
.jira-composer-bar .ai-picker {
  flex: 0 1 auto;
  justify-content: flex-start;
}

.jira-composer-gap {
  flex: 1;
}

.jira-sidebar {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.75rem;
  font-size: 0.8125rem;
}

.jira-sidebar h4 {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: var(--text-2);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.jira-sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}

.jira-sidebar li {
  display: grid;
}

.jira-mcp-hours {
  display: grid;
  grid-template-columns: max-content minmax(0, 20rem);
  gap: 0.2rem 0.6rem;
  align-items: center;
  margin-top: 0.3rem;
}
`;
