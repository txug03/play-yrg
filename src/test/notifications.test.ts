import { describe, expect, it } from "vitest";
import { badgeCount, inQuietHours, isSnoozed, pickVariant, snoozeUntil } from "@/lib/notify-rules";

describe("notification rules", () => {
  it("default quiet hours 22:30–07:30 wrap past midnight", () => {
    expect(inQuietHours("23:00", "22:30", "07:30")).toBe(true);
    expect(inQuietHours("07:00", "22:30", "07:30")).toBe(true);
    expect(inQuietHours("07:30", "22:30", "07:30")).toBe(false);
    expect(inQuietHours("21:00", "22:30", "07:30")).toBe(false);
  });
  it("same-day quiet window", () => {
    expect(inQuietHours("13:00", "12:00", "14:00")).toBe(true);
    expect(inQuietHours("14:00", "12:00", "14:00")).toBe(false);
  });
  it("install 'not now' hides the invite for 14 days", () => {
    const now = 1_000_000;
    const until = snoozeUntil(now);
    expect(isSnoozed(until, now + 13 * 86400000)).toBe(true);
    expect(isSnoozed(until, now + 14 * 86400000)).toBe(false);
  });
  it("badge counts remaining tasks and clears when the day is complete", () => {
    expect(badgeCount(5, 2)).toBe(3);
    expect(badgeCount(3, 3)).toBe(0);
  });
  it("text variants stay within 1..4 and are stable per seed", () => {
    const v = pickVariant("user-noite-2026-11-18");
    expect(v).toBeGreaterThanOrEqual(1);
    expect(v).toBeLessThanOrEqual(4);
    expect(pickVariant("user-noite-2026-11-18")).toBe(v);
  });
});
