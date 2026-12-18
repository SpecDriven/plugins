// The routes behind the Jira tab
// (specs/jira-integration/jira-pane.feature.md): the sites and what each
// lets the pane do, the user's open issues, the thread and what a button of
// the pane adds to it, a worklog's writes, a card's two answers, and the
// chat — its answer streamed a JSON object a line, asked of the model the
// app's AI service settles the chat on. All of them the plugin's, there while it is mounted, and none in the
// hosted app or the demo ("Not in the demo or the hosted app").

import { randomUUID } from "node:crypto";
import { json, type AiHandle, type Handler, type PluginSettings } from "@specdriven/host";
import type { Block, ChatEvent, PaneSite, PaneState, ThreadItem } from "../pane/protocol";
import { chat } from "./assistant";
import { failure } from "./blocks";
import { forgetConversation, remember, replaceBlock, threadItems } from "./conversation";
import { asksForSignIn, signedInAs, siteAbilities } from "./hours";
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

/** The pane's routes, as `[method, pattern, handler]`. `model`: the chat's use of the AI service. */
export function paneRoutes(settings: PluginSettings, model: Pick<AiHandle, "turn">): [string, string, Handler][] {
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
        return { sites };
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
      if (!said || said.length > 8000) return json({ error: "Write a message, of 8000 characters at most" }, 400);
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
  ];
}
