import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import type { Category, Goal, Milestone } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { daysUntil, goalProgress } from "@/lib/game";
import { ProgressBar } from "./XpBar";
import { cn } from "@/lib/utils";

export function ProgressRing({ value, size = 120, label, children }: { value: number; size?: number; label: string; children?: React.ReactNode }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={10} className="fill-none stroke-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={10} strokeLinecap="round"
          className="fill-none stroke-accent transition-[stroke-dashoffset] duration-700 ease-out drop-shadow-[0_0_6px_var(--color-accent)]"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function useGoalInfo(goal: Goal, milestones: Milestone[], today: string | undefined) {
  const mine = milestones.filter((m) => m.goal_id === goal.id);
  const progress = goalProgress({ ...goal, valor_atual: Number(goal.valor_atual), valor_alvo: goal.valor_alvo === null ? null : Number(goal.valor_alvo) }, mine);
  const left = goal.prazo && today ? daysUntil(today, goal.prazo) : null;
  const warn = goal.estado === "ativo" && left !== null && left < 7 && progress < 70;
  return { mine, progress, left, warn, done: mine.filter((m) => m.concluido).length };
}

export function GoalCard({ goal, milestones, category, today, active, onClick }: {
  goal: Goal; milestones: Milestone[]; category?: Category | undefined; today: string | undefined; active?: boolean; onClick: () => void;
}) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { mine, progress, left, warn, done } = useGoalInfo(goal, milestones, today);
  return (
    <button type="button" onClick={onClick}
      className={cn("w-full rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-accent/60",
        active && "border-accent shadow-glow-cyan", warn && "border-destructive/60")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{goal.titulo}</p>
          {category && <p className="text-xs text-muted-foreground">{category.emoji} {category.nome}</p>}
        </div>
        <span className="font-display font-bold text-accent">{num(Math.round(progress))}%</span>
      </div>
      <ProgressBar value={progress} label={t("goals.progress")} className="mt-3 h-2" />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {mine.length > 0 && <span>🏁 {t("goals.milestonesCount", { done: num(done), total: num(mine.length) })}</span>}
        {goal.modo_progresso === "numerico" && (
          <span>{num(Number(goal.valor_atual))} / {num(Number(goal.valor_alvo ?? 0))} {goal.unidade}</span>
        )}
        {goal.prazo && left !== null && goal.estado === "ativo" && (
          <span>⏳ {left < 0 ? t("goals.overdue") : t("goals.daysLeft", { count: left })}</span>
        )}
        <span className="font-display text-accent">{num(goal.xp_total)} XP</span>
      </div>
      {warn && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-destructive">
          <AlertTriangle className="size-3.5" /> {t("goals.warning")}
        </p>
      )}
    </button>
  );
}
