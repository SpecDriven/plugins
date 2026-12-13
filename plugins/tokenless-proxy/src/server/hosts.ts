// Which sites a session's port may call, and which url a request names.
// Pure: the port (proxy.ts), the store's validation (store.ts) and the tab
// all read a session's hosts the same way.
//
// A host entry is a name (`portal.example.com`), a name for every subdomain
// (`*.example.com`, which does not cover `example.com` itself), either with
// a port (`localhost:3000`) when only that port is meant.

const HOST_PATTERN =
  /^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/;

/**
 * A host entry as it is kept: lower case, without the scheme, path or
 * trailing dot a pasted url brings. Null when what is left is not a host.
 */
export function normalizeHost(input: string): string | null {
  let host = input.trim().toLowerCase();
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  host = host.replace(/[/?#].*$/, "");
  host = host.replace(/\.(?=(:\d+)?$)/, "");
  if (!host || host.length > 253 || !HOST_PATTERN.test(host)) return null;
  const port = /:(\d+)$/.exec(host)?.[1];
  if (port !== undefined && (Number(port) < 1 || Number(port) > 65535)) return null;
  return host;
}

/** The port a url is called on: its own, or its scheme's. */
function portOf(url: URL): string {
  return url.port || (url.protocol === "https:" ? "443" : "80");
}

/** Whether `url` is on one of `hosts`. */
export function hostAllowed(url: URL, hosts: readonly string[]): boolean {
  const name = url.hostname.toLowerCase().replace(/\.$/, "");
  return hosts.some((entry) => {
    const at = entry.lastIndexOf(":");
    const pattern = at === -1 ? entry : entry.slice(0, at);
    if (at !== -1 && entry.slice(at + 1) !== portOf(url)) return false;
    if (pattern.startsWith("*.")) return name.endsWith(pattern.slice(1)) && name.length > pattern.length - 1;
    return name === pattern;
  });
}

/**
 * The url a request to the port names: everything after the first slash,
 * query included. `https:/host/…` is read as `https://host/…`, since some
 * clients fold the two slashes into one. A client that percent-encodes the
 * url as a path segment is read too: `https%3A//host/…` (only the colon
 * encoded) has its colon decoded and the rest kept as sent, and
 * `https%3A%2F%2Fhost%2F…` (the whole url encoded) is decoded once. Null
 * when it is not an absolute http or https url, or carries a user name or
 * password.
 */
export function parseTarget(requestUrl: string): URL | null {
  let raw = requestUrl.replace(/^\/+/, "");
  if (/^https?%3A%2F/i.test(raw)) {
    try {
      raw = decodeURIComponent(raw);
    } catch {
      return null;
    }
  }
  raw = raw.replace(/^(https?)%3A/i, "$1:").replace(/^(https?):\/(?!\/)/i, "$1://");
  if (!/^https?:\/\//i.test(raw)) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (!url.hostname || url.username || url.password) return null;
  return url;
}
