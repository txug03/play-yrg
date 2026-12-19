import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/hooks/use-game";
import { suggestUsername } from "@/hooks/use-social";
import { pageHead } from "@/lib/head";
import { Logo } from "@/components/game/Logo";
import { UsernameForm } from "@/components/social/UsernameForm";

export const Route = createFileRoute("/_authenticated/username")({
  head: () => pageHead("meta.usernameTitle", "meta.usernameDescription"),
  component: UsernamePage,
});

function UsernamePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  if (!profile) return <div className="min-h-dvh" />;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
      <Logo />
      <div className="rounded-xl border border-border bg-card p-6">
        <p className="text-5xl" aria-hidden>{profile.avatar}</p>
        <h1 className="mt-3 font-display text-[22px] sm:text-[32px] font-semibold">{t("social.username.title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("social.username.hint")}</p>
        <div className="mt-6">
          <UsernameForm
            initial={profile.username ?? suggestUsername(profile.nome || "player")}
            submitLabel={t("common.continue")}
            onSaved={() => navigate({ to: "/today", replace: true })}
          />
        </div>
      </div>
    </main>
  );
}
