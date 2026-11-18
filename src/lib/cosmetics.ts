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
export const SHOP_TABS = ["avatar", "moldura", "titulo", "outros"] as const;
export type ShopTab = (typeof SHOP_TABS)[number];
export const LEGACY_CATEGORIES = ["tema", "efeito", "som"];
export const rarityRank = (r: string) => Math.max(0, RARITIES.indexOf(r as Rarity));
