// The Jira pane's conversation
// (specs/jira-integration/jira-pane.feature.md "The conversation stays on
// this device"): what the pane's thread shows — the user's messages, the
// model's words, the views — and the same conversation as the model reads
// it. Kept in memory while the plugin is mounted and in a secret store of
// the plugin's, on this device only: a 0600 file under the app's home, or
// OS-encrypted on the desktop — never settings.yaml or the data repo, since
// it holds what the user's issues say. "New chat" forgets it.

import type { SecretStore } from "@specdriven/host";
import type { Block, ThreadItem } from "../pane/protocol";
import type { LlmMessage } from "./llm/types";

/** The most the thread shows, and the most of the conversation the model is sent. */
export const MOST_ITEMS = 200;
export const MOST_MESSAGES = 60;
/** The most that is written to the device. */
export const MOST_BYTES = 400_000;

interface Conversation {
  items: ThreadItem[];
  messages: LlmMessage[];
}

const FIELD = "conversation";

let store: SecretStore | null = null;
let now: Conversation | null = null;
// One write at a time, the last one last.
let writing: Promise<unknown> = Promise.resolve();

/** Where the conversation is kept: the plugin's secret store while it is mounted. Forgets what is in memory. */
export function setChatSecrets(next: SecretStore | null): void {
  store = next;
  now = null;
}

/** A card not answered when the app closed is no longer one to press. */
function expire(items: ThreadItem[]): ThreadItem[] {
  return items.map((item) =>
    item.kind === "block" && (item.block.kind === "proposal" || item.block.kind === "change") && item.block.state === "open"
      ? { ...item, block: { ...item.block, state: "expired" as const } }
      : item,
  );
}

async function read(): Promise<Conversation> {
  if (now) return now;
  let kept: Conversation = { items: [], messages: [] };
  try {
    const raw = (await store?.load())?.[FIELD];
    const parsed = raw ? (JSON.parse(raw) as Partial<Conversation>) : null;
    if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.messages)) {
      kept = { items: expire(parsed.items), messages: parsed.messages };
    }
  } catch {
    // What cannot be read is a conversation not started.
  }
  now = kept;
  return kept;
}

/** The conversation from its first message a user wrote: a tool's answer is never left without the turn that asked for it. */
function fromUserMessage(messages: LlmMessage[]): LlmMessage[] {
  const first = messages.findIndex((m) => m.role === "user");
  return first === -1 ? [] : messages.slice(first);
}

function trimmed(c: Conversation): Conversation {
  let items = c.items.slice(-MOST_ITEMS);
  let messages = fromUserMessage(c.messages.slice(-MOST_MESSAGES));
  // Too much to keep: the oldest half goes, until it fits.
  while (JSON.stringify({ items, messages }).length > MOST_BYTES && (items.length > 1 || messages.length > 1)) {
    items = items.slice(Math.ceil(items.length / 2));
    messages = fromUserMessage(messages.slice(Math.ceil(messages.length / 2)));
  }
  return { items, messages };
}

function save(): Promise<void> {
  const next = writing.then(async () => {
    if (!store || !now) return;
    now = trimmed(now);
    if (now.items.length === 0 && now.messages.length === 0) await store.clear();
    else await store.save({ [FIELD]: JSON.stringify(now) });
  });
  writing = next.catch(() => {});
  return next;
}

/** What the pane's thread shows. */
export const threadItems = async (): Promise<ThreadItem[]> => (await read()).items;

/** The conversation as the model reads it. */
export const modelMessages = async (): Promise<LlmMessage[]> => (await read()).messages;

/** Add to the thread, and to what the model reads. */
export async function remember(items: ThreadItem[], messages: LlmMessage[] = []): Promise<void> {
  const c = await read();
  c.items.push(...items);
  c.messages.push(...messages);
  await save();
}

/** The block of an id in the thread, or null. */
export async function blockOf(id: string): Promise<Block | null> {
  const item = (await read()).items.find((i) => i.kind === "block" && i.block.id === id);
  return item?.kind === "block" ? item.block : null;
}

/** Put a block in the place of the one with an id; false when the thread has none. */
export async function replaceBlock(id: string, block: Block): Promise<boolean> {
  const c = await read();
  const at = c.items.findIndex((i) => i.kind === "block" && i.block.id === id);
  if (at === -1) return false;
  c.items[at] = { kind: "block", id: c.items[at]!.id, block };
  await save();
  return true;
}

/** "New chat": forget the conversation. */
export async function forgetConversation(): Promise<void> {
  now = { items: [], messages: [] };
  await save();
}
