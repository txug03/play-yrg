import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={cn("flex items-center gap-2 font-display font-semibold tracking-tight", className)}>
      <img src="/favicon.svg?v=2" alt="" aria-hidden width={36} height={36} className="h-9 w-9 rounded-md" />
      {!compact && <span className="text-lg">{t("app.name")}</span>}
    </div>
  );
}
