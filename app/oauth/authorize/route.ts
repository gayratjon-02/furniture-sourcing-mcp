import { randomUUID } from "node:crypto";
import { getPublicOrigin } from "mcp-handler";
import { resourceUrl, SCOPES, sign, verify } from "../../../lib/oauth";

const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "scope", "code_challenge", "code_challenge_method", "resource"];

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:420px;margin:15vh auto;padding:0 20px}button{font:inherit;padding:10px 18px;cursor:pointer}</style></head>
<body>${body}</body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } },
  );

// Errors before the redirect URL is trusted are shown here and never redirected.
async function readRequest(origin: string, params: URLSearchParams) {
  const client = await verify("client", origin, params.get("client_id") ?? "").catch(() => null);
  const redirectUri = params.get("redirect_uri") ?? "";
  if (!client || !(client.redirectUris as string[]).includes(redirectUri)) return { error: "Unknown client or redirect URL." };

  if (params.get("response_type") !== "code") return { error: "Only response_type=code is supported." };
  if (!params.get("code_challenge") || params.get("code_challenge_method") !== "S256") {
    return { error: "PKCE with S256 is required." };
  }
  const resource = params.get("resource");
  if (resource && resource.replace(/\/$/, "") !== resourceUrl(origin)) {
    return { error: "This server cannot issue tokens for that resource." };
  }

  return { clientName: String(client.name), redirectUri };
}

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);
  const params = new URL(request.url).searchParams;
  const result = await readRequest(origin, params);
  if ("error" in result) return page("Cannot sign in", `<p>${result.error}</p>`, 400);

  const hidden = FIELDS.filter((name) => params.has(name))
    .map((name) => `<input type="hidden" name="${name}" value="${escapeHtml(params.get(name)!)}">`)
    .join("");

  return page(
    "Sign in",
    `<h1>Furniture sourcing demo</h1>
<p><strong>${escapeHtml(result.clientName)}</strong> wants to search the catalog and edit your projects.</p>
<p>After you approve you will be sent to <code>${escapeHtml(new URL(result.redirectUri).host)}</code>.</p>
<p>This is a demo, so there is no password. Each sign in creates a new demo designer.</p>
<form method="post">${hidden}<button type="submit">Continue as demo designer</button></form>`,
  );
}

export async function POST(request: Request) {
  const origin = getPublicOrigin(request);
  const params = new URLSearchParams(await request.text());
  const result = await readRequest(origin, params);
  if ("error" in result) return page("Cannot sign in", `<p>${result.error}</p>`, 400);

  const requested = (params.get("scope") ?? "").split(" ").filter((s) => SCOPES.includes(s));
  const code = await sign("code", origin, {
    sub: `designer-${randomUUID()}`,
    clientId: params.get("client_id"),
    redirectUri: result.redirectUri,
    challenge: params.get("code_challenge"),
    scope: (requested.length ? requested : SCOPES).join(" "),
    resource: resourceUrl(origin),
  });

  const target = new URL(result.redirectUri);
  target.searchParams.set("code", code);
  target.searchParams.set("iss", origin);
  const state = params.get("state");
  if (state) target.searchParams.set("state", state);
  return Response.redirect(target, 303);
}
