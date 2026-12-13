// Settings → Time tracking: where ActivityWatch and LM Studio answer on
// this computer, which of LM Studio's models links activities to tasks, and
// how short an activity may be before it is left off a day's list. Each
// field is saved as it is left, through the plugin's route, and each
// server's row says whether it is answering there.

import { useEffect, useState } from "react";
import { toast } from "@specdriven/client";
import { DEFAULT_SETTINGS, MAX_MIN_SECONDS, type ServiceState, type Status, type TimeSettings as Settings } from "../shared";
import { SetupActions, SetupChecks, SetupNote } from "./Setup";
import { setup, useSetup } from "./setupStore";
import { ROUTE, call, fetchSettings, saveSettings } from "./store";

/** What a server's row says under its hint. */
export function serviceLine(name: string, state: ServiceState | undefined, detail?: string): string {
  if (!state) return `Checking ${name}…`;
  if (!state.ok) return state.error ?? `${name} is not answering.`;
  return `Answering${detail ? `: ${detail}` : "."}`;
}

/** A text field saved on blur or Enter; only a value that changed is sent. */
function AddressField({ label, value, fallback, onSave }: { label: string; value: string; fallback: string; onSave: (next: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const next = draft.trim();
    if (next !== value) onSave(next);
    // Emptied, the field goes back to the default the plugin then uses.
    if (!next) setDraft(fallback);
  };
  return (
    <input
      type="text"
      aria-label={label}
      spellCheck={false}
      placeholder={fallback}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}

export function TimeSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<Status | null>(null);
  // A change that was refused puts the fields back to what is kept.
  const [attempt, setAttempt] = useState(0);
  const [seconds, setSeconds] = useState(String(DEFAULT_SETTINGS.minSeconds));

  const check = () =>
    call<Status>(`${ROUTE}/status`).then(setStatus, () => setStatus(null));

  const installing = useSetup();

  useEffect(() => {
    let live = true;
    void fetchSettings().then((kept) => {
      if (live && kept) {
        setSettings(kept);
        setSeconds(String(kept.minSeconds));
      }
    });
    void check();
    void setup.load(check);
    void setup.check();
    return () => {
      live = false;
      setup.stop();
    };
  }, []);

  const save = (patch: Partial<Settings>) =>
    saveSettings(patch).then(
      (kept) => {
        setSettings(kept);
        setSeconds(String(kept.minSeconds));
        void check();
        // The address may have changed: what was found at the old one no longer stands.
        void setup.check();
      },
      (e: Error) => {
        toast.error(e.message);
        setSeconds(String(settings.minSeconds));
        setAttempt((n) => n + 1);
      },
    );

  const commitSeconds = () => {
    const n = Number(seconds);
    if (seconds.trim() === "" || !Number.isFinite(n)) return setSeconds(String(settings.minSeconds));
    const next = Math.min(MAX_MIN_SECONDS, Math.max(0, Math.round(n)));
    setSeconds(String(next));
    if (next !== settings.minSeconds) void save({ minSeconds: next });
  };

  const aw = status?.activityWatch;
  const lm = status?.lmStudio;
  const models = lm?.models ?? [];
  const awDetail = [aw?.version ? `ActivityWatch ${aw.version}` : "", aw?.hostname ? `on ${aw.hostname}` : ""].filter(Boolean).join(" ");

  return (
    <>
      <label className="settings-row">
        <span className="settings-row-label">
          ActivityWatch address
          <span className="settings-row-hint">
            ActivityWatch records which app and window is in front on this computer. The plugin reads a day from its window and AFK
            watchers and writes nothing to it. The default is {DEFAULT_SETTINGS.activityWatchUrl}.
          </span>
          <span className={`settings-row-hint tt-service${aw && !aw.ok ? " tt-service-down" : ""}`}>{serviceLine("ActivityWatch", aw, awDetail)}</span>
        </span>
        <AddressField
          key={`aw-${attempt}`}
          label="ActivityWatch address"
          value={settings.activityWatchUrl}
          fallback={DEFAULT_SETTINGS.activityWatchUrl}
          onSave={(next) => void save({ activityWatchUrl: next })}
        />
      </label>
      <div className="settings-row tt-setup-row">
        <div className="settings-row-label">
          ActivityWatch on this computer
          <span className="settings-row-hint">
            Whether ActivityWatch is running and recording window titles, which is what a day is read from. Where it is not there, the
            plugin can install it.
          </span>
          <SetupNote store={installing} />
          <SetupChecks validation={installing.validation} />
        </div>
        <SetupActions store={installing} onReady={() => void check()} />
      </div>
      <label className="settings-row">
        <span className="settings-row-label">
          LM Studio address
          <span className="settings-row-hint">
            The model that links activities to tasks runs in LM Studio, with its local server started. A day’s window titles and your
            tasks’ names and first lines are sent to this address and nowhere else. The default is {DEFAULT_SETTINGS.lmStudioUrl}.
          </span>
          <span className={`settings-row-hint tt-service${lm && !lm.ok ? " tt-service-down" : ""}`}>
            {serviceLine("LM Studio", lm, lm?.model ? `asking ${lm.model}` : undefined)}
          </span>
        </span>
        <AddressField
          key={`lm-${attempt}`}
          label="LM Studio address"
          value={settings.lmStudioUrl}
          fallback={DEFAULT_SETTINGS.lmStudioUrl}
          onSave={(next) => void save({ lmStudioUrl: next })}
        />
      </label>
      <label className="settings-row">
        <span className="settings-row-label">
          Model
          <span className="settings-row-hint">
            Which of LM Studio’s models to ask. Left to LM Studio, it is the one that is loaded, or the first it lists. A model of 7B
            parameters or more links more reliably than a smaller one.
          </span>
        </span>
        <select aria-label="Model" value={settings.model} onChange={(e) => void save({ model: e.target.value })}>
          <option value="">Whichever LM Studio has loaded</option>
          {settings.model && !models.includes(settings.model) && <option value={settings.model}>{settings.model} (not in LM Studio now)</option>}
          {models.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </label>
      <label className="settings-row">
        <span className="settings-row-label">
          Shortest activity listed (seconds)
          <span className="settings-row-hint">
            A window that was in front for less than this in a day is not listed and not sent to the model; its time counts as not
            linked. The default is {DEFAULT_SETTINGS.minSeconds}.
          </span>
        </span>
        <input
          type="number"
          aria-label="Shortest activity listed, in seconds"
          min={0}
          max={MAX_MIN_SECONDS}
          step={10}
          value={seconds}
          onChange={(e) => setSeconds(e.target.value)}
          onBlur={commitSeconds}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
    </>
  );
}
