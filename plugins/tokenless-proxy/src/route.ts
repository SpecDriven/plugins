// The tab's urls, owned by the plugin:
//
//   /tokenless-proxy            the tab, on its first session
//   /tokenless-proxy/<id>       a session

export const PROXY_PATH = "tokenless-proxy";

/** The tab's one view: a session by its id, or the tab itself with none named. */
export interface ProxyRoute {
  id: string | null;
}

/** The view a url names, or null when the url is not the tab's. */
export function parseProxyRoute(pathname: string): ProxyRoute | null {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== PROXY_PATH || segs.length > 2) return null;
  return { id: segs[1] && /^[a-z0-9-]+$/.test(segs[1]) ? segs[1] : null };
}

/** The url of a view: the inverse of parseProxyRoute. */
export function proxyPath(view: ProxyRoute): string {
  return view.id ? `/${PROXY_PATH}/${view.id}` : `/${PROXY_PATH}`;
}
