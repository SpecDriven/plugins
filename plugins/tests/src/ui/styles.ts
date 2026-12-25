// The Tests pane's own styles: result badges, progress bars, the pickers and
// the runner. Its tables, chips, menus and sidebar rows are the app's classes
// (`tests-table` and its kin, which the GitHub issues share). Added to the
// page as a <style> while the plugin is mounted (../client.tsx), so the
// plugin needs no CSS loader of the app's.

export const TESTS_CSS = `
/* A verdict as a coloured word: passed green, failed red, blocked amber,
   skipped grey, untested an outline. */
.result-badge {
  display: inline-block;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  border: 1px solid transparent;
  white-space: nowrap;
}

.result-badge.passed {
  color: var(--status-published);
  background: color-mix(in srgb, var(--status-published) 14%, transparent);
}

.result-badge.failed {
  color: var(--danger-fg);
  background: var(--danger-bg);
}

.result-badge.blocked {
  color: var(--status-proposed);
  background: color-mix(in srgb, var(--status-proposed) 16%, transparent);
}

.result-badge.skipped {
  color: var(--text-2);
  background: var(--hover);
}

.result-badge.untested {
  color: var(--text-3);
  border-color: var(--border);
}

.result-badge.muted {
  opacity: 0.7;
}

.progress {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.progress-bar {
  display: flex;
  width: 7rem;
  height: 6px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--hover);
  border: 1px solid var(--border);
}

.progress-seg {
  display: block;
  height: 100%;
}

.progress-seg.passed {
  background: var(--status-published);
}

.progress-seg.failed {
  background: var(--danger-solid);
}

.progress-seg.blocked {
  background: var(--status-proposed);
}

.progress-seg.skipped {
  background: var(--text-3);
}

.progress-seg.untested {
  background: transparent;
}

.progress-text {
  font-size: 0.6875rem;
  color: var(--text-2);
  white-space: nowrap;
}

.priority-chip {
  font-size: 0.6875rem;
  font-weight: 600;
}

.priority-chip.high {
  color: var(--danger-fg);
}

.priority-chip.medium {
  color: var(--status-proposed);
}

.priority-chip.low {
  color: var(--text-3);
}

.ref-chip a {
  color: inherit;
  text-decoration: none;
  max-width: 18rem;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ref-chip a:hover {
  color: var(--accent-strong);
}

.chip-x {
  display: inline-flex;
  border: none;
  background: none;
  color: var(--text-3);
  padding: 0.1rem;
  margin-left: 0.1rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.chip-x:hover {
  color: var(--danger-fg);
  background: var(--danger-bg);
}

/* Inside the table's cell, never the cell itself: a flex <td> is not as tall
   as its row, and the line under it steps up. */
.refs-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.refs-cell .chip {
  height: 1.3rem;
  font-size: 0.6875rem;
}

.refs-row .props-label {
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-3);
  margin-right: 0.2rem;
}

.ref-picker,
.case-picker {
  min-width: 22rem;
  max-width: 30rem;
}

.ref-picker-body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* A text field with the look of the app's own, which it gives only to those in
   its dialogs and settings; a size down, for a table's row. */
.tests-input {
  box-sizing: border-box;
  width: 100%;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  color: var(--text-1);
  font: inherit;
  font-size: 0.8125rem;
}

.tests-input::placeholder {
  color: var(--text-3);
}

.tests-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

/* A finished run's comments. */
.tests-input:read-only {
  background: var(--surface-1);
  border-color: var(--border);
  color: var(--text-2);
}

.ref-picker-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 18rem;
  overflow: auto;
  font-size: 0.8125rem;
}

.ref-picker-list ul {
  list-style: none;
  margin: 0;
  padding: 0 0 0 1.4rem;
}

.ref-picker-row {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.15rem 0;
}

.ref-picker-row label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
}

.ref-picker-twist {
  border: none;
  background: none;
  color: var(--text-3);
  display: inline-flex;
  padding: 0.1rem;
  cursor: pointer;
}

.case-pick {
  border: none;
  background: none;
  color: var(--text-1);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.3rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: left;
  width: 100%;
  font-size: inherit;
}

.case-pick:hover {
  background: var(--hover);
}

/* The runner's verdict control: five options in one segmented row; the
   chosen one takes its status colour. */
.result-seg {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.result-opt {
  border: none;
  border-right: 1px solid var(--border);
  background: transparent;
  color: var(--text-2);
  font-size: 0.6875rem;
  font-weight: 500;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
  border-radius: 0;
}

.result-opt:last-child {
  border-right: none;
}

.result-opt:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text-1);
}

.result-opt:disabled {
  cursor: default;
  opacity: 0.6;
}

.result-opt.on.passed {
  background: var(--status-published);
  color: #fff;
}

.result-opt.on.failed {
  background: var(--danger-solid);
  color: #fff;
}

.result-opt.on.blocked {
  background: var(--status-proposed);
  color: #fff;
}

.result-opt.on.skipped {
  background: var(--text-2);
  color: var(--surface-0);
}

.result-opt.on.untested {
  background: var(--surface-1);
  color: var(--text-1);
}

.result-comment {
  min-width: 10rem;
}

.result-row:focus {
  outline: 2px solid var(--ring);
  outline-offset: -2px;
}

.runner-hint {
  margin: 0;
}

.runner-hint kbd {
  font: inherit;
  font-size: 0.6875rem;
  padding: 0 0.3rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-1);
}

.run-state {
  font-size: 0.75rem;
  color: var(--status-proposed);
  white-space: nowrap;
}

.run-state.finished {
  color: var(--text-2);
}

/* The ⋯ button's menu drops from the button, not from the window. */
.tests-more-anchor {
  position: relative;
  display: inline-flex;
}

/* To the pane's foot, so a short list does not cut its rows' menus off. */
.tests-fill {
  flex: 1 1 auto;
}

/* The "Add cases" popover opens from the section's right edge; anchored on
   the left it would push the scrolling pane sideways. */
.tests-add-anchor .popover {
  left: auto;
  right: 0;
}

@media (max-width: 47.99rem) {
  .progress-bar {
    width: 4rem;
  }
}
`;
