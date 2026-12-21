import { describe, expect, it } from "vitest";
import { FEATURES, isAchievementVisible, isPathEnabled, serverFeatureFlags } from "@/config/features";
import { ITEMS, MOBILE_ITEMS } from "@/components/game/AppNav";

describe("feature switches", () => {
  it("hides the weekly boss and the coach from navigation while they are off", () => {
    const paths = [...ITEMS, ...MOBILE_ITEMS].map((i) => i.to as string);
    expect(paths.includes("/coach")).toBe(FEATURES.coachIA);
    expect(isPathEnabled("/boss")).toBe(FEATURES.bossSemanal);
    expect(isPathEnabled("/coach")).toBe(FEATURES.coachIA);
    expect(isPathEnabled("/today")).toBe(true);
  });
  it("ships with both features switched off", () => {
    expect(FEATURES).toEqual({ bossSemanal: false, coachIA: false });
    expect(serverFeatureFlags()).toEqual({ boss: false, coach: false });
  });
  it("hides only the boss achievement", () => {
    expect(isAchievementVisible("boss_hunter")).toBe(FEATURES.bossSemanal);
    expect(isAchievementVisible("collector")).toBe(true);
  });
});
