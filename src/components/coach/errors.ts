const ERRORS = ["ai_limit", "ai_consent", "ai_rate", "ai_payment", "ai_failed"];
/** Maps a coach server error to a friendly translated message key. */
export function coachErrorKey(e: unknown) {
  const m = (e as Error)?.message ?? "";
  return `coach.errors.${ERRORS.find((x) => m.includes(x)) ?? "ai_failed"}`;
}
