# Tokenless proxy

Call a site from a script with the cookies of a browser you signed in to, without holding a token.

Some sites, a company portal behind single sign-on say, can only be called by a browser a person signed in with. A session of this plugin is such a browser: the Chrome on your computer, started on a profile of its own, with a local port beside it. You sign in once in its window. After that, whatever url follows the port is called with that browser's cookies:

```bash
curl http://localhost:8889/https://portal.example.com/api/some-endpoint
```

The caller never sees a token: the cookies stay in the browser, and `Set-Cookie` is taken out of every answer.

## What it adds to the app

- A **Tokenless proxy** tab listing the browser sessions. Each has a name, a port, the hosts it may call and an optional start page (usually the site's sign-in page). The pane opens and closes the session's browser, shows whether it is open, has the command line to copy, and lists the session's recent calls (below).
- Each session is isolated from the others: its own Chrome profile folder, so its own cookies, and its own port. The first session gets 8888, the next 8889, and so on, skipping ports that are taken.
- Sessions are kept. Closing the browser, or the app, keeps the profile, so the next open is still signed in, session cookies included (Chrome is started with "continue where you left off").
- The routes behind the tab, for a script that manages sessions itself:

  ```
  GET    /api/tokenless-proxy/sessions
  POST   /api/tokenless-proxy/sessions            { name, hosts?, port?, startUrl? }
  PUT    /api/tokenless-proxy/sessions/:id        { name?, hosts?, port?, startUrl? }
  POST   /api/tokenless-proxy/sessions/:id/open
  POST   /api/tokenless-proxy/sessions/:id/close
  DELETE /api/tokenless-proxy/sessions/:id
  GET    /api/tokenless-proxy/sessions/:id/traces
  GET    /api/tokenless-proxy/sessions/:id/traces/:traceId
  DELETE /api/tokenless-proxy/sessions/:id/traces
  ```

  Not in the demo or the hosted app: the browser would be the server's, not yours.

## Calling through a port

Put the whole url, query included, after the port. Quote it when it has a `?` or `&`:

```bash
curl 'http://localhost:8888/https://portal.example.com/api/items?page=2'
curl -X POST -H 'Content-Type: application/json' -d '{"name":"x"}' http://localhost:8888/https://portal.example.com/api/items
```

- A client that percent-encodes the url is understood too: `/https%3A//portal.example.com/…` (the colon encoded, the rest taken as sent) and `/https%3A%2F%2Fportal.example.com%2F…` (the whole url encoded, decoded once).
- The method, the body and your headers are passed on. `User-Agent` is the browser's, so the site sees the browser it gave the sign-in to.
- The answer is the site's, status and headers, minus `Set-Cookie`.
- A redirect is not followed. Its `Location` comes back pointing through the port when the target is one of the session's hosts, so `curl -L` keeps working. A redirect to any other host is returned as the site wrote it; when that host is a sign-in page, the session has expired: open the browser and sign in again.
- An answer the proxy made itself, not the site, carries the header `X-Tokenless-Proxy-Error: 1` and a JSON body `{ "error": "…" }`: 400 for a request that names no url, 403 for a host the session does not allow, 502 when the call failed, 503 when the browser is not open.

## Seeing the calls

A session's pane lists its **Recent calls**, newest first: the time, the method, the status, the url and how long the answer took. A status the proxy gave itself, not the site, is marked "proxy". Open a call to see its request (method, url, headers and body as the caller sent them) and its response (status, headers and body as the site sent them; for a refusal, the proxy's answer and why). A JSON body is laid out.

- The calls are kept **in memory only**, while the app runs: the last 200 of each session, and no more than 16 MB of them. Nothing is written to disk. **Clear** forgets them; so does deleting the session or restarting the app. Closing and reopening the browser keeps them.
- A body is kept up to its first 256 KB, with its whole size said. A binary body (an image, a PDF, a zip) is kept as its size only.
- The site's `Set-Cookie` headers show the cookie's name, not its value: `sid=(kept in the browser)`. The cookies and the User-Agent the browser adds to the call never pass through the port, so they are not shown either.
- Bodies are shown as the site sent them, so anyone using the app on this computer can read what the session's calls returned. Clear the list when that matters.

## What keeps the sign-in yours

Anything that can reach a session's port can act as you on the sites that session is signed in to. So:

- **The port listens on this computer only** (`127.0.0.1` and `::1`).
- **Requests from web pages are refused.** Any page in any browser can send requests to `localhost`. Browsers mark the requests they send (`Origin`, `Sec-Fetch-Site`), and those are answered with 403; so is a request whose `Host` is not `localhost:<port>`, which is what a DNS rebinding attack sends. No CORS headers are ever sent.
- **Each session lists the hosts it may call.** `portal.example.com` is that host; `*.example.com` is every subdomain (not `example.com` itself); `localhost:3000` is that port only. Any other host is refused, so a program on your computer cannot use the session against a site you did not mean it for.
- **Profiles never enter a data repository.** Everything is under `~/.specdriven/tokenless-proxy/` on this computer: `sessions.json`, `profiles/<id>/` (the Chrome profile) and `runtime/` (below). Deleting a session deletes its profile, and its sign-in with it.

Other programs running as you on this computer can still call the port. That is the point of it, and the reason to keep a session's host list short.

## Limits

- Only cookies travel. A site that keeps its sign-in as a bearer token in the page's memory will not work.
- The call is made by Playwright's HTTP client with the browser's cookies, not by a page. It does not run the site's scripts and does not use a proxy configured in Chrome.
- Bodies are held in memory, up to 100 MB for a request. There is no streaming, no server-sent events and no WebSockets.
- One call may take two minutes at most.
- Chrome shows that it is controlled by automated software. Some sign-in pages refuse such a browser.

## Playwright

The browser is driven with [playwright-core](https://www.npmjs.com/package/playwright-core), which cannot ride in the plugin's bundle: it reads its own files by folder path. The first time a session is opened, the plugin downloads the pinned version (1.62.1, about 3 MB) from the npm registry, checks its sha512 against the value in `src/server/runtime.ts`, and unpacks it into `~/.specdriven/tokenless-proxy/runtime/`. The session says "Setting up (first time only)…" meanwhile. Nothing else is downloaded: the browser is the Google Chrome, or else the Microsoft Edge, already installed.

On a computer that cannot reach the registry, point the plugin at a playwright-core folder you already have, with either:

- the environment variable `TOKENLESS_PROXY_PLAYWRIGHT=/path/to/node_modules/playwright-core`, or
- `playwrightPath` in the plugin's settings (`pluginSettings.tokenless-proxy` in `.specdriven/settings.yaml`).

`TOKENLESS_PROXY_REGISTRY` names another registry to download from, and `TOKENLESS_PROXY_BASE_PORT` another first port than 8888.

## Layout

```
src/host.ts            the host half: the routes, one session manager for the process
src/client.tsx         the browser half: the tab
src/server/store.ts    the kept sessions, their validation, the next free port
src/server/hosts.ts    which url a request names, which hosts a session allows
src/server/proxy.ts    a session's port: who is refused, what is passed on, what comes back
src/server/traces.ts   a session's recent calls, kept in memory for the tab
src/server/browser.ts  the installed Chrome, started by Playwright on the session's profile
src/server/runtime.ts  where playwright-core comes from
src/server/sessions.ts the sessions while the app runs: open, close, delete
src/ui/                the sidebar, the session pane, its recent calls, their stores and styles
test/                  bun test, against an app checkout
```

`@specdriven/host` and `@specdriven/client` are the app's own modules (`src/plugins/sdk/` in the app). The build points them, and React, at shims over what the running app publishes.

## Tests

```bash
bun test
```

The tests put a fake browser behind `setBrowserLauncher` and use real local ports, so no Chrome is started. One test runs the real thing, the installed Chrome started headless on two profiles against a local site with a cookie sign-in, and is skipped unless asked for:

```bash
TOKENLESS_PROXY_LIVE=1 bun test test/live.test.ts
```
