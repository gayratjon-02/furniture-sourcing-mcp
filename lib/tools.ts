import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { AVAILABILITY, CATEGORIES, findPiece, type Piece } from "./catalog";
import { summarise, updateProject } from "./projects";
import { searchPieces } from "./search";

type Context = { http?: { authInfo?: { scopes: string[]; extra?: Record<string, unknown> } } };

// Short rows keep a page of results small in the model's context. get_piece returns the rest.
const row = (p: Piece) => ({
  id: p.id,
  name: p.name,
  maker: p.maker,
  size_cm: `${p.widthCm} W x ${p.depthCm} D x ${p.heightCm} H`,
  materials: p.materials.join(", "),
  price_usd: p.priceUsd,
  availability: p.availability,
  lead_time_weeks: p.leadTimeWeeks,
  location: p.location,
});

const reply = (data: Record<string, unknown>) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
  structuredContent: data,
});

const failure = (error: unknown) => ({
  content: [{ type: "text" as const, text: error instanceof Error ? error.message : "Something went wrong" }],
  isError: true,
});

const run = (work: () => Record<string, unknown>) => {
  try {
    return reply(work());
  } catch (error) {
    return failure(error);
  }
};

const requirePiece = (id: string) => {
  const piece = findPiece(id);
  if (!piece) throw new Error(`No piece with id "${id}". Use search_pieces to get valid ids.`);
  return piece;
};

function userId(ctx: Context, scope: string): string {
  const auth = ctx.http?.authInfo;
  if (!auth?.scopes.includes(scope)) throw new Error(`Sign in again and allow ${scope}.`);
  return String(auth.extra?.userId);
}

export function registerTools(server: McpServer) {
  server.registerTool(
    "search_pieces",
    {
      title: "Search furniture",
      description:
        "Find pieces that fit a brief. Use exact limits the user gave (width, depth, height, price). " +
        "Results are cheapest first. When fewer than 3 match, near_misses lists close options and what is off, " +
        "so you can offer them instead of saying nothing was found.",
      inputSchema: z.object({
        category: z.enum(CATEGORIES).optional(),
        material: z.string().optional().describe("One material such as walnut, oak, teak, brass or leather"),
        max_width_cm: z.number().positive().optional(),
        max_depth_cm: z.number().positive().optional(),
        max_height_cm: z.number().positive().optional(),
        max_price_usd: z.number().positive().optional(),
        maker: z.string().optional(),
        period: z.string().optional().describe("1950s, 1960s, 1970s or contemporary"),
        location: z.string().optional().describe("City the piece ships from"),
        availability: z.enum(AVAILABILITY).optional().describe("Sold pieces are hidden unless asked for"),
        limit: z.number().int().min(1).max(20).default(5),
        cursor: z.string().optional().describe("next_cursor from the previous page"),
      }),
      annotations: { readOnlyHint: true },
    },
    async (args) =>
      run(() => {
        const found = searchPieces(
          {
            category: args.category,
            material: args.material,
            maxWidthCm: args.max_width_cm,
            maxDepthCm: args.max_depth_cm,
            maxHeightCm: args.max_height_cm,
            maxPriceUsd: args.max_price_usd,
            maker: args.maker,
            period: args.period,
            location: args.location,
            availability: args.availability,
          },
          args.limit,
          args.cursor,
        );
        return {
          total: found.total,
          results: found.pieces.map(row),
          next_cursor: found.nextCursor ?? null,
          near_misses: found.nearMisses.map((m) => ({ ...row(m.piece), why_not_exact: m.reason })),
        };
      }),
  );

  server.registerTool(
    "get_piece",
    {
      title: "Piece details",
      description: "Full specs and image link for one piece. Call it before quoting details that search did not return.",
      inputSchema: z.object({ id: z.string() }),
      annotations: { readOnlyHint: true },
    },
    async ({ id }, ctx: Context) =>
      run(() => {
        const piece = requirePiece(id);
        const origin = ctx.http?.authInfo?.extra?.origin ?? "";
        return { ...row(piece), category: piece.category, period: piece.period, image_url: `${origin}/api/images/${id}` };
      }),
  );

  server.registerTool(
    "compare_pieces",
    {
      title: "Compare pieces",
      description: "Put 2 to 4 pieces side by side when the user is choosing between them.",
      inputSchema: z.object({ ids: z.array(z.string()).min(2).max(4) }),
      annotations: { readOnlyHint: true },
    },
    async ({ ids }) => run(() => ({ pieces: ids.map((id) => row(requirePiece(id))) })),
  );

  server.registerTool(
    "update_project",
    {
      title: "Save or swap pieces",
      description:
        "Add or remove pieces in a project, creating it if needed. To swap, pass the old id in remove and the new id in add. " +
        "Returns the new cost summary.",
      inputSchema: z.object({
        project: z.string().min(1).max(60),
        add: z.array(z.string()).max(30).default([]),
        remove: z.array(z.string()).max(30).default([]),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ project, add, remove }, ctx: Context) =>
      run(() => updateProject(userId(ctx, "projects:write"), project, add, remove)),
  );

  server.registerTool(
    "get_project",
    {
      title: "Project cost summary",
      description: "Items, subtotal, longest lead time and anything no longer available in one project.",
      inputSchema: z.object({ project: z.string().min(1).max(60) }),
      annotations: { readOnlyHint: true },
    },
    async ({ project }, ctx: Context) => run(() => summarise(userId(ctx, "catalog:read"), project)),
  );
}
