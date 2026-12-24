// The calls to GitHub: list, open, create, update, close, comment, and the
// images a text embeds, against a stand-in for GitHub on loopback: what is
// sent, what comes back, and how a refusal is worded. Which repository, the
// token and the host rules are the app's, and tested there.

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { signOut } from "@specdriven/app/src/server/auth";
import { createFileBackend, saveToken, setTokenBackend } from "@specdriven/app/src/server/tokenStore";
import { GitHubError, currentImageName } from "@specdriven/host";
import {
  addComment,
  createIssue,
  getIssue,
  listComments,
  listIssues,
  parseIssueNumber,
  toIssue,
  updateIssue,
} from "../src/server/issues";

let root: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "specdriven-issues-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const REPO = { url: "https://github.com/acme/app", host: "github.com", owner: "acme", name: "app" };

function rawIssue(number: number, extra: Record<string, unknown> = {}) {
  return {
    number,
    title: `Issue ${number}`,
    body: `Body ${number}`,
    state: "open",
    state_reason: null,
    html_url: `https://github.com/acme/app/issues/${number}`,
    user: { login: "octo" },
    assignees: [{ login: "ada" }],
    labels: [{ name: "bug", color: "d73a4a" }, "triage"],
    comments: 2,
    created_at: "2026-09-01T10:00:00Z",
    updated_at: "2026-09-02T10:00:00Z",
    closed_at: null,
    ...extra,
  };
}

interface Seen {
  method: string;
  path: string;
  auth: string | null;
  body: unknown;
}

let server: ReturnType<typeof Bun.serve> | null = null;
let seen: Seen[] = [];
/** What the stub answers next, per `${method} ${path}`; unlisted is 404. */
let answers: Record<string, { status?: number; body: unknown; headers?: Record<string, string> }> = {};
let tokenFile: string;
const savedApi = process.env.SPECDRIVEN_GITHUB_API_URL;
const savedPath = process.env.PATH;

function stubGitHub(): string {
  server = Bun.serve({
    port: 0,
    async fetch(req) {
      const url = new URL(req.url);
      const key = `${req.method} ${url.pathname}`;
      const body = req.method === "GET" ? null : await req.json().catch(() => null);
      seen.push({ method: req.method, path: url.pathname + url.search, auth: req.headers.get("authorization"), body });
      const answer = answers[key];
      if (!answer) return Response.json({ message: "Not Found" }, { status: 404 });
      return Response.json(answer.body, { status: answer.status ?? 200, headers: answer.headers });
    },
  });
  return `http://127.0.0.1:${server.port}`;
}

describe("the GitHub API", () => {
  beforeEach(async () => {
    tokenFile = join(root, "token.json");
    setTokenBackend(createFileBackend(tokenFile));
    process.env.SPECDRIVEN_GITHUB_API_URL = stubGitHub();
    // An empty PATH keeps the machine's gh (and its token) out of the test.
    process.env.PATH = "";
    seen = [];
    answers = {};
  });

  afterEach(async () => {
    await signOut();
    server?.stop(true);
    server = null;
    setTokenBackend(createFileBackend());
    if (savedApi === undefined) delete process.env.SPECDRIVEN_GITHUB_API_URL;
    else process.env.SPECDRIVEN_GITHUB_API_URL = savedApi;
    process.env.PATH = savedPath ?? "";
  });

  async function signIn() {
    await saveToken({ token: "tok-123", login: "octo", name: null, email: null, id: 1 });
  }

  test("GitHub's issue becomes the app's, pull requests left out", async () => {
    const issue = toIssue(rawIssue(7));
    expect(issue).toEqual({
      number: 7,
      title: "Issue 7",
      body: "Body 7",
      state: "open",
      stateReason: null,
      url: "https://github.com/acme/app/issues/7",
      author: "octo",
      assignees: ["ada"],
      labels: [{ name: "bug", color: "d73a4a" }, { name: "triage", color: "" }],
      comments: 2,
      createdAt: "2026-09-01T10:00:00Z",
      updatedAt: "2026-09-02T10:00:00Z",
      closedAt: null,
    });
    answers["GET /repos/acme/app/issues"] = {
      body: [rawIssue(1), rawIssue(2, { pull_request: { url: "x" } }), rawIssue(3, { state: "closed", state_reason: "not_planned", body: null })],
    };
    const listed = await listIssues(REPO, "all");
    expect(listed.map((i) => i.number)).toEqual([1, 3]);
    expect(listed[1]!.state).toBe("closed");
    expect(listed[1]!.stateReason).toBe("not_planned");
    expect(listed[1]!.body).toBe("");
    expect(seen[0]!.path).toBe("/repos/acme/app/issues?state=all&sort=updated&direction=desc&per_page=100");
    // Signed out: no Authorization header, but the read still goes out.
    expect(seen[0]!.auth).toBeNull();
  });

  test("the sign-in token rides along on every call", async () => {
    await signIn();
    answers["GET /repos/acme/app/issues/4"] = { body: rawIssue(4) };
    answers["GET /repos/acme/app/issues/4/comments"] = {
      body: [{ id: 9, body: "Same here", html_url: "https://github.com/acme/app/issues/4#issuecomment-9", user: { login: "ada" }, created_at: "2026-09-03T10:00:00Z", updated_at: "2026-09-03T10:00:00Z" }],
    };
    expect((await getIssue(REPO, 4)).number).toBe(4);
    expect(await listComments(REPO, 4)).toEqual([
      { id: 9, body: "Same here", author: "ada", url: "https://github.com/acme/app/issues/4#issuecomment-9", createdAt: "2026-09-03T10:00:00Z", updatedAt: "2026-09-03T10:00:00Z" },
    ]);
    expect(seen.map((s) => s.auth)).toEqual(["Bearer tok-123", "Bearer tok-123"]);
  });

  // Scenario: create a new issue.
  test("creating an issue posts its title and body", async () => {
    await signIn();
    answers["POST /repos/acme/app/issues"] = { status: 201, body: rawIssue(10, { title: "Crash on save", body: "Steps…" }) };
    const issue = await createIssue(REPO, root, { title: "  Crash   on save ", body: "\nSteps…\n\n" });
    expect(issue.number).toBe(10);
    expect(seen[0]!.body).toEqual({ title: "Crash on save", body: "Steps…" });
    // A blank body is left out rather than sent as an empty description.
    await createIssue(REPO, root, { title: "Bare", body: "  " });
    expect(seen[1]!.body).toEqual({ title: "Bare" });
    await expect(createIssue(REPO, root, { title: "  " })).rejects.toThrow("An issue needs a title");
    expect(seen).toHaveLength(2);
  });

  // Scenario: update an issue.
  test("updating an issue patches only what changed", async () => {
    await signIn();
    answers["PATCH /repos/acme/app/issues/5"] = { body: rawIssue(5, { title: "Renamed" }) };
    expect((await updateIssue(REPO, root, 5, { title: "Renamed" })).title).toBe("Renamed");
    expect(seen[0]!.body).toEqual({ title: "Renamed" });
    await updateIssue(REPO, root, 5, { body: "" });
    expect(seen[1]!.body).toEqual({ body: "" });
    await expect(updateIssue(REPO, root, 5, {})).rejects.toThrow("Nothing to change");
    await expect(updateIssue(REPO, root, 5, { state: "done" })).rejects.toThrow("state must be open or closed");
    await expect(updateIssue(REPO, root, 5, { body: 3 })).rejects.toThrow("body must be a string");
    expect(seen).toHaveLength(2);
  });

  // Scenario: close an issue — and reopen it.
  test("closing sends the state with a reason; reopening clears it", async () => {
    await signIn();
    answers["PATCH /repos/acme/app/issues/5"] = { body: rawIssue(5, { state: "closed", state_reason: "completed", closed_at: "2026-09-04T10:00:00Z" }) };
    const closed = await updateIssue(REPO, root, 5, { state: "closed" });
    expect(closed.state).toBe("closed");
    expect(closed.closedAt).toBe("2026-09-04T10:00:00Z");
    expect(seen[0]!.body).toEqual({ state: "closed", state_reason: "completed" });
    await updateIssue(REPO, root, 5, { state: "closed", stateReason: "not_planned" });
    expect(seen[1]!.body).toEqual({ state: "closed", state_reason: "not_planned" });
    await updateIssue(REPO, root, 5, { state: "open" });
    expect(seen[2]!.body).toEqual({ state: "open", state_reason: null });
  });

  test("a comment is posted, blank ones refused", async () => {
    await signIn();
    answers["POST /repos/acme/app/issues/5/comments"] = {
      status: 201,
      body: { id: 1, body: "Fixed in 1.2", html_url: "u", user: { login: "octo" }, created_at: "t", updated_at: "t" },
    };
    expect((await addComment(REPO, root, 5, " Fixed in 1.2 ")).body).toBe("Fixed in 1.2");
    expect(seen[0]!.body).toEqual({ body: "Fixed in 1.2" });
    await expect(addComment(REPO, root, 5, "")).rejects.toThrow("A comment needs some text");
  });

  // Scenario: a pasted image goes up to GitHub so the issue can show it.
  describe("embedded images", () => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    // The stored name images.ts storeImage would generate for these bytes.
    const stored = currentImageName("shot.png", bytes); // shot-<hash>.png
    const contentsPath = `/repos/acme/app/contents/.specdriven/issue-images/${stored}`;
    const fileUrl = `https://github.com/acme/app/blob/main/.specdriven/issue-images/${stored}`;
    const shownUrl = `${fileUrl}?raw=true`;

    beforeEach(async () => {
      await mkdir(join(root, ".images"), { recursive: true });
      await writeFile(join(root, ".images", stored), bytes);
    });

    test("a stored image is committed to the repo and its url rewritten", async () => {
      await signIn();
      // Not committed yet (GET 404): the PUT commits it to the default branch.
      answers[`PUT ${contentsPath}`] = { status: 201, body: { content: { html_url: fileUrl } } };
      answers["POST /repos/acme/app/issues"] = { status: 201, body: rawIssue(20) };
      await createIssue(REPO, root, { title: "Bug", body: `See ![image](/api/images/${stored}) here.` });
      expect(seen[0]!.path).toBe(contentsPath);
      const put = seen.find((s) => s.method === "PUT")!;
      expect(put.path).toBe(contentsPath);
      expect(put.body).toEqual({
        message: `Add issue image: ${stored}`,
        content: Buffer.from(bytes).toString("base64"),
      });
      const post = seen.find((s) => s.path === "/repos/acme/app/issues")!;
      expect((post.body as { body: string }).body).toBe(`See ![image](${shownUrl}) here.`);
    });

    test("an already-committed image reuses its url without a second commit", async () => {
      await signIn();
      // Already in the repo: the GET finds it, and nothing is written.
      answers[`GET ${contentsPath}`] = { body: { name: stored, type: "file", html_url: fileUrl } };
      answers["POST /repos/acme/app/issues/7/comments"] = {
        status: 201,
        body: { id: 2, body: "x", html_url: "u", user: null, created_at: "t", updated_at: "t" },
      };
      await addComment(REPO, root, 7, `look ![](/api/images/${stored})`);
      expect(seen.some((s) => s.method === "PUT")).toBe(false);
      const comment = seen.find((s) => s.path.endsWith("/comments"))!;
      expect((comment.body as { body: string }).body).toBe(`look ![](${shownUrl})`);
    });

    test("an image with no bytes on disk is left as-is", async () => {
      await signIn();
      // A referenced name with nothing stored: no upload, link unchanged.
      answers["POST /repos/acme/app/issues"] = { status: 201, body: rawIssue(21) };
      await createIssue(REPO, root, { title: "Bug", body: "gone ![](/api/images/missing-00000000.png)" });
      expect(seen.some((s) => s.method === "PUT")).toBe(false);
      expect((seen.find((s) => s.path === "/repos/acme/app/issues")!.body as { body: string }).body).toBe(
        "gone ![](/api/images/missing-00000000.png)",
      );
    });

    test("a refused upload keeps the local link rather than failing the issue", async () => {
      await signIn();
      // The PUT is refused (no push access): the create still goes through,
      // with the image left as a local link.
      answers[`PUT ${contentsPath}`] = { status: 403, body: { message: "Resource not accessible" } };
      answers["POST /repos/acme/app/issues"] = { status: 201, body: rawIssue(23) };
      const issue = await createIssue(REPO, root, { title: "Bug", body: `x ![](/api/images/${stored})` });
      expect(issue.number).toBe(23);
      expect((seen.find((s) => s.path === "/repos/acme/app/issues")!.body as { body: string }).body).toBe(
        `x ![](/api/images/${stored})`,
      );
    });

    test("a body with no app image is sent untouched, no contents call", async () => {
      await signIn();
      answers["POST /repos/acme/app/issues"] = { status: 201, body: rawIssue(22) };
      await createIssue(REPO, root, { title: "Bug", body: "plain text with a [link](https://x)" });
      expect(seen.some((s) => s.path.includes("/contents/"))).toBe(false);
    });
  });

  test("GitHub's refusals are worded for the pane", async () => {
    answers["POST /repos/acme/app/issues"] = { status: 401, body: { message: "Requires authentication" } };
    const signedOut = await createIssue(REPO, root, { title: "x" }).catch((e: GitHubError) => e);
    expect(signedOut).toBeInstanceOf(GitHubError);
    expect((signedOut as GitHubError).status).toBe(401);
    expect((signedOut as GitHubError).message).toBe("Sign in to GitHub in Settings to work with issues.");

    answers["GET /repos/acme/app/issues"] = { status: 403, body: { message: "API rate limit exceeded" }, headers: { "x-ratelimit-remaining": "0" } };
    const limited = await listIssues(REPO).catch((e: GitHubError) => e);
    expect((limited as GitHubError).message).toContain("anonymous rate limit");

    await signIn();
    const badToken = await createIssue(REPO, root, { title: "x" }).catch((e: GitHubError) => e);
    expect((badToken as GitHubError).message).toContain("sign in again");
    const missing = await getIssue(REPO, 99).catch((e: GitHubError) => e);
    expect((missing as GitHubError).status).toBe(404);
    answers["GET /repos/acme/app/issues/8"] = { body: rawIssue(8, { pull_request: {} }) };
    await expect(getIssue(REPO, 8)).rejects.toThrow("pull request");
    answers["GET /repos/acme/app/issues/9"] = { status: 500, body: { message: "boom" } };
    const broken = await getIssue(REPO, 9).catch((e: GitHubError) => e);
    expect((broken as GitHubError).status).toBe(502);
    expect((broken as GitHubError).message).toBe("GitHub answered HTTP 500: boom");
  });

  test("an issue number is a positive integer", () => {
    expect(parseIssueNumber("12")).toBe(12);
    for (const bad of ["0", "-1", "1.5", "abc", "", undefined]) {
      expect(() => parseIssueNumber(bad)).toThrow("positive integer");
    }
  });
});
