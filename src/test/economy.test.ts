import { describe, expect, it } from "vitest";
import { CHEST_ODDS, COMEBACK_REWARD, DIFFICULTY_COINS, MAX_FREEZES, PERFECT_DAY_COINS, nextMonthStart } from "@/lib/game";

describe("economy rules (display mirrors of DB functions)", () => {
  it("coins per difficulty", () => {
    expect(DIFFICULTY_COINS).toEqual({ facil: 2, media: 4, dificil: 7, epica: 12 });
  });
  it("perfect day gives 10 coins", () => expect(PERFECT_DAY_COINS).toBe(10));
  it("comeback gives 30 XP and 10 coins", () => expect(COMEBACK_REWARD).toEqual({ xp: 30, coins: 10 }));
  it("freeze cap is 2", () => expect(MAX_FREEZES).toBe(2));
  it("chest odds sum to 100 with the agreed table", () => {
    expect(CHEST_ODDS.map((o) => [o.coins, o.pct])).toEqual([[5, 50], [10, 30], [20, 15], [50, 5]]);
    expect(CHEST_ODDS.reduce((a, o) => a + o.pct, 0)).toBe(100);
  });
  it("freeze refill date is the 1st of next month", () => expect(nextMonthStart("2026-12-15")).toBe("2027-01-01"));
});
