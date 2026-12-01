import { generateProtectedResourceMetadata, getPublicOrigin } from "mcp-handler";
import { corsHeaders, preflight, resourceUrl, SCOPES } from "../../../lib/oauth";

export function GET(request: Request) {
  const origin = getPublicOrigin(request);
  const metadata = generateProtectedResourceMetadata({
    authServerUrls: [origin],
    resourceUrl: resourceUrl(origin),
    additionalMetadata: { scopes_supported: SCOPES },
  });
  return Response.json(metadata, { headers: corsHeaders });
}

export const OPTIONS = preflight;
