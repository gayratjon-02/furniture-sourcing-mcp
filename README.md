# Furniture sourcing MCP server

A remote MCP server that lets an assistant help someone furnish a room: search by real limits, compare, save and swap pieces in a project, and total the cost. It runs on a made up catalog. This is a demo, not a full product.

## Connect

Server URL: `https://furniture-sourcing-mcp.vercel.app/api/mcp`

- Claude: Settings, Connectors, Add custom connector, paste the URL.
- Claude Code: `claude mcp add --transport http furniture https://furniture-sourcing-mcp.vercel.app/api/mcp`

Then try: "Find me a walnut sideboard under 180 cm wide for under $4,000."

## Tools

| Tool | What it is for |
| --- | --- |
| `search_pieces` | Filter by dimensions, material, maker, period, city, stock and price. Paged. Returns near misses when little matches. |
| `get_piece` | Full specs and an image link. |
| `compare_pieces` | 2 to 4 pieces side by side. |
| `update_project` | Add, remove or swap pieces in a project. |
| `get_project` | Subtotal, longest lead time, anything sold. |

The tools follow what a designer is doing, not the shape of an API. Search rows are short so a page of results stays small in context. Errors say what to do next.

## Sign in

OAuth 2.1 authorization code flow with PKCE (S256), dynamic client registration, and the discovery documents from RFC 9728 and RFC 8414. Codes, tokens and client ids are signed JWTs, so there is no database.

## Limits

- No real accounts. Each sign in creates a new demo designer.
- Projects live in memory and reset when the function restarts.
- Single use of codes is tracked per instance. A real server would store this.
- Tokens cannot be revoked and an old refresh token works until it expires. A real server would store and rotate them.
- Images are to scale outlines.

## Run

```bash
npm install
OAUTH_SECRET=$(openssl rand -hex 32) npm run dev
npm test
```
