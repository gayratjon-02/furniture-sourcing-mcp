import { getPublicOrigin } from "mcp-handler";
import { corsHeaders, isAllowedRedirect, oauthError, preflight, sign } from "../../../lib/oauth";

// Dynamic client registration. The client id is a signed token, so nothing has to be stored.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const redirectUris: unknown = body?.redirect_uris;

  if (!Array.isArray(redirectUris) || !redirectUris.length || redirectUris.length > 10) {
    return oauthError("invalid_redirect_uri", "redirect_uris must list between 1 and 10 URLs");
  }
  if (!redirectUris.every((uri) => typeof uri === "string" && isAllowedRedirect(uri))) {
    return oauthError("invalid_redirect_uri", "Redirect URLs must use https or a loopback address");
  }

  const name = typeof body.client_name === "string" ? body.client_name.slice(0, 80) : "MCP client";
  const clientId = await sign("client", getPublicOrigin(request), { redirectUris, name });

  return Response.json(
    {
      client_id: clientId,
      client_name: name,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers: corsHeaders },
  );
}

export const OPTIONS = preflight;
