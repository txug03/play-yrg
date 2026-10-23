import type { ActivityDay } from "@/hooks/use-progression";
/** Presentation only; all totals and reward decisions come from authenticated database functions. */
export function activityBand(
  day: Pick<ActivityDay, "done" | "due">,
): "free" | "none" | "veryLow" | "low" | "moderate" | "high" | "perfect" {
  if (day.due === 0 && day.done === 0) return "free";
  if (day.done === 0) return "none";
  const pct = day.due > 0 ? (day.done / day.due) * 100 : 100;
  if (pct >= 100) return "perfect";
  if (pct >= 75) return "high";
  if (pct >= 50) return "moderate";
  if (pct >= 25) return "low";
  return "veryLow";
}
export function bossLife(run: { state: string; done: number; target: number }) {
  return run.state === "defeated"
    ? 0
    : Math.max(0, 100 - (run.done / Math.max(1, run.target)) * 100);
}
