import { findPiece, type Piece } from "./catalog";

// Stands in for the real backend. Kept in memory, so it empties when the function restarts.
const projects = new Map<string, Set<string>>();

const key = (userId: string, name: string) => `${userId}:${name.trim().toLowerCase()}`;

export function updateProject(userId: string, name: string, add: string[], remove: string[]) {
  const unknown = [...add, ...remove].filter((id) => !findPiece(id));
  if (unknown.length) {
    throw new Error(`Unknown piece id: ${unknown.join(", ")}. Use search_pieces to get valid ids.`);
  }

  const items = projects.get(key(userId, name)) ?? new Set<string>();
  remove.forEach((id) => items.delete(id));
  add.forEach((id) => items.add(id));
  projects.set(key(userId, name), items);
  return summarise(userId, name);
}

export function summarise(userId: string, name: string) {
  const items = projects.get(key(userId, name));
  if (!items) {
    throw new Error(`No project called "${name}" yet. Create it by calling update_project with piece ids to add.`);
  }

  const pieces = [...items].map(findPiece).filter((p): p is Piece => Boolean(p));
  return {
    project: name,
    items: pieces.map((p) => ({ id: p.id, name: p.name, price_usd: p.priceUsd, availability: p.availability })),
    subtotal_usd: pieces.reduce((sum, p) => sum + p.priceUsd, 0),
    longest_lead_time_weeks: Math.max(0, ...pieces.map((p) => p.leadTimeWeeks)),
    unavailable: pieces.filter((p) => p.availability === "sold").map((p) => p.id),
  };
}
