export const CATEGORIES = ["sideboard", "dining_table", "coffee_table", "lounge_chair", "pendant_light", "bed"] as const;
export const AVAILABILITY = ["in_stock", "made_to_order", "sold"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Availability = (typeof AVAILABILITY)[number];

export interface Piece {
  id: string;
  name: string;
  category: Category;
  materials: string[];
  widthCm: number;
  depthCm: number;
  heightCm: number;
  priceUsd: number;
  maker: string;
  period: string;
  location: string;
  availability: Availability;
  leadTimeWeeks: number;
}

type Row = [
  string, string, Category, string, number, number, number, number, string, string, string, Availability, number,
];

// Invented pieces and makers. Nothing here is real inventory.
const rows: Row[] = [
  ["sb-01", "Halde Low Sideboard", "sideboard", "walnut", 168, 45, 72, 3650, "Studio Halde", "contemporary", "New York", "in_stock", 2],
  ["sb-02", "Pier Four Door Cabinet", "sideboard", "walnut,brass", 176, 48, 78, 3900, "North Pier Workshop", "contemporary", "Chicago", "made_to_order", 9],
  ["sb-03", "Brun Tambour Credenza", "sideboard", "walnut", 186, 46, 70, 3400, "Atelier Brun", "1960s", "London", "in_stock", 4],
  ["sb-04", "Mora Slatted Sideboard", "sideboard", "walnut", 160, 44, 75, 4400, "Mora and Finch", "contemporary", "Copenhagen", "made_to_order", 11],
  ["sb-05", "Kiln Street Server", "sideboard", "oak", 150, 42, 80, 2200, "Kiln Street", "contemporary", "Los Angeles", "in_stock", 2],
  ["sb-06", "Vestre Teak Credenza", "sideboard", "teak", 200, 47, 76, 5200, "Vestre Archive", "1950s", "Copenhagen", "sold", 0],
  ["sb-07", "Lune Compact Buffet", "sideboard", "walnut,travertine", 124, 44, 82, 2900, "Maison Lune", "contemporary", "Milan", "in_stock", 6],
  ["dt-01", "Pier Trestle Table", "dining_table", "walnut", 220, 95, 74, 5800, "North Pier Workshop", "contemporary", "Chicago", "made_to_order", 10],
  ["dt-02", "Halde Round Table", "dining_table", "oak", 130, 130, 75, 2750, "Studio Halde", "contemporary", "New York", "in_stock", 2],
  ["dt-03", "Brun Extending Table", "dining_table", "teak", 160, 90, 73, 3200, "Atelier Brun", "1960s", "London", "in_stock", 4],
  ["ct-01", "Lune Travertine Table", "coffee_table", "travertine", 110, 70, 36, 2400, "Maison Lune", "1970s", "Milan", "in_stock", 6],
  ["ct-02", "Kiln Street Plank Table", "coffee_table", "ash", 120, 60, 40, 980, "Kiln Street", "contemporary", "Los Angeles", "in_stock", 1],
  ["ct-03", "Mora Drum Table", "coffee_table", "walnut", 90, 90, 34, 1650, "Mora and Finch", "contemporary", "Copenhagen", "made_to_order", 7],
  ["lc-01", "Vestre Sling Chair", "lounge_chair", "teak,leather", 72, 80, 76, 2100, "Vestre Archive", "1950s", "Copenhagen", "in_stock", 5],
  ["lc-02", "Halde Cloud Chair", "lounge_chair", "boucle,oak", 84, 86, 72, 1850, "Studio Halde", "contemporary", "New York", "made_to_order", 8],
  ["lc-03", "Brun Wing Chair", "lounge_chair", "leather,walnut", 78, 82, 98, 2650, "Atelier Brun", "1960s", "London", "in_stock", 4],
  ["pl-01", "Lune Dome Pendant", "pendant_light", "brass", 45, 45, 28, 640, "Maison Lune", "contemporary", "Milan", "in_stock", 3],
  ["pl-02", "Pier Linear Light", "pendant_light", "brass", 140, 12, 10, 1200, "North Pier Workshop", "contemporary", "Chicago", "made_to_order", 6],
  ["bd-01", "Mora Platform Bed", "bed", "walnut", 178, 214, 90, 4100, "Mora and Finch", "contemporary", "Copenhagen", "made_to_order", 12],
  ["bd-02", "Kiln Street Frame Bed", "bed", "oak", 168, 212, 85, 1900, "Kiln Street", "contemporary", "Los Angeles", "in_stock", 2],
];

export const PIECES: Piece[] = rows.map(
  ([id, name, category, materials, widthCm, depthCm, heightCm, priceUsd, maker, period, location, availability, leadTimeWeeks]) => ({
    id, name, category, materials: materials.split(","), widthCm, depthCm, heightCm, priceUsd,
    maker, period, location, availability, leadTimeWeeks,
  }),
);

export function findPiece(id: string): Piece | undefined {
  return PIECES.find((piece) => piece.id === id);
}
