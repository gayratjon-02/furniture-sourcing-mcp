import { PIECES, type Availability, type Category, type Piece } from "./catalog";

export interface Filters {
  category?: Category;
  material?: string;
  maxWidthCm?: number;
  maxDepthCm?: number;
  maxHeightCm?: number;
  maxPriceUsd?: number;
  maker?: string;
  period?: string;
  location?: string;
  availability?: Availability;
}

export interface NearMiss {
  piece: Piece;
  reason: string;
}

export interface SearchResult {
  pieces: Piece[];
  total: number;
  nextCursor?: string;
  nearMisses: NearMiss[];
}

// How far past a limit a piece can be and still be worth mentioning.
const WIDTH_SLACK = 1.06;
const PRICE_SLACK = 1.12;

const same = (a: string, b: string) => a.toLowerCase() === b.trim().toLowerCase();

function fitsFixedFilters(piece: Piece, f: Filters): boolean {
  if (f.category && piece.category !== f.category) return false;
  if (f.material && !piece.materials.some((m) => same(m, f.material!))) return false;
  if (f.maker && !piece.maker.toLowerCase().includes(f.maker.trim().toLowerCase())) return false;
  if (f.period && !same(piece.period, f.period)) return false;
  if (f.location && !same(piece.location, f.location)) return false;
  if (f.availability ? piece.availability !== f.availability : piece.availability === "sold") return false;
  if (f.maxDepthCm && piece.depthCm > f.maxDepthCm) return false;
  if (f.maxHeightCm && piece.heightCm > f.maxHeightCm) return false;
  return true;
}

function overBy(piece: Piece, f: Filters): string[] {
  const reasons: string[] = [];
  if (f.maxWidthCm && piece.widthCm > f.maxWidthCm) reasons.push(`${piece.widthCm - f.maxWidthCm} cm wider`);
  if (f.maxPriceUsd && piece.priceUsd > f.maxPriceUsd) reasons.push(`$${piece.priceUsd - f.maxPriceUsd} over budget`);
  return reasons;
}

function closeEnough(piece: Piece, f: Filters): boolean {
  if (f.maxWidthCm && piece.widthCm > f.maxWidthCm * WIDTH_SLACK) return false;
  if (f.maxPriceUsd && piece.priceUsd > f.maxPriceUsd * PRICE_SLACK) return false;
  return true;
}

export function searchPieces(filters: Filters, limit = 5, cursor?: string): SearchResult {
  const offset = cursor ? Number(cursor) : 0;
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("Invalid cursor. Pass the next_cursor value from the previous search, or leave it out.");
  }

  const candidates = PIECES.filter((piece) => fitsFixedFilters(piece, filters));
  const matches = candidates
    .filter((piece) => overBy(piece, filters).length === 0)
    .sort((a, b) => a.priceUsd - b.priceUsd);

  const nearMisses =
    matches.length < 3
      ? candidates
          .filter((piece) => overBy(piece, filters).length > 0 && closeEnough(piece, filters))
          .map((piece) => ({ piece, reason: overBy(piece, filters).join(" and ") }))
          .slice(0, 3)
      : [];

  const end = offset + limit;
  return {
    pieces: matches.slice(offset, end),
    total: matches.length,
    nextCursor: end < matches.length ? String(end) : undefined,
    nearMisses,
  };
}
