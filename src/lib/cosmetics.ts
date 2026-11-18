// Display helpers for shop cosmetics. Prices and rules live on the server (shop_items + purchase_cosmetic).
export const RARITIES = ["comum", "raro", "epico", "lendario"] as const;
export type Rarity = (typeof RARITIES)[number];
export const RARITY_DOT: Record<Rarity, string> = {
  comum: "#9ca3af",
  raro: "#3b82f6",
  epico: "#a855f7",
  lendario: "#f59e0b",
};
export const AVATAR_COLLECTIONS = ["animals", "fantasy", "space", "nature", "energy", "fun"] as const;
export const SHOP_TABS = ["avatar", "moldura", "titulo", "tema", "efeito", "som"] as const;
export type ShopTab = (typeof SHOP_TABS)[number];
export const LEGACY_CATEGORIES = ["tema", "efeito", "som"];
export const rarityRank = (r: string) => Math.max(0, RARITIES.indexOf(r as Rarity));
export const RUNTIME_CATEGORIES = ["tema", "efeito", "som"] as const;
/** Thumbnail hints for effect cards (colour + loop motion). */
export const EFFECT_THUMB: Record<string, { color: string; motion: "up" | "down" | "burst" }> = {
  sparks: { color: "#FFD66B", motion: "burst" }, coins: { color: "#E8B84B", motion: "down" }, snow: { color: "#FFFFFF", motion: "down" },
  petals: { color: "#F29BB8", motion: "down" }, fireworks: { color: "#B58BFF", motion: "burst" }, shooting_stars: { color: "#FFFFFF", motion: "burst" },
  lightning: { color: "#BFE3FF", motion: "burst" }, bubbles: { color: "#9FE7FF", motion: "up" }, shockwave: { color: "var(--accent)", motion: "burst" },
  stars: { color: "#FFD66B", motion: "burst" }, hearts: { color: "#F29BB8", motion: "up" }, fire: { color: "#F2994A", motion: "up" },
};
