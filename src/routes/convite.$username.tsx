import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import i18n from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/game/Logo";
import { call, PENDING_INVITE_KEY, type SearchUser } from "@/hooks/use-social";
import { friendErrorKey } from "@/components/social/errors";

export const Route = createFileRoute("/convite/$username")({
  ssr: false,
  head: () => ({
    meta: [
      { title: i18n.t("meta.inviteTitle") },
      { name: "description", content: i18n.t("meta.inviteDescription") },
      { property: "og:title", content: i18n.t("meta.inviteTitle") },
      { property: "og:description", content: i18n.t("meta.inviteDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvitePage,
});

function InvitePage() {
  const { t } = useTranslation();
  const { username } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<"loading" | "guest" | "ready" | "missing">("loading");
  const [user, setUser] = useState<(SearchUser & { me?: boolean }) | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return setState("guest");
      try {
        const u = await call<(SearchUser & { me?: boolean }) | null>("user_by_username", { _u: username });
        setUser(u);
        setState(u ? "ready" : "missing");
      } catch {
        setState("missing");
      }
    })();
  }, [username]);

  function join() {
    localStorage.setItem(PENDING_INVITE_KEY, username);
    navigate({ to: "/auth" });
  }

  async function send() {
    setBusy(true);
    try {
      const r = await call<{ status: string }>("send_friend_request", { _username: username });
      toast.success(t(`social.friends.status.${r.status}`));
      navigate({ to: "/friends" });
    } catch (e) {
      const code = (e as Error).message;
      if (code === "username_required") {
        localStorage.setItem(PENDING_INVITE_KEY, username);
        navigate({ to: "/username" });
      } else toast.error(t(friendErrorKey(code)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
      <Logo />
      <section className="rounded-xl border border-border bg-card p-6 text-center">
        <p className="text-6xl" aria-hidden>{user?.avatar ?? "⚔️"}</p>
        <h1 className="mt-4 font-display text-2xl font-semibold">{t("social.invite.title", { name: username })}</h1>
        <p className="mt-2 text-muted-foreground">{t("social.invite.body")}</p>
        <div className="mt-6">
          {state === "loading" && <div className="mx-auto h-12 w-40 animate-pulse rounded-lg bg-surface" />}
          {state === "guest" && <Button variant="neon" size="lg" className="w-full" onClick={join}>{t("social.invite.join")}</Button>}
          {state === "missing" && <p className="text-sm text-muted-foreground">{t("social.invite.missing")}</p>}
          {state === "ready" && user && (user.me ? (
            <p className="text-sm text-muted-foreground">{t("social.invite.self")}</p>
          ) : user.relation === "friend" ? (
            <p className="text-sm text-accent">{t("social.friends.status.already_friends")}</p>
          ) : (
            <Button variant="neon" size="lg" className="w-full" disabled={busy || user.relation === "outgoing"} onClick={send}>
              {user.relation === "outgoing" ? t("social.friends.status.already_sent") : user.relation === "incoming" ? t("social.friends.accept") : t("social.friends.add")}
            </Button>
          ))}
        </div>
      </section>
      <Link to="/" className="text-center text-sm text-muted-foreground hover:text-foreground">{t("social.invite.learnMore")}</Link>
    </main>
  );
}
