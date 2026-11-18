// Display mirror of public.ai_limits() — the database function is the source of truth and enforces them.
export const AI_LIMITS = { chat: 10, suggest: 5, review: 1 } as const;
export const CHAT_MAX_INPUT = 500;
export const HISTORY_CONTEXT = 20;
export type AiAction = keyof typeof AI_LIMITS;
