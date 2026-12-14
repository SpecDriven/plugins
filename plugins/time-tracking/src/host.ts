// The Time tracking plugin's host half: a day's computer activity, read
// from ActivityWatch on this computer, linked to the Tasks plugin's tasks
// by a language model running in LM Studio on this computer, and the time
// those links add up to per task.
//
//   GET    /api/time-tracking/status              are the two servers there
//   GET    /api/time-tracking/settings            their addresses, the model
//   PUT    /api/time-tracking/settings
//   GET    /api/time-tracking/days                the days that hold links
//   GET    /api/time-tracking/days/:day           a day's report
//   POST   /api/time-tracking/days/:day/infer     ask the model about the next few activities
//   PUT    /api/time-tracking/days/:day/link      link one activity by hand
//   DELETE /api/time-tracking/days/:day/link      forget one activity's link
//   DELETE /api/time-tracking/days/:day/links     forget what the model decided that day
//   GET    /api/time-tracking/install             what the plugin can install here, and an install under way
//   POST   /api/time-tracking/install             install ActivityWatch, or start the one that is there
//   GET    /api/time-tracking/check               is ActivityWatch there, and recording what a day needs
//
// Nothing is written to ActivityWatch, to the tasks or to the data folder:
// the links are kept on this computer (server/store.ts). The window titles
// of a day go to LM Studio's address and nowhere else. ActivityWatch
// itself is installed only when the person asks (server/install.ts).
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
  type RouteRegistry,
} from "@specdriven/host";
import { isDay, type AfkUse, type Day, type DayReport, type InferStep, type Status, type TimelineSpan, type TimeSettings } from "./shared";
import { activityKey, listActivities, type Listed } from "./server/activities";
import { awDay, awSource } from "./server/activitywatch";
import { UpstreamError } from "./server/http";
import { BATCH_SIZE, MAX_EXAMPLES, inferBatch, type Example } from "./server/infer";
import { UnsupportedError, installView, startInstall } from "./server/install";
import { chooseModel, lmJson, lmModels } from "./server/lmstudio";
import { buildReport } from "./server/report";
import { DraftError, settingsOf, settingsPatch } from "./server/settings";
import { dayLinks, linkedDays, putLinks, removeLinks, type DayLinks, type StoredLink } from "./server/store";
import { readTasks, type TaskInfo } from "./server/tasks";
import { validate } from "./server/validate";

export const ROUTE = "/api/time-tracking";

/** A day's activities, listed, and what the report draws besides. */
interface Recorded {
  listed: Listed;
  recorded: { timeline: TimelineSpan[]; afk: AfkUse };
}

/** Something the request asks for that is not there to give: answered with 409. */
class NotReadyError extends Error {}

/** Why the plugin is not offered here, or null. ActivityWatch on the server's computer says nothing about a visitor's day. */
function unavailable(): string | null {
  if (isHostedMode()) return HOSTED_REFUSAL;
  if (isDemoMode()) return "This is not available in the demo";
  return null;
}

type Work = (req: Request, params: Params) => Promise<Response>;
type DirWork = (dir: string, req: Request, params: Params) => Promise<Response>;

const errorMessage = (e: unknown) => (e as Error).message || String(e);

function dayOfParams(params: Params): Day {
  const day = params.day ?? "";
  if (!isDay(day)) throw new DraftError("A day is named like 2026-12-12.");
  return day;
}

async function bodyOf(req: Request): Promise<Record<string, unknown>> {
  const body = (await req.json().catch(() => null)) as unknown;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new DraftError("The request needs a JSON object.");
  return body as Record<string, unknown>;
}

/** The activity a request names by its app and title. */
function activityOf(body: Record<string, unknown>): { app: string; title: string } {
  if (typeof body.app !== "string" || !body.app || typeof body.title !== "string") {
    throw new DraftError("An activity is named by its app and its title.");
  }
  return { app: body.app, title: body.title };
}

const plugin: Plugin<Context, HostConfig> = {
  name: "time-tracking",
  inject: ["routes", "data"],
  apply(ctx, config) {
    const routes: RouteRegistry = ctx.need("routes");
    const data = ctx.need("data");
    const settings = async (): Promise<TimeSettings> => settingsOf(await config.settings.read());

    /** The plugin's errors as answers: 400 for a bad request, 409 for what is not ready, 502 when a server does not answer. */
    const guarded =
      (work: Work): Handler =>
      async (req, params) => {
        const refused = unavailable();
        if (refused) return json({ error: refused }, 403);
        try {
          return await work(req, params);
        } catch (e) {
          const status =
            e instanceof DraftError ? 400 : e instanceof NotReadyError || e instanceof UnsupportedError ? 409 : e instanceof UpstreamError ? 502 : 500;
          return json({ error: errorMessage(e) }, status);
        }
      };
    const add = (method: string, pattern: string, work: Work) => ctx.effect(() => routes.add(method, pattern, guarded(work)));
    /** A route about a day: its links are the open data folder's. */
    const addDay = (method: string, pattern: string, work: DirWork) =>
      add(method, pattern, async (req, params) => data.withDir((dir, request, p) => work(dir, request, p))(req, params));

    /** A day's activities as ActivityWatch has them now, and its timeline. */
    const activitiesOn = async (day: Day, s: TimeSettings): Promise<Recorded> => {
      const { activities, timeline, afk } = await awDay(s.activityWatchUrl, await awSource(s.activityWatchUrl), day);
      return { listed: listActivities(activities, s.minSeconds), recorded: { timeline, afk } };
    };

    const report = async (dir: string, req: Request, day: Day, known?: { links?: DayLinks; tasks?: TaskInfo[] | null }): Promise<DayReport> => {
      const s = await settings();
      const [activities, links, tasks] = await Promise.all([
        activitiesOn(day, s),
        known?.links ?? dayLinks(dir, day),
        known?.tasks !== undefined ? known.tasks : readTasks(routes, req, dir),
      ]);
      return buildReport(day, activities.listed, links, tasks, activities.recorded);
    };

    // Whether each server answers, and with what: asked together, and a
    // server that is down is part of the answer rather than a failure.
    add("GET", `${ROUTE}/status`, async () => {
      const s = await settings();
      const [aw, models] = await Promise.all([
        awSource(s.activityWatchUrl).catch((e: unknown) => errorMessage(e)),
        lmModels(s.lmStudioUrl).catch((e: unknown) => errorMessage(e)),
      ]);
      const model = typeof models === "string" ? null : chooseModel(models, s.model);
      const status: Status = {
        activityWatch:
          typeof aw === "string"
            ? { url: s.activityWatchUrl, ok: false, error: aw }
            : {
                url: s.activityWatchUrl,
                ok: aw.window !== null,
                ...(aw.window === null ? { error: "ActivityWatch is running, but its window watcher has recorded nothing yet." } : {}),
                ...(aw.version ? { version: aw.version } : {}),
                ...(aw.hostname ? { hostname: aw.hostname } : {}),
                ...(aw.window ? { windowBucket: aw.window } : {}),
                ...(aw.afk ? { afkBucket: aw.afk } : {}),
              },
        lmStudio:
          typeof models === "string"
            ? { url: s.lmStudioUrl, ok: false, error: models, models: [] }
            : {
                url: s.lmStudioUrl,
                ok: model !== null,
                ...(model === null ? { error: "LM Studio is running, but it has no model to answer with. Download one in LM Studio." } : { model }),
                models: models.map((m) => m.id),
              },
      };
      return json(status);
    });

    add("GET", `${ROUTE}/settings`, async () => json({ settings: await settings() }));

    add("PUT", `${ROUTE}/settings`, async (req) => {
      await config.settings.write(settingsPatch(await bodyOf(req)));
      return json({ settings: await settings() });
    });

    // ActivityWatch for someone who does not have it: the pinned release is
    // downloaded, checked and opened in the background, and the tab asks
    // where that stands — then asks /check until it is recording.
    add("GET", `${ROUTE}/install`, async () => json(await installView()));

    add("POST", `${ROUTE}/install`, async () => {
      await startInstall();
      return json(await installView());
    });

    add("GET", `${ROUTE}/check`, async () => json(await validate((await settings()).activityWatchUrl)));

    addDay("GET", `${ROUTE}/days`, async (dir) => json({ days: await linkedDays(dir) }));

    addDay("GET", `${ROUTE}/days/:day`, async (dir, req, params) => json(await report(dir, req, dayOfParams(params))));

    // One step of "Link to tasks": the model is asked about the longest
    // activities nobody has decided on yet, a handful per call, and the tab
    // calls again while the report says some are pending — so the day fills
    // in as it goes and stopping keeps what was decided.
    addDay("POST", `${ROUTE}/days/:day/infer`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const s = await settings();
      const tasks = await readTasks(routes, req, dir);
      if (tasks === null) throw new NotReadyError("Tasks is switched off. Switch it on in Settings → Plugins to link activities to tasks.");
      if (tasks.length === 0) throw new NotReadyError("There are no tasks to link to yet. Add one on the Tasks tab.");
      const { listed: activities, recorded } = await activitiesOn(day, s);
      const links = await dayLinks(dir, day);
      const batch = activities.listed.filter((a) => !links[activityKey(a)]).slice(0, BATCH_SIZE);
      // Nothing left to decide: the model is not asked, and need not be there.
      if (batch.length === 0) {
        const step: InferStep = { report: buildReport(day, activities, links, tasks, recorded), decided: 0 };
        return json(step);
      }
      const model = chooseModel(await lmModels(s.lmStudioUrl), s.model);
      if (!model) throw new UpstreamError("LM Studio has no model to answer with. Download one in LM Studio.");
      // What the person linked by hand that day leads the model on the rest.
      const examples: Example[] = activities.listed
        .flatMap((activity) => {
          const link = links[activityKey(activity)];
          return link?.source === "manual" ? [{ activity, task: link.task }] : [];
        })
        .slice(0, MAX_EXAMPLES);
      const decisions = await inferBatch((request) => lmJson(s.lmStudioUrl, { ...request, model }), tasks, batch, examples);
      const decided: Record<string, StoredLink> = {};
      for (const [key, decision] of decisions) {
        decided[key] = { task: decision.task, source: "inferred", model, ...(decision.reason ? { reason: decision.reason } : {}) };
      }
      const kept = await putLinks(dir, day, decided, { keepManual: true });
      const step: InferStep = { report: buildReport(day, activities, kept, tasks, recorded), decided: decisions.size, model };
      return json(step);
    });

    // `{ app, title, task }`: the task's file, or null for "no task".
    addDay("PUT", `${ROUTE}/days/:day/link`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const body = await bodyOf(req);
      const activity = activityOf(body);
      if (body.task !== null && typeof body.task !== "string") throw new DraftError("A link names a task's file, or null for no task.");
      const tasks = await readTasks(routes, req, dir);
      if (typeof body.task === "string" && !tasks?.some((t) => t.fileName === body.task)) {
        throw new DraftError("There is no such task.");
      }
      const links = await putLinks(dir, day, { [activityKey(activity)]: { task: body.task, source: "manual" } });
      return json(await report(dir, req, day, { links, tasks }));
    });

    // `{ app, title }`: the activity is undecided again.
    addDay("DELETE", `${ROUTE}/days/:day/link`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const links = await removeLinks(dir, day, { key: activityKey(activityOf(await bodyOf(req))) });
      return json(await report(dir, req, day, { links }));
    });

    // What the model decided that day goes; what the person linked stays.
    addDay("DELETE", `${ROUTE}/days/:day/links`, async (dir, req, params) => {
      const day = dayOfParams(params);
      const links = await removeLinks(dir, day, { source: "inferred" });
      return json(await report(dir, req, day, { links }));
    });
  },
};

export default plugin;
