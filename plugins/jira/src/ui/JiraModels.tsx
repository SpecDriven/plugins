import { useEffect, useState } from "react";
import type { AssistantModel } from "../pane/protocol";

// Settings → Jira, "Models for the chat"
// (specs/jira-integration/jira-pane.feature.md "Models for the chat are
// kept in Settings", "A model is checked before it is trusted with tools",
// "A model outside this device is said to be one"): the models the Jira
// tab's chat field can ask — a server that speaks the OpenAI chat
// completions API, LM Studio on this machine by default, or Anthropic's —
// each with a Check that asks it to call a tool, and the form that adds
// one. A key is sent to the plugin once and never comes back.

/** LM Studio's local server, as it starts. */
export const LM_STUDIO_URL = "http://localhost:1234/v1";
export const ANTHROPIC_URL = "https://api.anthropic.com";

type Kind = AssistantModel["kind"];
type Listed = { models: AssistantModel[] };
type Check = { ok: boolean; message: string };

async function send<T>(method: string, path: string, body?: unknown): Promise<T | { error: string }> {
  try {
    const res = await fetch(path, {
      method,
      ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) return { error: data.error ?? `The app answered ${res.status}` };
    return data;
  } catch {
    return { error: "The app did not answer — is it running?" };
  }
}

export async function fetchJiraModels(): Promise<AssistantModel[]> {
  const answer = await send<Listed>("GET", "/api/jira/models");
  return "error" in answer ? [] : (answer.models ?? []);
}

/** Whether an address is this machine's: what is asked of any other leaves the device. */
export function onThisDevice(baseUrl: string): boolean {
  try {
    const { hostname } = new URL(baseUrl.trim());
    return hostname === "localhost" || hostname === "[::1]" || hostname === "::1" || /^127\./.test(hostname) || hostname.endsWith(".localhost");
  } catch {
    return true;
  }
}

const KIND_LABEL: Record<Kind, string> = { openai: "OpenAI-compatible", anthropic: "Anthropic" };

/** What leaves the device with a model that is not on it. */
export const REMOTE_NOTICE = "This address is not on this device: what you ask, and the Jira issues the model is shown, are sent to it.";

export function JiraModels({ models, onChange }: { models: AssistantModel[]; onChange: (models: AssistantModel[]) => void }) {
  const [kind, setKind] = useState<Kind>("openai");
  const [baseUrl, setBaseUrl] = useState(LM_STUDIO_URL);
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  /** The models the server at the address lists, once asked. */
  const [offered, setOffered] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, Check>>({});

  const pickKind = (next: Kind) => {
    setKind(next);
    setBaseUrl(next === "anthropic" ? ANTHROPIC_URL : LM_STUDIO_URL);
    setOffered(null);
    setModel("");
  };

  const list = async () => {
    setBusy("list");
    setStatus(null);
    const answer = await send<{ models: string[] }>("POST", "/api/jira/models/available", { kind, baseUrl, ...(key ? { key } : {}) });
    setBusy(null);
    if ("error" in answer) return setStatus(answer.error);
    setOffered(answer.models);
    if (!model && answer.models[0]) setModel(answer.models[0]);
    if (answer.models.length === 0) setStatus("The server lists no model — load one, or type its name.");
  };

  const add = async () => {
    if (!model.trim()) return;
    setBusy("add");
    setStatus(null);
    const answer = await send<Listed>("POST", "/api/jira/models", { kind, baseUrl, model, key });
    setBusy(null);
    if ("error" in answer) return setStatus(answer.error);
    onChange(answer.models);
    setModel("");
    setKey("");
  };

  const remove = async (id: string) => {
    setBusy(`remove ${id}`);
    const answer = await send<Listed>("DELETE", "/api/jira/models", { id });
    setBusy(null);
    if ("error" in answer) return setStatus(answer.error);
    onChange(answer.models);
  };

  const check = async (id: string) => {
    setBusy(`check ${id}`);
    const answer = await send<Check>("POST", "/api/jira/models/check", { id });
    setBusy(null);
    setChecks((was) => ({ ...was, [id]: "error" in answer ? { ok: false, message: answer.error } : answer }));
  };

  return (
    <div className="paste-token confluence-tokens jira-models">
      {models.length > 0 && (
        <ul className="confluence-wikis">
          {models.map((m) => (
            <li key={m.id}>
              <span>
                <strong>{m.model}</strong>
                <span className="hint">
                  {" "}
                  — {KIND_LABEL[m.kind]}, {m.baseUrl}
                  {m.hasKey && ", with a key"}
                  {m.remote && ", not on this device"}
                </span>
                {checks[m.id] && (
                  <>
                    <br />
                    <span className={checks[m.id]!.ok ? "hint" : "error"}>{checks[m.id]!.message}</span>
                  </>
                )}
              </span>
              <button className="link" disabled={busy !== null} onClick={() => void check(m.id)} aria-label={`Check that ${m.model} calls tools`}>
                {busy === `check ${m.id}` ? "Checking…" : "Check"}
              </button>
              <button className="link" disabled={busy !== null} onClick={() => void remove(m.id)} aria-label={`Remove the model ${m.model}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <span className="settings-row-hint">{models.length > 0 ? "Add another model" : "Add a model"} — its server and its name:</span>
      <div className="auth-row">
        <select aria-label="The kind of model server" value={kind} onChange={(e) => pickKind(e.target.value as Kind)}>
          <option value="openai">OpenAI-compatible (LM Studio, …)</option>
          <option value="anthropic">Anthropic</option>
        </select>
        <input
          aria-label="Model server address"
          className="paste-token-host"
          value={baseUrl}
          onChange={(e) => {
            setBaseUrl(e.target.value);
            setOffered(null);
          }}
          placeholder={LM_STUDIO_URL}
        />
        <input
          aria-label="Model server key"
          type="password"
          autoComplete="off"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={kind === "anthropic" ? "API key" : "API key (none for LM Studio)"}
        />
      </div>
      <div className="auth-row">
        {offered && offered.length > 0 ? (
          <select aria-label="Model" value={model} onChange={(e) => setModel(e.target.value)}>
            {offered.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : (
          <input
            aria-label="Model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void add();
            }}
            placeholder="The model's name, as the server lists it"
          />
        )}
        <button className="secondary" disabled={busy !== null || !baseUrl.trim()} onClick={() => void list()}>
          {busy === "list" ? "Asking…" : "List models"}
        </button>
        <button className="secondary" disabled={busy !== null || !model.trim() || !baseUrl.trim()} onClick={() => void add()}>
          {busy === "add" ? "Saving…" : "Add"}
        </button>
      </div>
      {!onThisDevice(baseUrl) && <span className="hint jira-model-remote">{REMOTE_NOTICE}</span>}
      <span className="hint">
        The model must call tools: press Check once it is added. It only asks the plugin for views and proposes worklogs and changes to
        an issue — it never writes to Jira. A key is kept on this device only.
      </span>
      {status && <p className="error">{status}</p>}
    </div>
  );
}

/** The models, read when the section shows. */
export function useJiraModels(): [AssistantModel[], (models: AssistantModel[]) => void] {
  const [models, setModels] = useState<AssistantModel[]>([]);
  useEffect(() => {
    let live = true;
    void fetchJiraModels().then((next) => {
      if (live) setModels(next);
    });
    return () => {
      live = false;
    };
  }, []);
  return [models, setModels];
}
