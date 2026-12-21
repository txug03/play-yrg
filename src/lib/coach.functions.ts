import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { FEATURES } from "@/config/features";
import { CHAT_MAX_INPUT, HISTORY_CONTEXT, type AiAction } from "@/lib/coach-limits";

type Rpc = (n: string, a?: object) => Promise<{ data: unknown; error: { message: string } | null }>;

/** The coach cannot be called while it is switched off, even from outside the interface. */
function assertCoachOn() {
  if (!FEATURES.coachIA) throw new Error("feature_disabled");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rpc = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as Rpc;
  return { db: supabaseAdmin, rpc };
}

/** Consumes quota (server-enforced, requires consent) and returns remaining units, or throws ai_consent / ai_limit. */
async function consume(rpc: Rpc, uid: string, acao: AiAction) {
  const { data, error } = await rpc("ai_consume", { _uid: uid, _acao: acao });
  if (error) {
    if (/ai_consent/.test(error.message)) throw new Error("ai_consent");
    if (/ai_limit/.test(error.message)) throw new Error("ai_limit");
    throw new Error("ai_failed");
  }
  return Number(data);
}

async function context(rpc: Rpc, uid: string) {
  const { data, error } = await rpc("ai_context", { _uid: uid });
  if (error || !data) throw new Error("ai_failed");
  return data as import("@/lib/coach.server").CoachContext;
}

export const coachChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { message: string }) => z.object({ message: z.string().trim().min(1).max(CHAT_MAX_INPUT) }).parse(d))
  .handler(async ({ data, context: c }) => {
    assertCoachOn();
    const { db, rpc } = await admin();
    const coach = await import("@/lib/coach.server");
    const left = await consume(rpc, c.userId, "chat");
    try {
      const ctx = await context(rpc, c.userId);
      let { data: conv } = await db.from("ai_conversations").select("id").eq("user_id", c.userId).maybeSingle();
      if (!conv) {
        const ins = await db.from("ai_conversations").insert({ user_id: c.userId }).select("id").single();
        conv = ins.data;
      }
      if (!conv) throw new Error("ai_failed");
      const { data: hist } = await db
        .from("ai_messages")
        .select("role, conteudo")
        .eq("user_id", c.userId)
        .order("criado_em", { ascending: false })
        .limit(HISTORY_CONTEXT);
      const history = (hist ?? []).reverse().map((h) => ({ role: h.role as "user" | "assistant", content: h.conteudo }));
      const reply = await coach.coachChat(ctx, history, data.message);
      if (!reply) throw new Error("empty");
      await db.from("ai_messages").insert([
        { conversation_id: conv.id, user_id: c.userId, role: "user", conteudo: data.message },
        { conversation_id: conv.id, user_id: c.userId, role: "assistant", conteudo: reply },
      ]);
      // Keep only the most recent messages stored.
      const { data: old } = await db
        .from("ai_messages")
        .select("id")
        .eq("user_id", c.userId)
        .order("criado_em", { ascending: false })
        .range(HISTORY_CONTEXT, HISTORY_CONTEXT + 200);
      if (old?.length) await db.from("ai_messages").delete().in("id", old.map((o) => o.id));
      return { reply, left };
    } catch (e) {
      await rpc("ai_refund", { _uid: c.userId, _acao: "chat" });
      console.error("coach chat failed", e);
      throw new Error(coach.errorCode(e));
    }
  });

export const coachSuggest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { mode: "goal" | "comeback"; goal?: string }) =>
    z.object({ mode: z.enum(["goal", "comeback"]), goal: z.string().trim().max(300).optional() }).parse(d),
  )
  .handler(async ({ data, context: c }) => {
    assertCoachOn();
    if (data.mode === "goal" && !data.goal) throw new Error("invalid");
    const { rpc } = await admin();
    const coach = await import("@/lib/coach.server");
    const left = await consume(rpc, c.userId, "suggest");
    try {
      const ctx = await context(rpc, c.userId);
      const { data: cats } = await c.supabase.from("categories").select("nome").eq("user_id", c.userId);
      const result = await coach.coachSuggest(ctx, data.mode, data.goal ?? "", (cats ?? []).map((x) => x.nome));
      return { ...result, left };
    } catch (e) {
      await rpc("ai_refund", { _uid: c.userId, _acao: "suggest" });
      console.error("coach suggest failed", e);
      throw new Error(coach.errorCode(e));
    }
  });

/** Last week's review: generated once on first request, then read back. */
export const coachWeeklyReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context: c }) => {
    assertCoachOn();
    const { db, rpc } = await admin();
    const { data: week } = await rpc("lisbon_week", { _offset: 1 });
    const semana = String(week);
    const { data: existing } = await db
      .from("ai_weekly_reviews")
      .select("conteudo, semana_inicio")
      .eq("user_id", c.userId)
      .eq("semana_inicio", semana)
      .maybeSingle();
    if (existing) return { review: existing.conteudo as import("@/lib/coach.server").ReviewResultT, week: semana };
    const coach = await import("@/lib/coach.server");
    await consume(rpc, c.userId, "review");
    try {
      const ctx = await context(rpc, c.userId);
      const review = await coach.coachReview(ctx);
      await db.from("ai_weekly_reviews").upsert(
        { user_id: c.userId, semana_inicio: semana, conteudo: review, idioma: String(ctx.idioma ?? "pt-PT") },
        { onConflict: "user_id,semana_inicio", ignoreDuplicates: true },
      );
      return { review, week: semana };
    } catch (e) {
      await rpc("ai_refund", { _uid: c.userId, _acao: "review" });
      console.error("coach review failed", e);
      throw new Error(coach.errorCode(e));
    }
  });
