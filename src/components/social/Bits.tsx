import { useTranslation } from "react-i18next";
import { titleKey } from "@/lib/game";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { SocialCard } from "@/hooks/use-social";

export function UserAvatar({ avatar, className }: { avatar: string; className?: string }) {
  return (
    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface text-2xl", className)} aria-hidden>
      {avatar}
    </span>
  );
}

export function LevelLine({ card }: { card: SocialCard }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  if (card.privado || card.nivel == null) return <span className="text-xs text-muted-foreground">{t("social.privateProfile")}</span>;
  return (
    <span className="text-xs text-muted-foreground">
      {t("level.short", { level: num(card.nivel) })} · {t(titleKey(card.nivel))}
    </span>
  );
}

/** Day ring: X of Y daily tasks done (no task names). */
export function DayRing({ done, total, size = 96, label }: { done: number; total: number; size?: number; label: string }) {
  const { t } = useTranslation();
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.min(done / total, 1) : 0;
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={8} className="stroke-surface" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={8}
          strokeLinecap="round"
          className="stroke-accent transition-all duration-700"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center font-display text-lg font-semibold leading-tight">
        {total > 0 ? `${done}/${total}` : <span className="text-xs font-semibold text-muted-foreground">{t("social.partner.free")}</span>}
      </span>
    </div>
  );
}
