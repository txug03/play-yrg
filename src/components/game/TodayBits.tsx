import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGoals, useMilestones, type Category, type Task, type ToggleResult } from "@/hooks/use-game";
import type { PeriodTaskView } from "@/hooks/use-period-tasks";
import { useFormat } from "@/hooks/use-format";
import { MONTH_DAY_MULT } from "@/lib/game";
import type { AgendaItem } from "@/lib/agenda";
import { AgendaRow } from "@/components/agenda/DayList";
import { useGoalInfo } from "./GoalBits";
import { useTaskDialog } from "./TaskDialog";
import { TaskItem } from "./TaskItem";
import { ProgressBar } from "./XpBar";

type Toggle = (id: string) => Promise<ToggleResult | undefined>;

/** Today's daily missions, shared by the phone and the tablet/desktop layouts. */
export function MissionList({ items, catById, doneIds, onToggle, onEdit }: {
  items: Task[]; catById: Map<string, Category>; doneIds: Set<string>; onToggle: Toggle; onEdit: (t: Task) => void;
}) {
  return (
    <ul className="space-y-3">
      {items.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          category={task.category_id ? catById.get(task.category_id) : undefined}
          done={doneIds.has(task.id)}
          onToggle={() => onToggle(task.id)}
          onEdit={() => onEdit(task)}
        />
      ))}
    </ul>
  );
}

/** One-off missions on Today: "Scheduled for today" (timed first) and, only when there are any, "Overdue". */
export function OneOffSections({ scheduled, overdue, today, catById, onToggle, onEdit, compact = false }: {
  scheduled: AgendaItem<Task>[]; overdue: AgendaItem<Task>[]; today: string; catById: Map<string, Category>;
  onToggle: Toggle; onEdit: (t: Task) => void; compact?: boolean;
}) {
  const { t } = useTranslation();
  const h = "font-display font-semibold " + (compact ? "text-base" : "text-lg");
  const rows = (items: AgendaItem<Task>[]) => (
    <ul className="space-y-1">
      {items.map((item) => (
        <AgendaRow key={item.task.id} item={item} category={item.task.category_id ? catById.get(item.task.category_id) : undefined}
          today={today} onToggle={onToggle} onEdit={onEdit} />
      ))}
    </ul>
  );
  return (
    <>
      <section className={compact ? "space-y-2" : "space-y-3 pt-2"} aria-labelledby="scheduled-title">
        <h2 id="scheduled-title" className={h}>{t("today.scheduled")}</h2>
        {scheduled.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("today.nothingScheduled")}{" "}
            <Link to="/agenda" className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">{t("today.openAgenda")}</Link>
          </p>
        ) : rows(scheduled)}
      </section>
      {overdue.length > 0 && (
        <section className={compact ? "space-y-2" : "space-y-3 pt-2"} aria-labelledby="overdue-title">
          <div>
            <h2 id="overdue-title" className={h + " text-flame"}>{t("today.overdue")} ({overdue.length})</h2>
            <p className="text-xs text-muted-foreground">{t("today.overdueHint")}</p>
          </div>
          {rows(overdue)}
        </section>
      )}
    </>
  );
}

export function EmptyMissions({ hasTasks, onNew, compact = false }: { hasTasks: boolean; onNew: () => void; compact?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={"rounded-xl border border-dashed border-border bg-surface text-center " + (compact ? "p-6" : "p-10")}>
      <p className={compact ? "text-4xl" : "text-5xl"} aria-hidden>🗺️</p>
      <h3 className={"mt-3 font-semibold " + (compact ? "text-lg" : "text-xl")}>
        {hasTasks ? t("today.restTitle") : t("today.emptyTitle")}
      </h3>
      <p className={"mt-1 text-muted-foreground" + (compact ? " text-sm" : "")}>
        {hasTasks ? t("today.restText") : t("today.emptyText")}
      </p>
      <Button variant="neon" className="mt-5" onClick={onNew}>
        <Plus /> {t("tasks.new")}
      </Button>
    </div>
  );
}

export function ComebackCoachLink() {
  const { t } = useTranslation();
  return (
    <Link to="/coach" search={{ plan: "comeback" }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-surface-raised">
      <span className="text-2xl" aria-hidden>🧭</span>
      <span className="flex-1">
        <span className="block font-semibold">{t("coach.todayTitle")}</span>
        <span className="block text-xs text-muted-foreground">{t("coach.todayHint")}</span>
      </span>
    </Link>
  );
}

/** `compact` (phone) always shows the section and replaces the dashed card with one line of text. */
export function PeriodSection({ title, items, all, emptyText, noneText, compact = false, catById, onToggle, onEdit, period }: {
  title: string; items: PeriodTaskView[]; all: number; emptyText: string; noneText?: string; compact?: boolean; catById: Map<string, Category>;
  onToggle: Toggle;
  onEdit: (t: Task) => void; period: "week" | "month";
}) {
  const { t } = useTranslation();
  const { num } = useFormat();
  if (all === 0 && !compact) return null;
  return (
    <div className={compact ? "space-y-2" : "space-y-3 pt-2"}>
      <h2 className={"font-display font-semibold " + (compact ? "text-base" : "text-lg")}>{title}</h2>
      {items.length === 0 ? (
        compact ? (
          <p className="text-sm text-muted-foreground">{all === 0 ? (noneText ?? emptyText) : emptyText}</p>
        ) : (
          <p className="rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground">{emptyText}</p>
        )
      ) : (
        <ul className="space-y-3">
          {items.map(({ task, status }) => (
            <TaskItem
              key={task.id}
              task={task}
              category={task.category_id ? catById.get(task.category_id) : undefined}
              done={status.doneToday}
              locked={!status.canCheck}
              xp={task.modo_recorrencia === "dia_do_mes" ? task.xp * MONTH_DAY_MULT : task.xp}
              onToggle={() => onToggle(task.id)}
              onEdit={() => onEdit(task)}
              extra={
                <span className="font-semibold text-foreground">
                  {t(period === "week" ? "today.weekProgress" : "today.monthProgress", { done: num(status.done), total: num(status.total) })}
                </span>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/** `compact` (phone): without an active goal, one line with a "Create goal" button instead of the dashed card. */
export function FocusGoal({ today, compact = false }: { today: string | undefined; compact?: boolean }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { openNewGoal } = useTaskDialog();
  const { data: goals = [] } = useGoals();
  const { data: milestones = [] } = useMilestones();
  const active = goals
    .filter((g) => g.estado === "ativo")
    .sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"))[0];
  if (!active) {
    if (compact) {
      return (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="min-w-0 text-sm text-muted-foreground">🎯 {t("today.noFocus")}</p>
          <Button size="sm" variant="outline" className="h-11 shrink-0" onClick={openNewGoal}>{t("today.createGoal")}</Button>
        </div>
      );
    }
    return (
      <Link to="/goals" className="block rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground hover:border-accent">
        🎯 {t("today.noFocus")}
      </Link>
    );
  }
  return <FocusGoalCard goal={active} milestones={milestones} today={today} num={num} />;
}

function FocusGoalCard({ goal, milestones, today, num }: { goal: NonNullable<ReturnType<typeof useGoals>["data"]>[number]; milestones: NonNullable<ReturnType<typeof useMilestones>["data"]>; today: string | undefined; num: (n: number) => string }) {
  const { t } = useTranslation();
  const { progress, left, warn } = useGoalInfo(goal, milestones, today);
  return (
    <Link to="/goals" search={{ tab: "goals", goal: goal.id }} className={"block rounded-lg border bg-card p-4 transition-colors hover:border-accent " + (warn ? "border-destructive/60" : "border-border")}>
      <p className="text-xs uppercase tracking-normal text-accent">🎯 {t("today.focusGoal")}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="truncate font-semibold">{goal.titulo}</p>
        <span className="font-display font-semibold text-accent">{num(Math.round(progress))}%</span>
      </div>
      <ProgressBar value={progress} label={t("goals.progress")} className="mt-2 h-2" />
      {left !== null && (
        <p className={"mt-2 text-xs " + (warn ? "font-semibold text-destructive" : "text-muted-foreground")}>
          ⏳ {left < 0 ? t("goals.overdue") : t("goals.daysLeft", { count: left })}
        </p>
      )}
    </Link>
  );
}
