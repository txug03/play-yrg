import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex items-center gap-2 font-display font-bold tracking-tight", className)}>
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-xp text-lg text-primary-foreground shadow-glow"
      >
        ⚔
      </span>
      {!compact && <span className="text-lg">{t("app.name")}</span>}
    </div>
  );
}
