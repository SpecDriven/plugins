// What signs the plugin in to an MCP server
// (specs/jira-integration/jira-plugin.feature.md "What signs in to an MCP
// server stays on this device"): the server's OAuth — the client the plugin
// registered with it and the tokens a browser sign-in ended in — kept in a
// secret store of the plugin's, on this device only and never in
// settings.yaml or the data repo: a 0600 file under the app's home, or
// OS-encrypted on the desktop. One record per server url, so two Jira sites
// read through one server share its sign-in.
//
// The MCP SDK drives the OAuth itself (discovery, registration, PKCE, the
// code's exchange, refreshing); it asks a provider for what is kept and
// hands it what to keep. Two providers are made here: one for a sign-in the
// user started, which is told where the browser comes back to and is handed
// the page to open; and one for every other call, which only uses and
// refreshes what is kept and, when that no longer signs in, says so rather
// than opening anything.

import type { OAuthClientProvider, OAuthDiscoveryState } from "@modelcontextprotocol/sdk/client/auth.js";
import type { OAuthClientInformationMixed, OAuthClientMetadata, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import type { SecretStore } from "@specdriven/host";

/** What is kept for one server. */
interface Kept {
  /** The client registered with the server's authorization server. */
  client?: OAuthClientInformationMixed;
  /** Where that client said the browser comes back to. */
  redirectUrl?: string;
  tokens?: OAuthTokens;
  /** The server was reached with no sign-in at all. */
  open?: boolean;
}

/** The stored sign-ins never go to a server that asks: this one needs a person at a browser. */
export class SignInNeeded extends Error {
  constructor() {
    super("The MCP server asks for a sign-in");
  }
}

let store: SecretStore | null = null;

/** Where sign-ins are kept: the plugin's secret store while it is mounted. */
export function setMcpSecrets(next: SecretStore | null): void {
  store = next;
}

// One change at a time: a record is read, changed and written whole.
let turn: Promise<unknown> = Promise.resolve();

async function kept(url: string): Promise<Kept> {
  const raw = (await store?.load())?.[url];
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Kept) : {};
  } catch {
    return {};
  }
}

function keep(url: string, change: (was: Kept) => Kept): Promise<void> {
  const next = turn.then(async () => {
    if (!store) return;
    const all = { ...((await store.load()) ?? {}) };
    const now = change(await kept(url));
    if (Object.values(now).some((v) => v !== undefined)) all[url] = JSON.stringify(now);
    else delete all[url];
    if (Object.keys(all).length > 0) await store.save(all);
    else await store.clear();
  });
  turn = next.catch(() => {});
  return next;
}

/** Whether a server has a sign-in kept: tokens, or the note that it asks for none. */
export async function mcpSignedIn(url: string): Promise<boolean> {
  const { tokens, open } = await kept(url);
  return Boolean(tokens?.access_token) || open === true;
}

/** Note that a server was reached with what is kept — with no tokens, that it asks for none. */
export const noteMcpReached = (url: string): Promise<void> =>
  keep(url, (was) => (was.tokens || was.open ? was : { ...was, open: true }));

/** Forget a server's tokens, keeping its client: a sign-in at the browser starts over. */
export const forgetMcpTokens = (url: string): Promise<void> => keep(url, (was) => ({ ...was, tokens: undefined, open: undefined }));

/** Forget everything kept for a server. */
export const forgetMcpSignIn = (url: string): Promise<void> => keep(url, () => ({}));

/** A sign-in the user started: where the browser comes back to, and what is told the page to open. */
export interface SignInFlow {
  redirectUrl: string;
  /** Sent with the browser and checked when it comes back. */
  state: string;
  open(page: URL): void;
}

/** Where a client that never signs in at a browser says it would come back to: nothing listens there. */
const NO_BROWSER = "http://127.0.0.1/callback";

/**
 * The provider the SDK asks for a server's sign-in. With a `flow` it is the
 * user's: it registers a client for the flow's redirect when the one kept
 * was for another, and hands the flow the page to open. Without, it uses and refreshes what is kept and throws
 * SignInNeeded where the SDK would open a browser.
 */
export async function mcpAuthProvider(url: string, flow?: SignInFlow): Promise<OAuthClientProvider> {
  let now = await kept(url);
  let verifier = "";
  let discovery: OAuthDiscoveryState | undefined;
  const redirectUrl = flow?.redirectUrl ?? now.redirectUrl ?? NO_BROWSER;
  const save = async (change: (was: Kept) => Kept) => {
    now = change(now);
    await keep(url, change);
  };
  const metadata: OAuthClientMetadata = {
    client_name: "SpecDriven",
    redirect_uris: [redirectUrl],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    // A program on the user's device keeps no secret: PKCE binds the code instead.
    token_endpoint_auth_method: "none",
  };
  return {
    get redirectUrl() {
      return redirectUrl;
    },
    get clientMetadata() {
      return metadata;
    },
    state: () => flow?.state ?? "",
    clientInformation() {
      if (flow) return now.redirectUrl === redirectUrl ? now.client : undefined;
      if (!now.client) throw new SignInNeeded();
      return now.client;
    },
    saveClientInformation: (client) => save((was) => ({ ...was, client, redirectUrl })),
    tokens: () => now.tokens,
    saveTokens: (tokens) => save((was) => ({ ...was, tokens, open: undefined })),
    redirectToAuthorization(page) {
      if (!flow) throw new SignInNeeded();
      flow.open(page);
    },
    saveCodeVerifier(next) {
      verifier = next;
    },
    codeVerifier: () => verifier,
    async invalidateCredentials(scope) {
      if (scope === "verifier") verifier = "";
      if (scope === "discovery" || scope === "all") discovery = undefined;
      if (scope === "all") await save(() => ({}));
      if (scope === "client") await save((was) => ({ ...was, client: undefined, redirectUrl: undefined }));
      if (scope === "tokens") await save((was) => ({ ...was, tokens: undefined }));
    },
    saveDiscoveryState(next) {
      discovery = next;
    },
    discoveryState: () => discovery,
  };
}
