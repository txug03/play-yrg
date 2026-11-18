import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useBonusTotal, useCompletionCount, useGoalsCompletedCount, useProfile } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { levelProgress } from "@/lib/game";
import { AvatarFrame, CoinHistory, useDisplayTitle } from "@/components/game/Economy";
import { XpBar } from "@/components/game/XpBar";
import { Achievements } from "@/components/progression/Achievements";
import { Link } from "@tanstack/react-router";
import { useFriends, usePartner } from "@/hooks/use-social";

export const Route = createFileRoute("/_authenticated/_app/profile")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.profileTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.profileTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: profile } = useProfile();
  const { data: total = 0 } = useCompletionCount();
  const { data: bonus = 0 } = useBonusTotal();
  const goalsDone = useGoalsCompletedCount();
  const { data: friends } = useFriends();
  const { data: partner } = usePartner();
  const level = profile ? levelProgress(profile.xp_total).level : 1;
  const title = useDisplayTitle(profile, level);
  if (!profile) return <div className="h-64 animate-pulse rounded-3xl bg-card" />;
  const { current, needed } = levelProgress(profile.xp_total);

  const stats = [
    { k: "profile.totalXp", v: num(profile.xp_total), icon: "⚡" },
    { k: "profile.coins", v: num(profile.moedas), icon: "🪙" },
    { k: "streak.current", v: num(profile.streak_atual), icon: "🔥" },
    { k: "streak.record", v: num(profile.streak_recorde), icon: "🏆" },
    { k: "profile.completed", v: num(total), icon: "✅" },
    { k: "profile.goalsDone", v: num(goalsDone), icon: "🎯" },
    { k: "profile.periodBonus", v: `${num(bonus)} XP`, icon: "🎁" },
    { k: "social.profile.friends", v: num(friends?.friends.length ?? 0), icon: "🛡️" },
    { k: "social.profile.partner", v: partner?.partner ? `@${partner.partner.username}` : t("social.profile.noPartner"), icon: "🤝" },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold sm:text-4xl">{t("nav.profile")}</h1>
      <section className="rounded-3xl border border-border bg-card p-6 text-center bg-gradient-hero">
        <AvatarFrame profile={profile} className="mx-auto h-24 w-24 rounded-3xl text-6xl animate-glow" />
        <h2 className="mt-4 text-2xl font-bold">{profile.nome}</h2>
        {profile.username && <p className="text-sm text-muted-foreground">@{profile.username}</p>}
        <p className="text-accent">{title}</p>
        <p className="mt-4 font-display text-6xl font-bold text-gradient">
          {t("level.short", { level: num(level) })}
        </p>
        <div className="mx-auto mt-4 max-w-sm text-left">
          <XpBar current={current} needed={needed} />
        </div>
      </section>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.k} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-2xl" aria-hidden>{s.icon}</p>
            <p className="mt-1 truncate font-display text-2xl font-bold">{s.v}</p>
            <p className="text-xs text-muted-foreground">{t(s.k)}</p>
          </div>
        ))}
      </section>
      <Link to="/friends" className="block rounded-2xl border border-border bg-card p-4 text-center text-sm font-semibold hover:bg-surface-raised">
        {t("social.profile.openFriends")}
      </Link>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">{t("coins.history")}</h2>
        <CoinHistory />
      </section>
      <Achievements />
    </div>
  );
}
