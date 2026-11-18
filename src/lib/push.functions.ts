import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Public key only — safe to expose; the private key never leaves the server.
export const getVapidPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  return { key: process.env["VAPID_PUBLIC_KEY"] ?? null };
});

// Sends only to the caller's own devices.
export const sendTestNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { compose, deliver } = await import("@/lib/push-send.server");
    const { data: p } = await context.supabase.from("profiles").select("idioma").eq("id", context.userId).single();
    const sent = await deliver(supabaseAdmin, context.userId, compose(p?.idioma ?? "pt-PT", "teste", [], "test"));
    return { sent };
  });
