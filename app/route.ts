import { getPublicOrigin } from "mcp-handler";

export function GET(request: Request) {
  return new Response(
    `Furniture sourcing MCP server (demo with made up data)

Connect your assistant to: ${getPublicOrigin(request)}/api/mcp
Sign in happens in the browser. No password is needed.

Source: https://github.com/gayratjon-02/furniture-sourcing-mcp
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
