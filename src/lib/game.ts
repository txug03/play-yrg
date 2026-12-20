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

/** Today on this device, for form defaults before the profile time zone is known. */
export const deviceToday = () => localToday(Intl.DateTimeFormat().resolvedOptions().timeZone);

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

// ---------- Phase 2: periods, recurrences, goals (display mirrors only) ----------
export type PeriodType = "diaria" | "semanal" | "mensal" | "unica";
export type RecurrenceMode = "dias_fixos" | "x_por_periodo" | "dia_do_mes";
export type GoalSize = "pequeno" | "medio" | "grande" | "epico";
export const PERIOD_TYPES: PeriodType[] = ["diaria", "semanal", "mensal", "unica"];
export const GOAL_SIZES: GoalSize[] = ["pequeno", "medio", "grande", "epico"];
export const GOAL_XP: Record<GoalSize, number> = { pequeno: 100, medio: 250, grande: 500, epico: 1000 };
export const PERIOD_BONUS_MULT = { semanal: 2, mensal: 4 } as const;
export const MONTH_DAY_MULT = 3;

const toDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
};
export const weekStart = (iso: string) => addDays(iso, -((dowOf(iso) + 6) % 7));
export const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
export const monthEnd = (iso: string) => {
  const d = toDate(monthStart(iso));
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return toIso(d);
};
export const addMonths = (iso: string, n: number) => {
  const d = toDate(monthStart(iso));
  d.setUTCMonth(d.getUTCMonth() + n);
  return toIso(d);
};
export const dayOfMonth = (iso: string) => Number(iso.slice(8, 10));
export const isMonthDay = (iso: string, days: number[]) =>
  days.includes(dayOfMonth(iso)) || (days.includes(0) && iso === monthEnd(iso));

export function datesBetween(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

type PeriodTask = {
  id: string;
  tipo_periodo: PeriodType;
  modo_recorrencia: RecurrenceMode;
  meta_vezes: number;
  dias_do_mes: number[];
  dias_da_semana: number[];
  ativa: boolean;
};
type Completion = { task_id: string; data: string };

export type PeriodStatus = {
  done: number;
  total: number;
  reached: boolean;
  doneToday: boolean;
  canCheck: boolean;
  dueNow: boolean;
  missed: number;
};

/** Progress of a weekly/monthly task in the period that contains `ref` (today = `today`). */
export function periodStatus(task: PeriodTask, completions: Completion[], ref: string, today: string): PeriodStatus {
  const mine = completions.filter((c) => c.task_id === task.id);
  const doneToday = mine.some((c) => c.data === today);
  if (task.tipo_periodo === "mensal" && task.modo_recorrencia === "dia_do_mes") {
    const targets = datesBetween(monthStart(ref), monthEnd(ref)).filter((d) => isMonthDay(d, task.dias_do_mes));
    let done = 0;
    let missed = 0;
    for (const d of targets) {
      const hit = mine.some((c) => c.data === d || c.data === addDays(d, 1));
      if (hit) done++;
      else if (addDays(d, 1) < today) missed++;
    }
    const yest = addDays(today, -1);
    const dueNow =
      isMonthDay(today, task.dias_do_mes) ||
      (isMonthDay(yest, task.dias_do_mes) && !mine.some((c) => c.data === yest));
    return { done, total: targets.length, reached: done >= targets.length && targets.length > 0, doneToday, canCheck: doneToday || dueNow, dueNow, missed };
  }
  const from = task.tipo_periodo === "semanal" ? weekStart(ref) : monthStart(ref);
  const to = task.tipo_periodo === "semanal" ? addDays(from, 6) : monthEnd(ref);
  const done = mine.filter((c) => c.data >= from && c.data <= to).length;
  const reached = done >= task.meta_vezes;
  const dueNow = task.dias_da_semana.includes(dowOf(today));
  return { done, total: task.meta_vezes, reached, doneToday, canCheck: doneToday || (!reached && dueNow), dueNow, missed: 0 };
}

export type GoalLike = { modo_progresso: "marcos" | "numerico"; valor_alvo: number | null; valor_atual: number; estado: string };
export function goalProgress(goal: GoalLike, milestones: { concluido: boolean }[]) {
  if (goal.estado === "concluido") return 100;
  if (goal.modo_progresso === "numerico") {
    if (!goal.valor_alvo) return 0;
    return Math.min(100, (Number(goal.valor_atual) / Number(goal.valor_alvo)) * 100);
  }
  if (milestones.length === 0) return 0;
  return (milestones.filter((m) => m.concluido).length / milestones.length) * 100;
}

export function daysUntil(today: string, date: string) {
  return Math.round((toDate(date).getTime() - toDate(today).getTime()) / 86400000);
}

// ---------- Phase 3: economy (display mirrors only) ----------
export const DIFFICULTY_COINS: Record<Difficulty, number> = { facil: 2, media: 4, dificil: 7, epica: 12 };
export const PERFECT_DAY_COINS = 10;
export const COMEBACK_REWARD = { xp: 30, coins: 10 } as const;
export const MAX_FREEZES = 2;
/** Daily chest coin odds (server decides; shown to the user for transparency). */
export const CHEST_ODDS = [
  { coins: 5, pct: 50 },
  { coins: 10, pct: 30 },
  { coins: 20, pct: 15 },
  { coins: 50, pct: 5 },
] as const;
export const SHOP_CATEGORIES = ["avatar", "moldura", "tema", "efeito", "som", "titulo"] as const;
export type ShopCategory = (typeof SHOP_CATEGORIES)[number];
export const FRAME_CLASS: Record<string, string> = {
  neon: "ring-4 ring-primary shadow-glow",
  gold: "ring-4 ring-gold",
  fire: "ring-4 ring-flame",
};
/** First day of the next month (when a freeze is added back). */
export const nextMonthStart = (iso: string) => addMonths(iso, 1);
