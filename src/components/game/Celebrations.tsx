import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LevelUpOverlay } from "./LevelUpOverlay";
import { useFormat } from "@/hooks/use-format";
import { playEffect } from "@/lib/effects";
import { playSound } from "@/lib/sounds";

type Result = { leveled_up?: boolean; nivel?: number; goal_completed?: boolean; goal_xp?: number };
type Ctx = { celebrate: (r: Result, goalTitle?: string) => void; busy: boolean };
const CelebrationContext = createContext<Ctx | null>(null);

export function useCelebrate() {
  const ctx = useContext(CelebrationContext);
  if (!ctx) throw new Error("useCelebrate must be used inside CelebrationProvider");
  return ctx.celebrate;
}

/** True while a level-up or goal celebration is on screen (other pop-ups wait their turn). */
export function useCelebrationBusy() {
  return useContext(CelebrationContext)?.busy ?? false;
}

/** Plays the equipped (or previewed) celebration effect; classic confetti by default. */
export function fireConfetti(big = false) {
  playEffect(big ? "big" : "small");
}

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [goal, setGoal] = useState<{ title: string; xp: number } | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [pendingLevel, setPendingLevel] = useState<number | null>(null);

  const celebrate = useCallback((r: Result, goalTitle?: string) => {
    if (r.goal_completed) {
      setGoal({ title: goalTitle ?? "", xp: r.goal_xp ?? 0 });
      if (r.leveled_up && r.nivel) setPendingLevel(r.nivel);
    } else if (r.leveled_up && r.nivel) {
      setLevel(r.nivel);
    }
  }, []);

  const closeGoal = useCallback(() => {
    setGoal(null);
    if (pendingLevel) {
      setLevel(pendingLevel);
      setPendingLevel(null);
    }
  }, [pendingLevel]);

  return (
    <CelebrationContext.Provider value={{ celebrate, busy: goal !== null || level !== null || pendingLevel !== null }}>
      {children}
      {goal && <GoalCompleteOverlay title={goal.title} xp={goal.xp} onClose={closeGoal} />}
      {level !== null && <LevelUpOverlay level={level} onClose={() => setLevel(null)} />}
    </CelebrationContext.Provider>
  );
}

function GoalCompleteOverlay({ title, xp, onClose }: { title: string; xp: number; onClose: () => void }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  useEffect(() => {
    fireConfetti(true);
    playSound("achievement");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-done-title"
      className="fixed inset-0 z-50 grid place-items-center bg-background/85 p-6 animate-in fade-in"
    >
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center animate-in zoom-in-90">
        <p className="text-6xl" aria-hidden>🏆</p>
        <p className="mt-3 text-sm uppercase tracking-[0.3em] text-accent">{t("goals.celebrate.kicker")}</p>
        <h2 id="goal-done-title" className="mt-2 font-display text-3xl font-semibold">{title}</h2>
        <p className="my-5 font-display text-6xl font-semibold leading-none text-foreground">+{num(xp)} XP</p>
        <p className="text-sm text-muted-foreground">{t("goals.celebrate.text")}</p>
        <Button autoFocus variant="neon" size="lg" className="mt-6 w-full" onClick={onClose}>
          {t("goals.celebrate.cta")}
        </Button>
      </div>
    </div>
  );
}

/** Toast + confetti when a weekly/monthly target is hit. */
export function usePeriodBonusToast() {
  const { t } = useTranslation();
  return (xp: number) => {
    fireConfetti(false);
    toast.success(t("tasks.periodReached", { xp }));
  };
}
