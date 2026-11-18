// Composes localized notification text and delivers to a user's devices, pruning dead subscriptions.
import i18n from "@/i18n";
import { pickVariant } from "@/lib/notify-rules";
import { readVapid, sendWebPush } from "@/lib/webpush.server";

export type Due = { user_id: string; idioma: string; tipo: string; referencia: string; dia: string; payload: Record<string, unknown> };
type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export function compose(lang: string, tipo: string, items: Due[], seed: string) {
  const t = i18n.getFixedT(lang === "en" ? "en" : "pt-PT");
  const v = pickVariant(seed);
  const p = items[0]?.payload ?? {};
  if (tipo === "tarefa") {
    const titles = items.map((x) => String(x.payload["titulo"] ?? ""));
    return items.length === 1
      ? { title: t(`push.task.title${v}`), body: t("push.task.one", { task: titles[0] }), tag: "yrg-task" }
      : { title: t(`push.task.title${v}`), body: t("push.task.many", { count: titles.length, tasks: titles.slice(0, 3).join(", ") }), tag: "yrg-task" };
  }
  if (tipo === "noite") {
    const streak = Number(p["streak"] ?? 0), left = Number(p["faltam"] ?? 1), freezes = Number(p["congelamentos"] ?? 0);
    let body = streak > 0 ? t(`push.evening.risk${v}`, { count: left, streak }) : t(`push.evening.light${v}`, { count: left });
    if (streak > 0 && freezes > 0) body += " " + t("push.evening.freeze", { count: freezes });
    return { title: t("push.evening.title"), body, tag: "yrg-evening", badge: Number(p["badge"] ?? 0) };
  }
  if (tipo === "manha") {
    const main = p["principal"] ? " " + t("push.morning.main", { task: String(p["principal"]) }) : "";
    return { title: t("push.morning.title"), body: t(`push.morning.body${v}`, { count: Number(p["total"] ?? 0) }) + main, tag: "yrg-morning", badge: Number(p["badge"] ?? 0) };
  }
  const from = String(p["from"] ?? "");
  if (tipo === "amizade_pedido") return { title: t("push.social.requestTitle"), body: t(`push.social.request${v}`, { name: from }), tag: "yrg-friends", url: "/friends" };
  if (tipo === "amizade_aceite") return { title: t("push.social.acceptedTitle"), body: t(`push.social.accepted${v}`, { name: from }), tag: "yrg-friends", url: "/friends" };
  if (tipo === "empurrao") return { title: t("push.social.nudgeTitle"), body: t(`push.social.nudge${v}`, { name: from }), tag: "yrg-nudge", url: "/today" };
  if (tipo === "high_five") return { title: t("push.social.highFiveTitle"), body: t(`push.social.highFive${v}`, { name: from }), tag: "yrg-nudge", url: "/friends" };
  if (tipo === "revisao") return { title: t("push.social.reviewTitle"), body: t(`push.social.review${v}`), tag: "yrg-review", url: "/coach" };
  return { title: t("push.test.title"), body: t(`push.test.body`), tag: "yrg-test" };
}

export async function deliver(admin: Admin, userId: string, message: object) {
  const vapid = readVapid();
  if (!vapid) throw new Error("push not configured");
  const { data: subs } = await admin.from("push_subscriptions" as never).select("id, endpoint, p256dh, auth").eq("user_id", userId);
  let ok = 0;
  for (const s of (subs ?? []) as { id: string; endpoint: string; p256dh: string; auth: string }[]) {
    try {
      const status = await sendWebPush(s, { url: "/today", ...message }, vapid);
      if (status === 404 || status === 410) await admin.from("push_subscriptions" as never).delete().eq("id", s.id);
      else if (status >= 200 && status < 300) {
        ok++;
        await admin.from("push_subscriptions" as never).update({ ultimo_sucesso: new Date().toISOString() } as never).eq("id", s.id);
      }
    } catch (e) {
      console.error("push failed", e);
    }
  }
  return ok;
}
