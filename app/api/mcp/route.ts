import { createMcpHandler, getPublicOrigin, withMcpAuth } from "mcp-handler";
import { verify } from "../../../lib/oauth";
import { registerTools } from "../../../lib/tools";

const handler = createMcpHandler(registerTools, {
  serverInfo: { name: "furniture-sourcing", version: "0.1.0" },
});

async function verifyToken(request: Request, token?: string) {
  if (!token) return undefined;
  const origin = getPublicOrigin(request);
  const claims = await verify("access", origin, token).catch(() => null);
  if (!claims) return undefined;
  return {
    token,
    clientId: String(claims.clientId),
    scopes: String(claims.scope).split(" "),
    expiresAt: claims.exp,
    extra: { userId: claims.sub, origin },
  };
}

const protectedHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  resourceMetadataPath: "/.well-known/oauth-protected-resource",
});

export { protectedHandler as DELETE, protectedHandler as GET, protectedHandler as POST };
