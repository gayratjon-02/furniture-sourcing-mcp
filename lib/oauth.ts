import { createHash, randomUUID } from "node:crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";

export const SCOPES = ["catalog:read", "projects:write"];
export const ACCESS_TTL_SECONDS = 3600;

type Kind = "client" | "code" | "access" | "refresh";

const LIFETIME: Record<Kind, string> = { client: "30d", code: "60s", access: "1h", refresh: "30d" };

function secret(): Uint8Array {
  const value = process.env.OAUTH_SECRET;
  if (!value || value.length < 32) throw new Error("OAUTH_SECRET must be set to at least 32 characters");
  return new TextEncoder().encode(value);
}

export const resourceUrl = (origin: string) => `${origin}/api/mcp`;

export async function sign(kind: Kind, origin: string, claims: JWTPayload): Promise<string> {
  return new SignJWT({ ...claims, kind })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(origin)
    .setAudience(resourceUrl(origin))
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime(LIFETIME[kind])
    .sign(secret());
}

export async function verify(kind: Kind, origin: string, token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, secret(), { issuer: origin, audience: resourceUrl(origin) });
  if (payload.kind !== kind) throw new Error("Wrong token type");
  return payload;
}

export const challengeFor = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

// Only https, or http on the loopback address for desktop and CLI clients.
export function isAllowedRedirect(uri: string): boolean {
  try {
    const url = new URL(uri);
    if (url.hash) return false;
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

// Authorization codes are single use. In memory is enough for a demo on one instance.
const usedCodes = new Set<string>();

export function consumeCode(jti: string): boolean {
  if (usedCodes.has(jti)) return false;
  usedCodes.add(jti);
  return true;
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
};

export const preflight = () => new Response(null, { status: 204, headers: corsHeaders });

export function oauthError(error: string, description: string, status = 400): Response {
  return Response.json({ error, error_description: description }, { status, headers: corsHeaders });
}
