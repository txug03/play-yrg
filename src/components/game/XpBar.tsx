import { useTranslation } from "react-i18next";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

export function ProgressBar({ value, className, label }: { value: number; className?: string; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-3 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className="h-full rounded-full bg-gradient-xp shadow-glow transition-[width] duration-700 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function XpBar({ current, needed }: { current: number; needed: number }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  return (
    <div className="space-y-1.5">
      <ProgressBar value={(current / needed) * 100} label={t("level.xpBar")} />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span className="font-display font-semibold text-foreground">
          {num(current)} / {num(needed)} XP
        </span>
        <span>{t("level.toNext", { xp: num(needed - current) })}</span>
      </div>
    </div>
  );
}
