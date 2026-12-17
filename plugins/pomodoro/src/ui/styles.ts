// The Pomodoro's styles (moved from the app's src/frontend/index.css):
// the bar, its header icon, the rail chip and the Settings section's
// fields. They lean on the shell's own classes — `ibtn`, `rail-btn`,
// `aside.rail`, `switch`, `hint` — so the timer looks like the app around it.

export const POMODORO_CSS = `
/* The four interval lengths in a 2×2 grid, each a caption over a number. */
.pomodoro-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem 0.8rem;
}

.pomodoro-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8125rem;
  color: var(--text-1);
}

.pomodoro-field > span:first-child {
  font-size: 0.75rem;
  color: var(--text-2);
}

.pomodoro-field input[type="number"],
.pomodoro-field select {
  width: 100%;
  min-width: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-1);
  color: var(--text-1);
  font: inherit;
  font-size: 0.8125rem;
}

.pomodoro-field input[type="number"]:focus-visible,
.pomodoro-field select:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--ring);
}

/* The sound: a select and the ▶ that previews it, side by side. */
.sound-pick {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.sound-pick select {
  flex: 1;
}

/* The tick switch: caption and hint left, the switch right (a settings row). */
.pomodoro-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.8125rem;
  color: var(--text-1);
  cursor: pointer;
}

.pomodoro-switch-row > span:first-child {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.pomodoro-switch-row .hint {
  font-size: 0.75rem;
  color: var(--text-3);
}

/* The Pomodoro bar, under the sidebar header where its icon opens it: phase,
   clock, progress, the cycle's dots, and the one action the moment allows.
   The aside's own flex gap spaces it, so it carries no margin of its own. */
.pomodoro-bar {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  flex: none;
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  font-size: 0.75rem;
}

/* No timer running: the bar is one wide button that starts a pomodoro, with
   the ⋯ for the settings tucked in the corner the way the running bar has it. */
.pomodoro-bar.idle {
  flex-direction: row;
  align-items: center;
  gap: 0.25rem;
  padding: 0.3rem 0.35rem;
  background: transparent;
  border-style: dashed;
}

.pomodoro-start {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.4rem;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.pomodoro-start:hover {
  background: var(--surface-3);
  color: var(--text-1);
}

.pomodoro-start-mins {
  margin-left: auto;
  color: var(--text-3);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.pomodoro-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pomodoro-phase {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--text-2);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.pomodoro-clock {
  font-family: var(--font-mono);
  font-size: 1.25rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--text-1);
  line-height: 1.2;
}

.pomodoro-progress {
  height: 3px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}

.pomodoro-progress > i {
  display: block;
  height: 100%;
  background: var(--accent);
  transition: width 0.5s linear;
}

.pomodoro-bar.break .pomodoro-progress > i {
  background: var(--status-published);
}

.pomodoro-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pomodoro-dots {
  display: inline-flex;
  gap: 0.25rem;
}

.pomodoro-dots .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  border: 1px solid var(--text-3);
}

.pomodoro-dots .dot.on {
  background: var(--accent);
  border-color: var(--accent);
}

.pomodoro-total {
  color: var(--text-3);
  font-size: 0.6875rem;
}

.pomodoro-actions {
  display: flex;
  gap: 0.35rem;
}

.pomodoro-actions > button {
  flex: 1;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-2);
  font-size: 0.75rem;
  font-weight: 500;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}

.pomodoro-actions > button:hover:not(:disabled) {
  background: var(--hover);
  border-color: var(--border-strong);
  color: var(--text-1);
}

.pomodoro-actions > button.next {
  border-color: var(--accent);
  color: var(--accent-strong);
}

.pomodoro-actions > button:disabled {
  opacity: 0.6;
}

/* The bar sits near the top of the sidebar now, so its ⋯ menu drops down
   rather than popping up the way it did at the foot. */
.pomodoro-menu {
  position: absolute;
  top: calc(100% + 0.35rem);
  right: 0;
  min-width: 10rem;
}

/* Fold the bar away. Sits left of the ⋯ in the running bar's head and at the
   end of the idle bar; quiet until the bar is hovered, like the ⋯. */
.pomodoro-hide-btn {
  flex: none;
}

/* The header's icon, left of the coding agent's Bot: the whole feature when
   the bar is closed, carrying the clock while a pomodoro runs so closing the
   bar never hides the timer. An .ibtn, so it sits in the header's icon row;
   the clock makes it wider than a square when there is one. */
.pomodoro-toggle {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  width: auto;
  flex-shrink: 0;
}

/* A pomodoro is running: the clock, in the same tabular mono as the rail chip. */
.pomodoro-toggle-clock {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--accent-strong);
}

.pomodoro-toggle.break .pomodoro-toggle-clock {
  color: var(--status-published);
}

.pomodoro-toggle.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

/* An interval just ended: the bar pulses on the accent tint three times. */
.pomodoro-bar.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

@keyframes pomodoro-flash {
  50% {
    background: var(--accent-soft);
    border-color: var(--accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pomodoro-bar.flash,
  .pomodoro-toggle.flash {
    animation: none;
    border-color: var(--accent);
  }
}

/* The collapsed sidebar's chip: the clock alone, in the rail's button. */
aside.rail .rail-btn.pomodoro-chip {
  width: auto;
  padding: 0 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.625rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--accent-strong);
}

/* Idle: the plain rail icon, since there is no time to show yet. */
aside.rail .rail-btn.pomodoro-chip.idle {
  padding: 0;
  color: inherit;
}

aside.rail .rail-btn.pomodoro-chip.break {
  color: var(--status-published);
}

aside.rail .rail-btn.pomodoro-chip.flash {
  animation: pomodoro-flash 600ms ease-out 3;
}

`;
