import { useTranslation } from "react-i18next";
import type { Profile } from "@/hooks/use-game";
import { levelProgress, streakMultiplier } from "@/lib/game";
import { AvatarFrame, CoinBadge, useDisplayTitle } from "./Economy";
import { useFormat } from "@/hooks/use-format";
import { XpBar } from "./XpBar";

export function LevelCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { level, current, needed } = levelProgress(profile.xp_total);
  const mult = streakMultiplier(profile.streak_atual);
  const title = useDisplayTitle(profile, level);

  return (
    <section
      aria-label={t("level.card")}
      className="relative overflow-hidden rounded-xl border border-border bg-card p-5"
    >
      <div className="flex items-center gap-4">
        <AvatarFrame profile={profile} className="h-16 w-16 rounded-lg text-4xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{profile.nome}</p>
          <p className="text-sm text-accent">{title}</p>
          <CoinBadge amount={profile.moedas} className="mt-1 px-2 py-0.5 text-sm" />
        </div>
        <div className="ml-auto text-right">
          <p className="text-xs uppercase tracking-normal text-muted-foreground">{t("level.label")}</p>
          <p className="font-display text-4xl font-semibold leading-none text-foreground">{num(level)}</p>
        </div>
      </div>

      <div className="mt-5">
        <XpBar current={current} needed={needed} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-surface p-3">
          <p className="text-xs text-muted-foreground">{t("streak.current")}</p>
          <p className="font-display text-2xl font-semibold">
            <span aria-hidden>🔥</span> <span className="text-accent">{num(profile.streak_atual)}</span>
          </p>
          {mult > 1 && (
            <p className="mt-1 text-xs font-semibold text-accent">{t("streak.multiplier", { mult: num(mult) })}</p>
          )}
        </div>
        <div className="rounded-lg bg-surface p-3">
          <p className="text-xs text-muted-foreground">{t("streak.record")}</p>
          <p className="font-display text-2xl font-semibold">
            <span aria-hidden>🏆</span> {num(profile.streak_recorde)}
          </p>
        </div>
      </div>
    </section>
  );
}
