import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LevelUpOverlay } from "./LevelUpOverlay";
import { useFormat } from "@/hooks/use-format";

type Result = { leveled_up?: boolean; nivel?: number; goal_completed?: boolean; goal_xp?: number };
type Ctx = { celebrate: (r: Result, goalTitle?: string) => void };
const CelebrationContext = createContext<Ctx | null>(null);

export function useCelebrate() {
  const ctx = useContext(CelebrationContext);
  if (!ctx) throw new Error("useCelebrate must be used inside CelebrationProvider");
  return ctx.celebrate;
}

export function fireConfetti(big = false) {
  void import("canvas-confetti").then(({ default: confetti }) => {
    const colors = ["#b16cff", "#4fe3ff", "#ffffff"];
    confetti({ particleCount: big ? 180 : 70, spread: big ? 110 : 70, origin: { y: 0.6 }, colors });
    if (big) {
      setTimeout(() => confetti({ particleCount: 100, angle: 60, spread: 80, origin: { x: 0 }, colors }), 250);
      setTimeout(() => confetti({ particleCount: 100, angle: 120, spread: 80, origin: { x: 1 }, colors }), 450);
    }
  });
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
    <CelebrationContext.Provider value={{ celebrate }}>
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-done-title"
      className="fixed inset-0 z-50 grid place-items-center bg-background/85 p-6 backdrop-blur-md animate-in fade-in"
    >
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-8 text-center bg-gradient-hero shadow-glow animate-in zoom-in-90">
        <p className="text-6xl" aria-hidden>🏆</p>
        <p className="mt-3 text-sm uppercase tracking-[0.3em] text-accent">{t("goals.celebrate.kicker")}</p>
        <h2 id="goal-done-title" className="mt-2 font-display text-3xl font-bold">{title}</h2>
        <p className="my-5 font-display text-6xl font-bold leading-none text-gradient">+{num(xp)} XP</p>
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
