// Client-side mirrors of the server rules, used only for display.
// The authoritative calculations live in the database (toggle_task / sync_streak).

export type Difficulty = "facil" | "media" | "dificil" | "epica";
export const DIFFICULTIES: Difficulty[] = ["facil", "media", "dificil", "epica"];
export const DIFFICULTY_XP: Record<Difficulty, number> = { facil: 10, media: 20, dificil: 35, epica: 50 };
export const PERFECT_DAY_BONUS = 50;

export const xpToNext = (level: number) => Math.round(100 * Math.pow(level, 1.4));

export function levelProgress(xpTotal: number) {
  let level = 1;
  let rest = xpTotal;
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  return { level, current: rest, needed: xpToNext(level) };
}

export function titleKey(level: number) {
  if (level >= 31) return "titles.legend";
  if (level >= 16) return "titles.master";
  if (level >= 6) return "titles.warrior";
  return "titles.apprentice";
}

export function streakMultiplier(streak: number) {
  if (streak >= 100) return 2;
  if (streak >= 30) return 1.5;
  if (streak >= 7) return 1.2;
  return 1;
}

export function localToday(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function dowOf(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

export function weekdayNames(lang: string, style: "short" | "long" = "short") {
  const fmt = new Intl.DateTimeFormat(lang, { weekday: style, timeZone: "UTC" });
  // 7 Jan 2024 is a Sunday -> index 0
  return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 7 + i))));
}

export const AVATARS = ["🧙", "🦸", "🥷", "🧝", "🐉", "🦊", "🐺", "🦁", "🤖", "👾", "⚔️", "🛡️", "🔥", "⚡", "🌙", "🚀"];

export const DEFAULT_CATEGORIES = [
  { key: "health", emoji: "💪", cor: "#22c55e" },
  { key: "mind", emoji: "🧠", cor: "#a855f7" },
  { key: "work", emoji: "💼", cor: "#3b82f6" },
  { key: "home", emoji: "🏠", cor: "#f59e0b" },
  { key: "finance", emoji: "💰", cor: "#eab308" },
  { key: "social", emoji: "🤝", cor: "#ec4899" },
] as const;
export type DefaultCategoryKey = (typeof DEFAULT_CATEGORIES)[number]["key"];

export const CATEGORY_COLORS = ["#a855f7", "#22d3ee", "#22c55e", "#f59e0b", "#ef4444", "#ec4899", "#3b82f6", "#eab308"];

export const SUGGESTIONS: Record<DefaultCategoryKey, { key: string; dificuldade: Difficulty }[]> = {
  health: [
    { key: "water", dificuldade: "facil" },
    { key: "workout", dificuldade: "dificil" },
  ],
  mind: [
    { key: "read", dificuldade: "media" },
    { key: "meditate", dificuldade: "facil" },
  ],
  work: [
    { key: "deepwork", dificuldade: "dificil" },
    { key: "plan", dificuldade: "facil" },
  ],
  home: [
    { key: "bed", dificuldade: "facil" },
    { key: "clean", dificuldade: "media" },
  ],
  finance: [
    { key: "expenses", dificuldade: "facil" },
    { key: "nospend", dificuldade: "media" },
  ],
  social: [
    { key: "call", dificuldade: "media" },
    { key: "message", dificuldade: "facil" },
  ],
};
