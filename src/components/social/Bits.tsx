import { useTranslation } from "react-i18next";
import { titleKey } from "@/lib/game";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { AvatarFrame } from "@/components/cosmetics/AvatarFrame";
import type { SocialCard } from "@/hooks/use-social";

export function UserAvatar({ avatar, frame, className }: { avatar: string; frame?: string | null | undefined; className?: string }) {
  return <AvatarFrame avatar={avatar} frame={frame} className={className} />;
}

/** Equipped special title (shop) replaces the automatic level title. */
export function useTitleFor() {
  const { t } = useTranslation();
  return (nivel: number, titulo?: string | null) => (titulo ? t(`shop.items.${titulo}.name`) : t(titleKey(nivel)));
}

export function LevelLine({ card }: { card: SocialCard }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const titleFor = useTitleFor();
  if (card.privado || card.nivel == null) return <span className="text-xs text-muted-foreground">{t("social.privateProfile")}</span>;
  return (
    <span className="text-xs text-muted-foreground">
      {t("level.short", { level: num(card.nivel) })} · {titleFor(card.nivel, card.titulo)}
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
