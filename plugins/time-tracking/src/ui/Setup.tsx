// ActivityWatch missing, stopped or not recording, and what to do about it
// from the tab: a button that installs it (or starts the one that is
// there), the install's progress, and the list of what has to hold for a
// day to be readable — each line passed, failed or not looked at yet. The
// pane shows it under a day that could not be read; Settings shows it under
// ActivityWatch's address.

import { useEffect } from "react";
import { Check as CheckIcon, Circle, Download, Play, X } from "lucide-react";
import { INSTALL_BUSY, formatMegabytes, type Check, type InstallView, type Validation } from "../shared";
import { setup, useSetup, type SetupStore } from "./setupStore";

/** What pressing the button does, said before it is pressed. */
export function installNote(view: InstallView): string {
  if (view.installed) return `ActivityWatch is on this computer (${view.installed}) but is not answering. This starts it.`;
  const size = view.sizeBytes ? ` (${formatMegabytes(view.sizeBytes)})` : "";
  const fetched = `This downloads ActivityWatch ${view.version}${size} from github.com/ActivityWatch and opens it only if it is the release this plugin was checked against`;
  return view.kind === "app"
    ? `${fetched}, then puts it in Applications and starts it.`
    : `${fetched}, then opens its installer for you to go through.`;
}

/** Where an install under way stands, or null when none is. */
export function progressLine(view: InstallView): string | null {
  switch (view.phase) {
    case "downloading":
      return view.totalBytes
        ? `Downloading ActivityWatch ${view.version}… ${formatMegabytes(view.receivedBytes ?? 0)} of ${formatMegabytes(view.totalBytes)}`
        : `Downloading ActivityWatch ${view.version}…`;
    case "installing":
      return "Putting ActivityWatch in Applications…";
    case "starting":
      return view.kind === "installer" ? "Opening ActivityWatch’s installer…" : "Starting ActivityWatch…";
    default:
      return null;
  }
}

/** Whether ActivityWatch itself is what does not answer — the one thing installing or starting it helps. */
export function serverDown(validation: Validation | null): boolean {
  return validation?.checks.find((c) => c.id === "server")?.ok === false;
}

/** What the person is waiting on while the check repeats. */
export function waitingLine(store: SetupStore): string | null {
  if (store.gaveUp) return "Still not recording. Check again once the lines below are seen to.";
  if (!store.watching) return null;
  if (store.view?.phase === "started" && store.view.kind === "installer" && serverDown(store.validation)) {
    return "Go through ActivityWatch’s installer, then start ActivityWatch if it does not start by itself. Checking every few seconds…";
  }
  return "Waiting for ActivityWatch to record… checking every few seconds.";
}

function CheckLine({ check }: { check: Check }) {
  const state = check.ok === null ? "waiting" : check.ok ? "ok" : "failed";
  const Icon = check.ok === null ? Circle : check.ok ? CheckIcon : X;
  const said = state === "ok" ? "Passed" : state === "failed" ? "Failed" : "Not checked yet";
  return (
    <li className={`tt-check tt-check-${state}`}>
      <Icon size={13} role="img" aria-label={said} />
      <span>
        <span className="tt-check-label">{check.label}</span>
        {check.hint && <span className="tt-check-hint">{check.hint}</span>}
      </span>
    </li>
  );
}

/** The list of what was found. */
export function SetupChecks({ validation }: { validation: Validation | null }) {
  if (!validation) return null;
  return (
    <ul className="tt-checks" aria-label="ActivityWatch checks">
      {validation.checks.map((check) => (
        <CheckLine key={check.id} check={check} />
      ))}
    </ul>
  );
}

/** Install or start, check, stop: whichever apply now. */
export function SetupActions({ store, onReady }: { store: SetupStore; onReady?: () => void }) {
  const { view, validation } = store;
  // Nothing to act on where the plugin's routes refuse (a hosted app).
  if (!view) return null;
  const installing = INSTALL_BUSY.includes(view.phase);
  const offer = view.supported && serverDown(validation) && !installing && !store.watching;
  return (
    <div className="tt-setup-actions">
      {offer && (
        <button type="button" className="btn btn-primary" onClick={() => void setup.install(onReady)}>
          {view.installed ? <Play size={13} aria-hidden="true" /> : <Download size={13} aria-hidden="true" />}
          {view.installed ? "Start ActivityWatch" : "Install ActivityWatch"}
        </button>
      )}
      {store.watching ? (
        <button type="button" className="btn btn-secondary" onClick={() => setup.stop()}>
          Stop checking
        </button>
      ) : (
        <button type="button" className="btn btn-secondary" disabled={installing || store.checking} onClick={() => void setup.check(onReady)}>
          {store.checking ? "Checking…" : "Check ActivityWatch"}
        </button>
      )}
    </div>
  );
}

/** The sentences around the buttons: what installing does, how far it is, why it stopped. */
export function SetupNote({ store }: { store: SetupStore }) {
  const { view, validation } = store;
  if (!view) return null;
  const progress = progressLine(view);
  const waiting = waitingLine(store);
  const down = serverDown(validation);
  return (
    <>
      {progress && (
        <p className="tt-progress" role="status">
          <Download size={13} aria-hidden="true" /> {progress}
        </p>
      )}
      {view.phase === "failed" && (
        <p className="error">
          {view.error}{" "}
          <a href={view.page} target="_blank" rel="noreferrer">
            Get ActivityWatch {view.version} yourself
          </a>
        </p>
      )}
      {waiting && (
        <p className="hint" role="status">
          {waiting}
        </p>
      )}
      {!progress && !store.watching && down && view.supported && <p className="hint">{installNote(view)}</p>}
      {!progress && down && !view.supported && (
        <p className="hint">
          The plugin does not install ActivityWatch on this kind of computer.{" "}
          <a href={view.page} target="_blank" rel="noreferrer">
            Get ActivityWatch {view.version}
          </a>
          , start it, then check again.
        </p>
      )}
    </>
  );
}

/** The whole of it, as the pane shows it under a day that could not be read. */
export function ActivityWatchSetup({ onReady }: { onReady?: () => void }) {
  const store = useSetup();
  useEffect(() => {
    void setup.load(onReady);
    void setup.check();
    return () => setup.stop();
    // Once per mount: `onReady` is the pane's own reload, the same each render in what it does.
  }, []);
  return (
    <div className="tt-setup">
      <SetupNote store={store} />
      <SetupActions store={store} onReady={onReady} />
      <SetupChecks validation={store.validation} />
    </div>
  );
}
