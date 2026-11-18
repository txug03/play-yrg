import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { titleKey } from "@/lib/game";
import { useFormat } from "@/hooks/use-format";
import { playEffect } from "@/lib/effects";
import { playSound } from "@/lib/sounds";

export function LevelUpOverlay({ level, onClose }: { level: number; onClose: () => void }) {
  const { t } = useTranslation();
  const { num } = useFormat();

  useEffect(() => {
    playEffect("big");
    playSound("levelUp");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="levelup-title"
      className="fixed inset-0 z-50 grid place-items-center bg-background/85 p-6 animate-in fade-in"
    >
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center animate-in zoom-in-90">
        <p className="text-sm uppercase tracking-[0.3em] text-accent">{t("levelUp.kicker")}</p>
        <h2 id="levelup-title" className="mt-2 font-display text-3xl font-semibold">
          {t("levelUp.title")}
        </h2>
        <p className="my-6 font-display text-8xl font-semibold leading-none text-foreground">{num(level)}</p>
        <p className="text-lg font-semibold">{t(titleKey(level))}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t("levelUp.text")}</p>
        <Button autoFocus variant="neon" size="lg" className="mt-6 w-full" onClick={onClose}>
          {t("levelUp.cta")}
        </Button>
      </div>
    </div>
  );
}
