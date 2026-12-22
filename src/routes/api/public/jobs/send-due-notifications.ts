import { createFileRoute } from "@tanstack/react-router";
import { FEATURES, serverFeatureFlags } from "@/config/features";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { engagementRank } from "@/lib/notify-rules";

export const Route = createFileRoute("/api/public/jobs/send-due-notifications")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { compose, deliver } = await import("@/lib/push-send.server");
        type Due = import("@/lib/push-send.server").Due;
        const call = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as (n: string, a?: object) => Promise<{ data: unknown; error: { message: string } | null }>;
        // Keeps the database switches in step with src/config/features.ts (stops boss rewards and coach use server-side).
        await call("set_feature_flags", { _flags: serverFeatureFlags() });
        // Without the sending keys nothing can be delivered, so nothing is marked as sent.
        const { readVapid } = await import("@/lib/webpush.server");
        if (!readVapid()) return Response.json({ success: true, skipped: "push not configured" });
        const [daily, social] = await Promise.all([call("notifications_due"), call("social_notifications_due")]);
        const error = daily.error ?? social.error;
        if (error) return Response.json({ error: error.message }, { status: 500 });
        const data = [...((daily.data ?? []) as Due[]), ...((social.data ?? []) as Due[])].filter((d) => FEATURES.coachIA || d.tipo !== "revisao");
        const groups = new Map<string, Due[]>();
        for (const d of data) {
          // Task reminders are grouped per window; social items are one notification each.
          const k = d.tipo === "tarefa" ? `${d.user_id}|${d.tipo}` : `${d.user_id}|${d.tipo}|${d.referencia}`;
          groups.set(k, [...(groups.get(k) ?? []), d]);
        }
        let sent = 0;
        // Higher-priority types are claimed first.
        for (const items of [...groups.values()].sort((a, b) => engagementRank(a[0]?.tipo ?? "") - engagementRank(b[0]?.tipo ?? ""))) {
          const claimed: Due[] = [];
          for (const it of items) {
            const { data: ok } = await call("claim_notification", { _uid: it.user_id, _tipo: it.tipo, _ref: it.referencia, _dia: it.dia });
            if (ok) claimed.push(it);
          }
          const first = claimed[0];
          if (!first) continue;
          sent += await deliver(supabaseAdmin, first.user_id, compose(first.idioma, first.tipo, claimed, `${first.user_id}${first.tipo}${first.dia}${first.referencia}`));
        }
        return Response.json({ success: true, groups: groups.size, sent });
      },
    },
  },
});
