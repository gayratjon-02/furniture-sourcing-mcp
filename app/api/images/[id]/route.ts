import { findPiece } from "../../../../lib/catalog";

// A to-scale outline in place of product photography.
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const piece = findPiece((await context.params).id);
  if (!piece) return new Response("Not found", { status: 404 });

  const scale = 480 / Math.max(piece.widthCm, piece.heightCm);
  const width = Math.round(piece.widthCm * scale);
  const height = Math.round(piece.heightCm * scale);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" font-family="system-ui,sans-serif">
<rect width="640" height="640" fill="#f4f1ec"/>
<rect x="${320 - width / 2}" y="${560 - height}" width="${width}" height="${height}" fill="#8a6a52"/>
<text x="40" y="52" font-size="26" fill="#222">${piece.name}</text>
<text x="40" y="84" font-size="18" fill="#555">${piece.widthCm} x ${piece.depthCm} x ${piece.heightCm} cm</text>
</svg>`;

  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
}
