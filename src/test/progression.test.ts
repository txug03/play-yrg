import { describe, expect, it } from "vitest";
import { activityBand, bossLife } from "@/lib/progression";
describe("Activity bands", () => {
  it("does not classify unscheduled days as failures", () =>
    expect(activityBand({ done: 0, due: 0 })).toBe("free"));
  it("distinguishes zero activity", () => expect(activityBand({ done: 0, due: 100 })).toBe("none"));
  it("uses 1–24 percent for very low", () => {
    expect(activityBand({ done: 1, due: 100 })).toBe("veryLow");
    expect(activityBand({ done: 24, due: 100 })).toBe("veryLow");
  });
  it("uses 25–49 percent for low", () => {
    expect(activityBand({ done: 25, due: 100 })).toBe("low");
    expect(activityBand({ done: 49, due: 100 })).toBe("low");
  });
  it("uses 50–74 percent for moderate", () => {
    expect(activityBand({ done: 50, due: 100 })).toBe("moderate");
    expect(activityBand({ done: 74, due: 100 })).toBe("moderate");
  });
  it("uses 75–99 percent for high", () => {
    expect(activityBand({ done: 75, due: 100 })).toBe("high");
    expect(activityBand({ done: 99, due: 100 })).toBe("high");
  });
  it("uses 100 percent for perfect", () =>
    expect(activityBand({ done: 100, due: 100 })).toBe("perfect"));
});
describe("Boss health presentation", () => {
  it("starts at 100 percent for the initial 25-task boss", () =>
    expect(bossLife({ state: "active", done: 0, target: 25 })).toBe(100));
  it("shows 40 percent life at 15/25", () =>
    expect(bossLife({ state: "active", done: 15, target: 25 })).toBe(40));
  it("stays defeated after undo", () =>
    expect(bossLife({ state: "defeated", done: 24, target: 25 })).toBe(0));
});
