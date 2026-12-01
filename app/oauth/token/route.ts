import { getPublicOrigin } from "mcp-handler";
import type { JWTPayload } from "jose";
import {
  ACCESS_TTL_SECONDS, challengeFor, consumeCode, corsHeaders, oauthError, preflight, sign, verify,
} from "../../../lib/oauth";

async function issue(origin: string, grant: JWTPayload) {
  const claims = { sub: grant.sub, scope: grant.scope, clientId: grant.clientId };
  return Response.json(
    {
      access_token: await sign("access", origin, claims),
      refresh_token: await sign("refresh", origin, claims),
      token_type: "Bearer",
      expires_in: ACCESS_TTL_SECONDS,
      scope: grant.scope,
    },
    { headers: { ...corsHeaders, "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const origin = getPublicOrigin(request);
  const params = new URLSearchParams(await request.text());
  const grantType = params.get("grant_type");

  if (grantType === "refresh_token") {
    const grant = await verify("refresh", origin, params.get("refresh_token") ?? "").catch(() => null);
    if (!grant || grant.clientId !== params.get("client_id")) {
      return oauthError("invalid_grant", "Refresh token is not valid");
    }
    return issue(origin, grant);
  }

  if (grantType !== "authorization_code") {
    return oauthError("unsupported_grant_type", "Use authorization_code or refresh_token");
  }

  const grant = await verify("code", origin, params.get("code") ?? "").catch(() => null);
  const matches =
    grant &&
    grant.clientId === params.get("client_id") &&
    grant.redirectUri === params.get("redirect_uri") &&
    grant.challenge === challengeFor(params.get("code_verifier") ?? "");

  if (!matches || !consumeCode(grant.jti!)) return oauthError("invalid_grant", "Code is not valid or was already used");
  return issue(origin, grant);
}

export const OPTIONS = preflight;
