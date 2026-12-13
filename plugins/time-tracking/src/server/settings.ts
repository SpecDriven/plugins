// The plugin's own settings (the app keeps them under its id in
// settings.yaml): where ActivityWatch and LM Studio answer, which model to
// ask, and how short an activity may be before it is left off the list.
// Whatever the file holds is read into a full set, so a hand-edited or
// half-written section never breaks a route.

import { DEFAULT_SETTINGS, MAX_MIN_SECONDS, type TimeSettings } from "../shared";

/** A request the caller got wrong: answered with 400, the message shown as it is. */
export class DraftError extends Error {}

/**
 * A server's address as typed, kept as its origin and path with no trailing
 * slash and without the API prefix people paste with it (`/v1` for LM
 * Studio, `/api/0` for ActivityWatch). Null when it is not an http(s) url.
 */
export function normalizeBase(text: string, apiSuffix: RegExp): string | null {
  const typed = text.trim();
  if (!typed) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `http://${typed}`);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const path = url.pathname.replace(/\/+$/, "").replace(apiSuffix, "").replace(/\/+$/, "");
  return `${url.origin}${path}`;
}

const AW_SUFFIX = /\/api(\/0)?$/;
const LM_SUFFIX = /\/(v1|api\/v[01])$/;

export const normalizeActivityWatchUrl = (text: string) => normalizeBase(text, AW_SUFFIX);
export const normalizeLmStudioUrl = (text: string) => normalizeBase(text, LM_SUFFIX);

const isMinSeconds = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_MIN_SECONDS;

/** The settings a stored section amounts to: each key that reads, the default for each that does not. */
export function settingsOf(section: Record<string, unknown>): TimeSettings {
  const text = (key: keyof TimeSettings) => (typeof section[key] === "string" ? (section[key] as string) : "");
  return {
    activityWatchUrl: normalizeActivityWatchUrl(text("activityWatchUrl")) ?? DEFAULT_SETTINGS.activityWatchUrl,
    lmStudioUrl: normalizeLmStudioUrl(text("lmStudioUrl")) ?? DEFAULT_SETTINGS.lmStudioUrl,
    model: text("model").trim(),
    minSeconds: isMinSeconds(section.minSeconds) ? Math.round(section.minSeconds) : DEFAULT_SETTINGS.minSeconds,
  };
}

/**
 * What a saved form changes: only the keys it carries, each checked. An
 * emptied address goes back to the default, which the patch says by
 * removing the key.
 */
export function settingsPatch(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new DraftError("The request needs a JSON object.");
  const draft = body as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  const address = (key: "activityWatchUrl" | "lmStudioUrl", name: string, normalize: (text: string) => string | null) => {
    if (draft[key] === undefined) return;
    if (typeof draft[key] !== "string") throw new DraftError(`${name}'s address must be text.`);
    if (!draft[key].trim()) {
      patch[key] = null;
      return;
    }
    const base = normalize(draft[key]);
    if (!base) throw new DraftError(`Enter ${name}'s address as a url, like ${DEFAULT_SETTINGS[key]}.`);
    patch[key] = base === DEFAULT_SETTINGS[key] ? null : base;
  };
  address("activityWatchUrl", "ActivityWatch", normalizeActivityWatchUrl);
  address("lmStudioUrl", "LM Studio", normalizeLmStudioUrl);
  if (draft.model !== undefined) {
    if (typeof draft.model !== "string" || draft.model.length > 200) throw new DraftError("The model is its id in LM Studio.");
    patch.model = draft.model.trim() || null;
  }
  if (draft.minSeconds !== undefined) {
    if (!isMinSeconds(draft.minSeconds)) {
      throw new DraftError(`The shortest activity listed is a number of seconds from 0 to ${MAX_MIN_SECONDS}.`);
    }
    patch.minSeconds = Math.round(draft.minSeconds);
  }
  return patch;
}
