// The import dialog's own styles: the sources collected, then the proposed
// scenarios under review. The rest of the plugin's dialogs and settings reuse
// the app's classes. Added to the page as a <style> while the plugin is
// mounted (../client.tsx), so the plugin needs no CSS loader of the app's —
// and none of the app's import styles, which are its other imports'.

export const IMPORT_CSS = `
.import-dialog .import-sources {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.import-dialog .import-sources li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  min-width: 0;
}

.import-dialog .import-source-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.import-dialog .import-kind {
  flex: none;
  font-size: 0.6875rem;
  font-weight: 500;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  color: var(--text-2);
}

.import-dialog .import-add {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.import-dialog .import-add input {
  flex: 1 1 auto;
  min-width: 0;
}

.import-dialog .import-scenarios {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  max-height: min(40vh, 22rem);
  overflow-y: auto;
}

.import-dialog .import-scenarios li.dropped .import-scenario-name {
  color: var(--text-2);
  text-decoration: line-through;
}

.import-dialog .import-scenario-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.import-dialog .import-scenario-row input[type="checkbox"] {
  flex: none;
  margin: 0;
}

.import-dialog .import-scenario-name {
  flex: 1 1 auto;
  min-width: 0;
}

.import-dialog .import-scenario-body {
  margin: 0.25rem 0 0.5rem 1.75rem;
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.8125rem;
  white-space: pre-wrap;
  background: var(--surface-2);
  border-radius: var(--radius-sm);
}

.import-dialog .import-more {
  font-size: 0.8125rem;
  color: var(--text-2);
}
`;
