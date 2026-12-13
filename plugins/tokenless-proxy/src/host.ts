// The Tokenless proxy plugin's host half: browser sessions a person signs
// in to, each with a profile folder of its own and a local port that
// forwards HTTP calls through that browser's cookies,
//
//   curl http://localhost:8889/https://portal.example.com/api/some-endpoint
//
// and the routes the tab (and a script) opens, closes and edits them by.
// The routes exist only while the plugin is mounted; switching it off
// closes every browser and every port.
//
// Node APIs only: the same bundle runs in the Bun server and in the
// desktop app's Electron main process.

import {
  HOSTED_REFUSAL,
  isDemoMode,
  isHostedMode,
  json,
  type Context,
  type Handler,
  type HostConfig,
  type Params,
  type Plugin,
} from "@specdriven/host";
import { ConflictError, createManager, DraftError, NotFoundError, type SessionManager } from "./server/sessions";
import type { SessionDraft } from "./server/store";

export const ROUTE = "/api/tokenless-proxy/sessions";

/**
 * One manager for the process, however many times the plugin is mounted:
 * the ports and the profile folders belong to the computer. The last
 * unmount closes everything.
 */
let shared: { manager: SessionManager; mounts: number } | null = null;

function acquire(config: HostConfig | undefined): { manager: SessionManager; release: () => Promise<void> } {
  shared ??= {
    manager: createManager({
      playwrightPath: async () => {
        const path = (await config?.settings.read().catch((): Record<string, unknown> => ({})))?.playwrightPath;
        return typeof path === "string" && path.trim() ? path.trim() : null;
      },
    }),
    mounts: 0,
  };
  const mine = shared;
  mine.mounts += 1;
  return {
    manager: mine.manager,
    release: async () => {
      mine.mounts -= 1;
      if (mine.mounts > 0) return;
      if (shared === mine) shared = null;
      await mine.manager.closeAll();
    },
  };
}

/** Why the sessions are not offered here, or null. A browser on the server's computer is no use to a visitor of a hosted or demo app. */
function unavailable(): string | null {
  if (isHostedMode()) return HOSTED_REFUSAL;
  if (isDemoMode()) return "This is not available in the demo";
  return null;
}

type Work = (req: Request, params: Params) => Promise<Response>;

/** The module's errors as answers: 400 for a bad request, 404, 409, and 502 when a browser or a port would not start. */
const guarded =
  (work: Work): Handler =>
  async (req, params) => {
    const refused = unavailable();
    if (refused) return json({ error: refused }, 403);
    try {
      return await work(req, params);
    } catch (e) {
      const message = (e as Error).message || String(e);
      if (e instanceof DraftError) return json({ error: message }, 400);
      if (e instanceof NotFoundError) return json({ error: message }, 404);
      if (e instanceof ConflictError) return json({ error: message }, 409);
      return json({ error: message }, 502);
    }
  };

async function draftOf(req: Request): Promise<SessionDraft> {
  const body = (await req.json().catch(() => null)) as SessionDraft | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new DraftError("The request needs a JSON object.");
  return body;
}

const plugin: Plugin<Context, HostConfig | undefined> = {
  name: "tokenless-proxy",
  inject: ["routes"],
  apply(ctx, config) {
    const routes = ctx.need("routes");
    const { manager, release } = acquire(config);
    ctx.effect(() => release);
    const add = (method: string, pattern: string, work: Work) =>
      ctx.effect(() => routes.add(method, pattern, guarded(work)));

    add("GET", ROUTE, async () => json({ sessions: await manager.list() }));

    // `{ name, hosts?, port?, startUrl? }`; the port defaults to the next free one from 8888.
    add("POST", ROUTE, async (req) => json({ session: await manager.create(await draftOf(req)) }, 201));

    add("PUT", `${ROUTE}/:id`, async (req, params) =>
      json({ session: await manager.update(params.id ?? "", await draftOf(req)) }),
    );

    // Answers once the browser is up and the port forwards, which the first
    // time on a computer includes fetching playwright-core.
    add("POST", `${ROUTE}/:id/open`, async (_req, params) => json({ session: await manager.open(params.id ?? "") }));

    add("POST", `${ROUTE}/:id/close`, async (_req, params) => json({ session: await manager.close(params.id ?? "") }));

    // The calls through the session's port, newest first: the last 200, in
    // memory while the app runs. A call's whole request and answer by its id.
    add("GET", `${ROUTE}/:id/traces`, async (_req, params) => json({ traces: await manager.traces(params.id ?? "") }));

    add("GET", `${ROUTE}/:id/traces/:traceId`, async (_req, params) => {
      const traceId = Number(params.traceId);
      if (!Number.isInteger(traceId) || traceId < 1) throw new NotFoundError("That call is no longer kept.");
      return json({ trace: await manager.trace(params.id ?? "", traceId) });
    });

    add("DELETE", `${ROUTE}/:id/traces`, async (_req, params) => {
      await manager.clearTraces(params.id ?? "");
      return json({ ok: true });
    });

    // The session, its port and its profile folder: the sign-in goes with it.
    add("DELETE", `${ROUTE}/:id`, async (_req, params) => {
      await manager.remove(params.id ?? "");
      return json({ ok: true });
    });
  },
};

export default plugin;
