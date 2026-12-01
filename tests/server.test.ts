import { beforeAll, describe, expect, it } from "vitest";
import { POST as mcp } from "../app/api/mcp/route";
import { GET as consent, POST as approve } from "../app/oauth/authorize/route";
import { POST as register } from "../app/oauth/register/route";
import { POST as token } from "../app/oauth/token/route";
import { challengeFor } from "../lib/oauth";
import { searchPieces } from "../lib/search";

const origin = "http://localhost:3000";
const redirect = "http://127.0.0.1:9000/callback";
const verifier = "a-long-random-verifier-used-only-in-this-test-0123456789";

beforeAll(() => {
  process.env.OAUTH_SECRET = "test-only-secret-that-is-long-enough-123456";
});

const form = (path: string, body: Record<string, string>) =>
  new Request(`${origin}${path}`, { method: "POST", body: new URLSearchParams(body).toString() });

async function signIn() {
  const registered = await register(
    new Request(`${origin}/oauth/register`, {
      method: "POST",
      body: JSON.stringify({ client_name: "<b>test</b>", redirect_uris: [redirect] }),
    }),
  );
  const { client_id } = await registered.json();
  const request = {
    response_type: "code", client_id, redirect_uri: redirect, state: "xyz",
    code_challenge: challengeFor(verifier), code_challenge_method: "S256",
  };
  const approved = await approve(form("/oauth/authorize", request));
  const code = new URL(approved.headers.get("location")!).searchParams.get("code")!;
  const exchange = (codeVerifier: string) =>
    token(form("/oauth/token", {
      grant_type: "authorization_code", client_id, redirect_uri: redirect, code, code_verifier: codeVerifier,
    }));
  return { request, exchange };
}

async function rpc(accessToken: string | null, method: string, params: object) {
  const response = await mcp(
    new Request(`${origin}/api/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": "2025-06-18",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const text = await response.text();
  const data = text.split("\n").find((line) => line.startsWith("data: "));
  return { response, body: data ? JSON.parse(data.slice(6)) : text ? JSON.parse(text) : null };
}

describe("search", () => {
  it("finds a walnut sideboard under 180 cm and $4,000", () => {
    const found = searchPieces({ category: "sideboard", material: "walnut", maxWidthCm: 180, maxPriceUsd: 4000 });
    expect(found.pieces.map((p) => p.id)).toEqual(["sb-07", "sb-01", "sb-02"]);
  });

  it("offers close options when little matches", () => {
    const found = searchPieces({ category: "sideboard", material: "walnut", maxWidthCm: 180, maxPriceUsd: 3700 });
    expect(found.nearMisses.map((m) => m.piece.id)).toContain("sb-03");
  });

  it("pages with a cursor and rejects a bad one", () => {
    const first = searchPieces({}, 5);
    const second = searchPieces({}, 5, first.nextCursor);
    expect(second.pieces[0].id).not.toBe(first.pieces[0].id);
    expect(() => searchPieces({}, 5, "-3")).toThrow(/cursor/);
  });
});

describe("sign in", () => {
  it("escapes the client name on the consent page", async () => {
    const { request } = await signIn();
    const html = await (await consent(new Request(`${origin}/oauth/authorize?${new URLSearchParams(request)}`))).text();
    expect(html).toContain("&lt;b&gt;test&lt;/b&gt;");
  });

  it("rejects a wrong verifier and a reused code", async () => {
    const { exchange } = await signIn();
    expect((await exchange("wrong")).status).toBe(400);
    expect((await exchange(verifier)).status).toBe(200);
    expect((await exchange(verifier)).status).toBe(400);
  });

  it("will not redirect to a URL that was not registered", async () => {
    const { request } = await signIn();
    const response = await approve(form("/oauth/authorize", { ...request, redirect_uri: "https://evil.example/cb" }));
    expect(response.status).toBe(400);
  });
});

describe("resource indicator", () => {
  it("refuses a resource that only looks like this server", async () => {
    const { request } = await signIn();
    const response = await approve(form("/oauth/authorize", { ...request, resource: `${origin}.example/api/mcp` }));
    expect(response.status).toBe(400);
  });
});

describe("mcp endpoint", () => {
  it("asks anonymous callers to sign in", async () => {
    const { response } = await rpc(null, "tools/list", {});
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain("oauth-protected-resource");
  });

  it("lists tools and saves a project for a signed in user", async () => {
    const { exchange } = await signIn();
    const { access_token } = await (await exchange(verifier)).json();

    const list = await rpc(access_token, "tools/list", {});
    expect(list.body.result.tools.map((t: { name: string }) => t.name).sort()).toEqual(
      ["compare_pieces", "get_piece", "get_project", "search_pieces", "update_project"],
    );

    const saved = await rpc(access_token, "tools/call", {
      name: "update_project", arguments: { project: "Living room", add: ["sb-01", "ct-02"] },
    });
    expect(saved.body.result.structuredContent.subtotal_usd).toBe(4630);

    const unknown = await rpc(access_token, "tools/call", { name: "get_piece", arguments: { id: "nope" } });
    expect(unknown.body.result.isError).toBe(true);
  });
});
