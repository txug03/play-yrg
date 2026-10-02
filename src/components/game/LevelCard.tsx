import { useTranslation } from "react-i18next";
import type { Profile } from "@/hooks/use-game";
import { levelProgress, streakMultiplier, titleKey } from "@/lib/game";
import { useFormat } from "@/hooks/use-format";
import { XpBar } from "./XpBar";

export function LevelCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { level, current, needed } = levelProgress(profile.xp_total);
  const mult = streakMultiplier(profile.streak_atual);

  return (
    <section
      aria-label={t("level.card")}
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 bg-gradient-hero"
    >
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-surface-raised text-4xl shadow-glow animate-glow">
          {profile.avatar}
        </div>
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{profile.nome}</p>
          <p className="text-sm text-accent">{t(titleKey(level))}</p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{t("level.label")}</p>
          <p className="font-display text-4xl font-bold leading-none text-gradient">{num(level)}</p>
        </div>
      </div>

      <div className="mt-5">
        <XpBar current={current} needed={needed} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface p-3">
          <p className="text-xs text-muted-foreground">{t("streak.current")}</p>
          <p className="font-display text-2xl font-bold">
            <span aria-hidden>🔥</span> <span className="text-flame">{num(profile.streak_atual)}</span>
          </p>
          {mult > 1 && (
            <p className="mt-1 text-xs font-semibold text-cyan">{t("streak.multiplier", { mult: num(mult) })}</p>
          )}
        </div>
        <div className="rounded-2xl bg-surface p-3">
          <p className="text-xs text-muted-foreground">{t("streak.record")}</p>
          <p className="font-display text-2xl font-bold">
            <span aria-hidden>🏆</span> {num(profile.streak_recorde)}
          </p>
        </div>
      </div>
    </section>
  );
}
