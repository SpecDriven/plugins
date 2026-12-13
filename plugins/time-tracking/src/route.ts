// The tab's urls, owned by the plugin:
//
//   /time-tracking               the tab, on today
//   /time-tracking/2026-12-12    a day
//
// The bare url stays bare: a bookmark of it opens whichever day today is.

import { isDay, type Day } from "./shared";

export const TIME_PATH = "time-tracking";

/** The tab's one view: a day, or today with none named. */
export interface TimeRoute {
  day: Day | null;
}

/** The view a url names, or null when the url is not the tab's. */
export function parseTimeRoute(pathname: string): TimeRoute | null {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== TIME_PATH || segs.length > 2) return null;
  if (segs[1] === undefined) return { day: null };
  return isDay(segs[1]) ? { day: segs[1] } : null;
}

/** The url of a view: the inverse of parseTimeRoute. */
export function timePath(view: TimeRoute): string {
  return view.day ? `/${TIME_PATH}/${view.day}` : `/${TIME_PATH}`;
}

/** A task's page on the Tasks tab: `tasks/website/hero.md` is `/tasks/website/hero`. */
export function taskHref(fileName: string): string {
  const stem = fileName.replace(/^tasks\//, "").replace(/\.md$/, "");
  return `/tasks/${stem.split("/").map(encodeURIComponent).join("/")}`;
}
