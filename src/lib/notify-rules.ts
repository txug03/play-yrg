// Pure rules shared by UI and tests. Delivery decisions themselves live in the database (notifications_due).
export const SNOOZE_DAYS = 14;
export const VARIANTS = 4;

/** Mirrors public.in_quiet_hours: "HH:MM" strings, window may wrap past midnight. */
export function inQuietHours(t: string, start: string, end: string): boolean {
  const m = (x: string) => {
    const [h = "0", mm = "0"] = x.split(":");
    return Number(h) * 60 + Number(mm);
  };
  const v = m(t), s = m(start), e = m(end);
  if (s === e) return false;
  return s < e ? v >= s && v < e : v >= s || v < e;
}

export function isSnoozed(until: number | null, now = Date.now()): boolean {
  return until != null && now < until;
}

export function snoozeUntil(now = Date.now()): number {
  return now + SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

/** Deterministic variant per user/day/type so retries pick the same text. */
export function pickVariant(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return (Math.abs(h) % VARIANTS) + 1;
}

/** Remaining daily tasks shown on the app badge. */
export function badgeCount(due: number, done: number): number {
  return Math.max(due - done, 0);
}

/** Notifications count as on only with the master switch, an active subscription on this device and that subscription saved for the user. */
export function notificationsOn(o: { master: boolean; deviceActive: boolean; saved: boolean }): boolean {
  return o.master && o.deviceActive && o.saved;
}

/** Notices stay hidden while any check is still running, so they never flash. */
export function showNotifNotice(o: { checking: boolean; snoozed: boolean; on: boolean; supported: boolean }): boolean {
  return !o.checking && !o.snoozed && !o.on && o.supported;
}

export function showInstallNotice(o: { completions: number | undefined; install: "checking" | "installed" | "available"; snoozed: boolean | null }): boolean {
  return (o.completions ?? 0) > 0 && o.install === "available" && o.snoozed === false;
}

export type ChestWidget = "hidden" | "progress" | "ready";
/** Phone chest widget: nothing before the first mission or once opened; ready when the server says the day is met. */
export function chestWidgetState(o: { loaded: boolean; opened: boolean; met: boolean; done: number }): ChestWidget {
  if (!o.loaded || o.opened) return "hidden";
  if (o.met) return "ready";
  return o.done > 0 ? "progress" : "hidden";
}

// ---------- Engagement notifications (mirror of public.notifications_due, which decides what is sent) ----------
/** Types that share the daily cap, highest priority first. Task reminders, social and test are outside it. */
export const ENGAGEMENT_PRIORITY = ["congelamento", "ultima_hora", "noite", "manha", "meta_semana", "objetivo_prazo", "mensal_fecho", "marco_streak", "resumo_semana", "regresso"] as const;
export const DAILY_CAP = 3;
export const COMEBACK_MARKS = [2, 7, 14, 30] as const;
/** From this many days without opening the app, only the comeback invite is sent. */
export const AWAY_DAYS = 2;

/** Position in the priority order; types outside the cap come first (0). */
export function engagementRank(tipo: string): number {
  return (ENGAGEMENT_PRIORITY as readonly string[]).indexOf(tipo) + 1;
}

/** 7, 14, 30, 60, 100, then every 50 days (150, 200...). */
export function isStreakMilestone(streak: number): boolean {
  return [7, 14, 30, 60, 100].includes(streak) || (streak >= 150 && streak % 50 === 0);
}

export function isComebackMark(daysAway: number): boolean {
  return (COMEBACK_MARKS as readonly number[]).includes(daysAway);
}

/**
 * Which of the types due right now are sent: priority order, at most 3 a day counting what was already sent,
 * keeping room for higher-priority types that can still come later today, and only the comeback invite when away.
 */
export function pickEngagement(o: { due: string[]; sentToday: number; pendingLater?: string[]; daysAway?: number }): string[] {
  const out: string[] = [];
  const due = [...o.due].filter((x) => engagementRank(x) > 0).sort((a, b) => engagementRank(a) - engagementRank(b));
  for (const tipo of due) {
    if ((o.daysAway ?? 0) >= AWAY_DAYS && tipo !== "regresso") continue;
    const reserved = (o.pendingLater ?? []).filter((x) => engagementRank(x) > 0 && engagementRank(x) < engagementRank(tipo)).length;
    if (o.sentToday + out.length + reserved < DAILY_CAP) out.push(tipo);
  }
  return out;
}
