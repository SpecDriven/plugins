// The sessions as they are kept: one JSON file and one browser profile
// folder per session, on this computer only.
//
//   ~/.specdriven/tokenless-proxy/sessions.json
//   ~/.specdriven/tokenless-proxy/profiles/<id>/     a Chrome user-data folder
//   ~/.specdriven/tokenless-proxy/runtime/…          playwright-core (runtime.ts)
//
// Outside every data repository on purpose: a profile holds the cookies of
// a signed-in browser and must never be committed or pushed. The sessions
// belong to the computer, so every window of the app lists the same ones.

import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { normalizeHost } from "./hosts";

export interface SessionRecord {
  /** The profile folder's name; never changes, so a rename keeps the sign-in. */
  id: string;
  name: string;
  /** The local port that forwards through this session's browser. */
  port: number;
  /** The sites the port may call (hosts.ts). */
  hosts: string[];
  /** A page the browser opens on, usually the site's sign-in. */
  startUrl?: string;
}

/** What a create or an update may carry; unknown shapes are refused. */
export interface SessionDraft {
  name?: unknown;
  port?: unknown;
  hosts?: unknown;
  startUrl?: unknown;
}

/** A request the caller got wrong: answered with 400, the message shown as it is. */
export class DraftError extends Error {}

export const DEFAULT_BASE_PORT = 8888;

/** The first port a new session is offered. */
export function basePort(): number {
  const n = Number(process.env.TOKENLESS_PROXY_BASE_PORT);
  return Number.isInteger(n) && n >= 1024 && n <= 65000 ? n : DEFAULT_BASE_PORT;
}

/** The plugin's folder on this computer. */
export function proxyHome(): string {
  return join(process.env.SPECDRIVEN_HOME || join(homedir(), ".specdriven"), "tokenless-proxy");
}

export function profileDir(id: string): string {
  return join(proxyHome(), "profiles", id);
}

const sessionsFile = () => join(proxyHome(), "sessions.json");

function isRecord(value: unknown): value is SessionRecord {
  const r = value as SessionRecord | null;
  return (
    !!r &&
    typeof r === "object" &&
    typeof r.id === "string" &&
    /^[a-z0-9-]+$/.test(r.id) &&
    typeof r.name === "string" &&
    Number.isInteger(r.port) &&
    Array.isArray(r.hosts) &&
    r.hosts.every((h) => typeof h === "string")
  );
}

/** The kept sessions, in the order they were made. A missing file is none. */
export async function readSessions(): Promise<SessionRecord[]> {
  let text: string;
  try {
    text = await readFile(sessionsFile(), "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  const parsed = JSON.parse(text) as { sessions?: unknown };
  return Array.isArray(parsed.sessions) ? parsed.sessions.filter(isRecord) : [];
}

/** Written beside the file and moved over it, so a crash leaves the old list. */
export async function writeSessions(sessions: SessionRecord[]): Promise<void> {
  await mkdir(proxyHome(), { recursive: true });
  const tmp = `${sessionsFile()}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify({ sessions }, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, sessionsFile());
}

export function newSessionId(): string {
  return `s-${randomBytes(4).toString("hex")}`;
}

function nameOf(value: unknown, others: SessionRecord[]): string {
  if (typeof value !== "string" || !value.trim()) throw new DraftError("A session needs a name.");
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length > 60) throw new DraftError("A session's name is 60 characters at most.");
  if (others.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
    throw new DraftError(`There is already a session named “${name}”.`);
  }
  return name;
}

function portOf(value: unknown, others: SessionRecord[]): number {
  const port = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new DraftError("A port is a number from 1024 to 65535.");
  }
  const holder = others.find((s) => s.port === port);
  if (holder) throw new DraftError(`Port ${port} belongs to the session “${holder.name}”.`);
  return port;
}

function hostsOf(value: unknown): string[] {
  if (!Array.isArray(value)) throw new DraftError("The allowed hosts are a list.");
  const hosts: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") throw new DraftError("An allowed host is text.");
    if (!entry.trim()) continue;
    const host = normalizeHost(entry);
    if (!host) throw new DraftError(`“${entry.trim()}” is not a host. Write it like portal.example.com or *.example.com.`);
    if (!hosts.includes(host)) hosts.push(host);
  }
  if (hosts.length > 50) throw new DraftError("A session allows 50 hosts at most.");
  return hosts;
}

function startUrlOf(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new DraftError("The start page is a url.");
  const text = value.trim();
  if (!text) return undefined;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    throw new DraftError(`“${text}” is not a url.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DraftError("The start page is an http or https url.");
  }
  return url.href;
}

/** A new session from what a create carries; `port` is the one offered when none is asked for. */
export function draftSession(draft: SessionDraft, existing: SessionRecord[], port: number): SessionRecord {
  const startUrl = startUrlOf(draft.startUrl);
  return {
    id: newSessionId(),
    name: nameOf(draft.name, existing),
    port: draft.port === undefined || draft.port === null ? port : portOf(draft.port, existing),
    hosts: draft.hosts === undefined ? [] : hostsOf(draft.hosts),
    ...(startUrl ? { startUrl } : {}),
  };
}

/** `session` with what an update carries; fields it does not name stay. */
export function patchSession(session: SessionRecord, draft: SessionDraft, existing: SessionRecord[]): SessionRecord {
  const others = existing.filter((s) => s.id !== session.id);
  const next: SessionRecord = { ...session };
  if (draft.name !== undefined) next.name = nameOf(draft.name, others);
  if (draft.port !== undefined) next.port = portOf(draft.port, others);
  if (draft.hosts !== undefined) next.hosts = hostsOf(draft.hosts);
  if (draft.startUrl !== undefined) {
    const startUrl = startUrlOf(draft.startUrl);
    if (startUrl) next.startUrl = startUrl;
    else delete next.startUrl;
  }
  return next;
}

/** Whether nothing on this computer listens on `port` at `address`. A family the computer lacks counts as free. */
function bindable(port: number, address: string): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createServer();
    probe.once("error", (e: NodeJS.ErrnoException) => resolve(e.code !== "EADDRINUSE" && e.code !== "EACCES"));
    probe.listen(port, address, () => probe.close(() => resolve(true)));
  });
}

/** Whether a session could listen on `port` now, on both loopback addresses. */
export async function portFree(port: number): Promise<boolean> {
  return (await bindable(port, "127.0.0.1")) && (await bindable(port, "::1"));
}

/**
 * The port a new session gets: the first from the base (8888) that no
 * session holds and nothing else on the computer listens on.
 */
export async function nextPort(
  existing: SessionRecord[],
  free: (port: number) => Promise<boolean> = portFree,
): Promise<number> {
  const held = new Set(existing.map((s) => s.port));
  for (let port = basePort(); port <= 65535; port++) {
    if (held.has(port)) continue;
    if (await free(port)) return port;
  }
  throw new Error("No free port was found.");
}
