import { describe, expect, it } from "vitest";
import { AI_LIMITS } from "@/lib/coach-limits";
import { DUO_TARGET_DAYS, FRIEND_REQUEST_DAILY_LIMIT, NUDGE_DAILY_LIMIT, USERNAME_RE, suggestUsername } from "@/hooks/use-social";

describe("phase 6 rules", () => {
  it("coach limits: 10 chats/day, 5 suggestions/day, 1 review/week", () => {
    expect(AI_LIMITS).toEqual({ chat: 10, suggest: 5, review: 1 });
  });
  it("friend requests limited to 20 per day", () => expect(FRIEND_REQUEST_DAILY_LIMIT).toBe(20));
  it("nudges limited to 3 per day", () => expect(NUDGE_DAILY_LIMIT).toBe(3));
  it("duo challenge needs 5 of 7 days", () => expect(DUO_TARGET_DAYS).toBe(5));
  it("username: 3-20 letters, numbers and _", () => {
    expect(USERNAME_RE.test("ab")).toBe(false);
    expect(USERNAME_RE.test("abc")).toBe(true);
    expect(USERNAME_RE.test("a".repeat(21))).toBe(false);
    expect(USERNAME_RE.test("joão")).toBe(false);
    expect(USERNAME_RE.test("Joao_99")).toBe(true);
  });
  it("suggested username from name is valid", () => {
    expect(suggestUsername("João Silva")).toBe("joao_silva");
    expect(USERNAME_RE.test(suggestUsername("Al"))).toBe(true);
  });
});
