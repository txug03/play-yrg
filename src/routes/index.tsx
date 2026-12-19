import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/game/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.homeTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.homeTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { t } = useTranslation();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <main className="relative flex min-h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-5">
        <Logo />
        <Button asChild variant="ghost">
          <Link to={signedIn ? "/today" : "/auth"}>{signedIn ? t("landing.continue") : t("auth.signIn")}</Link>
        </Button>
      </header>
      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <p className="mb-4 rounded-full border border-border bg-surface px-4 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
          {t("app.vs")}
        </p>
        <h1 className="font-display text-5xl font-semibold leading-[1.05] sm:text-7xl">
          <span className="text-foreground">{t("app.slogan")}</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t("landing.subtitle")}</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Button asChild variant="neon" size="lg">
            <Link to={signedIn ? "/today" : "/auth"}>{signedIn ? t("landing.continue") : t("landing.start")}</Link>
          </Button>
        </div>
        <ul className="mt-14 grid w-full gap-3 sm:grid-cols-3">
          {(["xp", "level", "streak"] as const).map((k) => (
            <li key={k} className="rounded-lg border border-border bg-card/70 p-5 text-left">
              <p className="text-2xl" aria-hidden>
                {k === "xp" ? "⚡" : k === "level" ? "🛡️" : "🔥"}
              </p>
              <p className="mt-2 font-display font-semibold">{t(`landing.features.${k}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(`landing.features.${k}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
