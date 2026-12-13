// How the plugin calls the two local servers it reads from: JSON over
// HTTP, with a time limit, and whatever goes wrong said in words that name
// the server — the message is what the tab shows.

/** A server that did not answer, or answered something else: the route says so with 502. */
export class UpstreamError extends Error {}

/** Call a local server for JSON. */
export async function fetchJson(
  name: string,
  url: string,
  init: RequestInit & { timeoutMs: number },
): Promise<unknown> {
  const { timeoutMs, ...rest } = init;
  const origin = new URL(url).origin;
  let res: Response;
  try {
    res = await fetch(url, { ...rest, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    const timedOut = (e as Error).name === "TimeoutError";
    throw new UpstreamError(
      timedOut
        ? `${name} did not answer within ${Math.round(timeoutMs / 1000)} seconds (${origin}).`
        : `${name} is not answering at ${origin}. Is it running?`,
    );
  }
  const body = await res.text();
  if (!res.ok) {
    throw new UpstreamError(`${name} answered ${res.status}${body.trim() ? `: ${errorText(body)}` : ""}`);
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new UpstreamError(`${name} answered something that is not JSON (${origin}). Is the address right?`);
  }
}

/** What a refusal said: its `error` (or `error.message`, or `message`) when it is JSON, else the start of its text. */
function errorText(body: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: unknown; message?: unknown };
    const error = parsed.error;
    const said =
      typeof error === "string"
        ? error
        : typeof (error as { message?: unknown } | null)?.message === "string"
          ? (error as { message: string }).message
          : typeof parsed.message === "string"
            ? parsed.message
            : "";
    if (said) return said.slice(0, 300);
  } catch {
    // Not JSON: its text as it is.
  }
  return body.trim().slice(0, 300);
}
