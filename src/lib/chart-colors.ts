// Categorical palette for per-category charts only (mirrors --chart-cat-1..8 in styles.css).
export const CHART_PALETTE = {
  dark: ["#8B7CF6", "#4FB3A3", "#E0A458", "#D9718A", "#5E9BE0", "#9BC16B", "#C48BE0", "#8E9AAF"],
  light: ["#6B5BD6", "#2F8F7F", "#C4801F", "#C24A6B", "#3478C6", "#6E9B3A", "#A25CC4", "#6B7688"],
} as const;

type RGB = [number, number, number];
function toRgb(hex: string): RGB | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (c: RGB) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
function lum([r, g, b]: RGB) {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Adjust only lightness so the colour stays readable on the theme background. */
export function adjustForTheme(hex: string, dark: boolean): string | null {
  let c = toRgb(hex);
  if (!c) return null;
  for (let i = 0; i < 10; i++) {
    const L = lum(c);
    if (dark && L < 0.12) c = c.map((v) => v + (255 - v) * 0.2) as RGB;
    else if (!dark && L > 0.45) c = c.map((v) => v * 0.82) as RGB;
    else break;
  }
  return toHex(c);
}

/**
 * Stable colour per category: user colour (lightness-adjusted) unless missing or too close
 * to an earlier one; then palette slot by the category's position in the user's list.
 */
export function categoryColorMap(
  ordered: { nome: string; cor: string | null }[],
  dark: boolean,
): Map<string, string> {
  const palette = CHART_PALETTE[dark ? "dark" : "light"];
  const out = new Map<string, string>();
  const used: RGB[] = [];
  ordered.forEach((c, i) => {
    let color = c.cor ? adjustForTheme(c.cor, dark) : null;
    const rgb = color ? toRgb(color) : null;
    if (!rgb || used.some((u) => dist(u, rgb) < 60)) color = palette[i % palette.length]!;
    used.push(toRgb(color!)!);
    out.set(c.nome, color!);
  });
  return out;
}

/** First palette colour not yet used by any of the user's categories. */
export function suggestCategoryColor(existing: (string | null)[]): string {
  const taken = new Set(existing.map((c) => c?.toLowerCase()));
  return CHART_PALETTE.dark.find((c) => !taken.has(c.toLowerCase())) ?? CHART_PALETTE.dark[0];
}
