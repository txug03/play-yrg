import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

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
        const { data, error } = await call("notifications_due");
        if (error) return Response.json({ error: error.message }, { status: 500 });
        const groups = new Map<string, Due[]>();
        for (const d of (data ?? []) as Due[]) {
          const k = `${d.user_id}|${d.tipo}`;
          groups.set(k, [...(groups.get(k) ?? []), d]);
        }
        let sent = 0;
        for (const items of groups.values()) {
          const claimed: Due[] = [];
          for (const it of items) {
            const { data: ok } = await call("claim_notification", { _uid: it.user_id, _tipo: it.tipo, _ref: it.referencia, _dia: it.dia });
            if (ok) claimed.push(it);
          }
          const first = claimed[0];
          if (!first) continue;
          sent += await deliver(supabaseAdmin, first.user_id, compose(first.idioma, first.tipo, claimed, `${first.user_id}${first.tipo}${first.dia}`));
        }
        return Response.json({ success: true, groups: groups.size, sent });
      },
    },
  },
});
