// The routes behind the Jira tab and Settings → Jira → Assistant models
// (specs/jira-integration/jira-pane.feature.md): the sites and what each
// lets the pane do, the user's open issues, the thread and what a button of
// the pane adds to it, a worklog's writes, a card's two answers, the
// chat — its answer streamed a JSON object a line — and the saved models.
// All of them the plugin's, there while it is mounted, and none in the
// hosted app or the demo ("Not in the demo or the hosted app").

import { randomUUID } from "node:crypto";
import { json, type Handler, type PluginSettings } from "@specdriven/host";
import type { Block, ChatEvent, PaneSite, PaneState, ThreadItem } from "../pane/protocol";
import { chat } from "./assistant";
import { failure } from "./blocks";
import { forgetConversation, remember, replaceBlock, threadItems } from "./conversation";
import { JiraError } from "./errors";
import { asksForSignIn, signedInAs, siteAbilities } from "./hours";
import { checkModel } from "./llm/check";
import { accessTo, clientFor, isRemote, listModels, normalizeModelUrl, pickModel, removeModel, saveModel } from "./llm/models";
import { LlmError } from "./llm/types";
import { canWith, pickHoursTools } from "./mcpHours";
import { listMcpServers, type McpServer } from "./mcpServers";
import { mcpSignInState } from "./mcpSignIn";
import { confirmProposal, deleteWork, dismissProposal, listMine, logWork, openIssue } from "./pane";

type Body = Record<string, unknown>;
const bodyOf = async (req: Request): Promise<Body> => {
  const body = (await req.json().catch(() => ({}))) as unknown;
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Body) : {};
};
const str = (value: unknown): string | undefined => (typeof value === "string" && value.trim() ? value.trim() : undefined);

/** A route's answer, or what it refused as the app's routes say a failure. */
const answering =
  (run: (req: Request, params: Record<string, string>) => Promise<unknown>): Handler =>
  async (req, params) => {
    try {
      return json(await run(req, params as Record<string, string>));
    } catch (e) {
      if (e instanceof LlmError) return json({ error: e.message, ...(e.details ? { details: e.details } : {}) }, e.status >= 400 && e.status < 600 ? e.status : 502);
      const { status, body } = failure(e);
      return json(body, status);
    }
  };

/** Sites whose server was asked for who is signed in since the app started. */
const asked = new Set<string>();

/** Forget which servers were asked: the next look at the sites asks again. */
export function forgetPaneState(): void {
  asked.clear();
}

/** A site as the pane lists it. The server is asked once; after that, what is known of its tools is enough. */
async function describe(server: McpServer): Promise<PaneSite> {
  const known = mcpSignInState(server.url).listed;
  if (known && asked.has(server.url)) {
    const can = canWith(pickHoursTools(known, server));
    return { base: server.site, user: signedInAs(server.url), can };
  }
  try {
    const { can, user } = await siteAbilities(server);
    asked.add(server.url);
    return { base: server.site, user, can };
  } catch (e) {
    const problem = asksForSignIn(e) ? "Its MCP server asks for a sign-in — sign in under Settings → Jira." : (e as Error).message;
    return { base: server.site, user: "", can: { list: false, read: false, add: false, edit: false, remove: false, comment: false, change: false }, problem };
  }
}

const blockItem = (block: Block): ThreadItem => ({ kind: "block", id: randomUUID(), block });

/** The pane's routes, as `[method, pattern, handler]`. */
export function paneRoutes(settings: PluginSettings): [string, string, Handler][] {
  /** Put a view in the thread: in the place of the block a button belonged to, or at its end. */
  const place = async (body: Body, block: Block) => {
    const at = str(body.blockId);
    if (!at || !(await replaceBlock(at, block))) await remember([blockItem(block)]);
    return { block };
  };

  return [
    [
      "GET",
      "/api/jira/pane",
      answering(async (): Promise<PaneState> => {
        const sites = await Promise.all((await listMcpServers(settings)).map(describe));
        return { sites, ...(await listModels(settings)) };
      }),
    ],
    ["GET", "/api/jira/pane/issues", answering(async (req) => ({ block: await listMine(settings, new URL(req.url).searchParams.get("site") ?? undefined) }))],
    ["GET", "/api/jira/pane/thread", answering(async () => ({ items: await threadItems() }))],
    [
      "DELETE",
      "/api/jira/pane/thread",
      answering(async () => {
        await forgetConversation();
        return { items: [] };
      }),
    ],
    // An issue opened from a list, or read again: "An issue shows its hours, its sub-tasks' and its worklogs".
    ["POST", "/api/jira/pane/thread/issue", answering(async (req) => {
      const body = await bodyOf(req);
      return place(body, await openIssue(settings, body.key, str(body.site)));
    })],
    // "Hours are logged from an issue's form": the form's own button is the user's yes.
    ["POST", "/api/jira/pane/worklog", answering(async (req) => {
      const body = await bodyOf(req);
      return place(body, await logWork(settings, body));
    })],
    ["DELETE", "/api/jira/pane/worklog", answering(async (req) => {
      const body = await bodyOf(req);
      return place(body, await deleteWork(settings, body));
    })],
    // "A proposed worklog is written only when confirmed", "An issue is changed only when confirmed".
    ["POST", "/api/jira/pane/proposals/:id", answering(async (req, { id }) => {
      const done = await confirmProposal(settings, id ?? "", await bodyOf(req));
      // The model reads, next time, what became of its card.
      await remember([], [{ role: "user", text: `(The user pressed the card's button. ${done.proposal.result}.)` }]);
      return done;
    })],
    ["DELETE", "/api/jira/pane/proposals/:id", answering(async (_req, { id }) => {
      const proposal = await dismissProposal(id ?? "");
      await remember([], [{ role: "user", text: "(The user dismissed the card. Nothing was written.)" }]);
      return { proposal };
    })],
    ["POST", "/api/jira/pane/chat", async (req) => {
      const body = await bodyOf(req);
      const said = str(body.text);
      const model = str(body.model);
      if (!said || said.length > 8000) return json({ error: "Write a message, of 8000 characters at most" }, 400);
      if (!model) return json({ error: "Set up a model in Settings → Jira" }, 400);
      await pickModel(settings, model);
      const encoder = new TextEncoder();
      // Stop reaches the model's server: the browser hung up, or the stream was cancelled.
      const stop = new AbortController();
      req.signal.addEventListener("abort", () => stop.abort(), { once: true });
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (event: ChatEvent) => {
            try {
              controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
            } catch {
              // Nobody is reading any more.
            }
          };
          await chat(settings, said, model, send, stop.signal).catch((e) => send({ type: "item", item: { kind: "error", id: randomUUID(), text: (e as Error).message } }));
          try {
            controller.close();
          } catch {
            // Closed by the reader.
          }
        },
        cancel() {
          stop.abort();
        },
      });
      return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
    }],
    ["GET", "/api/jira/models", answering(() => listModels(settings))],
    // "Models for the chat are kept in Settings".
    ["POST", "/api/jira/models", answering(async (req) => {
      const body = await bodyOf(req);
      const kind = body.kind === "anthropic" ? "anthropic" : body.kind === "openai" ? "openai" : null;
      if (!kind) throw new JiraError("Choose the kind of server: OpenAI-compatible or Anthropic", 400);
      const baseUrl = normalizeModelUrl(typeof body.baseUrl === "string" ? body.baseUrl : "", kind);
      if (!baseUrl) throw new JiraError("Enter the server's address, like http://localhost:1234/v1", 400);
      const model = str(body.model);
      if (!model || model.length > 200) throw new JiraError("Enter the model's name, as the server lists it", 400);
      const key = typeof body.key === "string" && body.key.length <= 1024 ? body.key.trim() : "";
      await saveModel(settings, { kind, baseUrl, model }, key);
      return listModels(settings);
    })],
    ["DELETE", "/api/jira/models", answering(async (req) => {
      const id = str((await bodyOf(req)).id);
      if (id) await removeModel(settings, id);
      return listModels(settings);
    })],
    // The models a server lists, for the form — before anything is saved.
    ["POST", "/api/jira/models/available", answering(async (req) => {
      const body = await bodyOf(req);
      const kind = body.kind === "anthropic" ? "anthropic" : "openai";
      const baseUrl = normalizeModelUrl(typeof body.baseUrl === "string" ? body.baseUrl : "", kind);
      if (!baseUrl) throw new JiraError("Enter the server's address, like http://localhost:1234/v1", 400);
      const key = str(body.key);
      const models = await clientFor({ kind, baseUrl, model: "", ...(key ? { key } : {}) }).models();
      return { models, remote: isRemote(baseUrl) };
    })],
    // "A model is checked before it is trusted with tools".
    ["POST", "/api/jira/models/check", answering(async (req) => {
      const access = await accessTo(settings, str((await bodyOf(req)).id) ?? "");
      if (!access) throw new JiraError("That model is not saved", 404);
      return checkModel(access);
    })],
  ];
}
