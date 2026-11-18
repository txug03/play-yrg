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
