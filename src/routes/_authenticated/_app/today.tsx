import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import i18n from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  useCategories,
  useCompletionsOn,
  useGoals,
  useMilestones,
  useProfile,
  useTasks,
  useToggleTask,
  type Category,
  type Task,
  type ToggleResult,
} from "@/hooks/use-game";
import { usePeriodTasks, type PeriodTaskView } from "@/hooks/use-period-tasks";
import { useCelebrate, usePeriodBonusToast } from "@/components/game/Celebrations";
import { NewMenu } from "@/components/game/NewMenu";
import { useGoalInfo } from "@/components/game/GoalBits";
import { useFormat } from "@/hooks/use-format";
import { dowOf, localToday, MONTH_DAY_MULT, PERFECT_DAY_BONUS } from "@/lib/game";
import { LevelCard } from "@/components/game/LevelCard";
import { ComebackCard, DailyChest, FreezeCard, economyError } from "@/components/game/Economy";
import { TaskItem } from "@/components/game/TaskItem";
import { ProgressBar } from "@/components/game/XpBar";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { BossCard } from "@/components/progression/Boss";
import { TodayInstallInvite } from "@/components/pwa/Install";
import { NotificationsNudge } from "@/components/pwa/Notifications";
import { PreviewSampleTask } from "@/components/cosmetics/PreviewBar";
import { playSound } from "@/lib/sounds";

export const Route = createFileRoute("/_authenticated/_app/today")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.todayTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.todayTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TodayPage,
});

function TodayPage() {
  const { t } = useTranslation();
  const { num, longDate } = useFormat();
  const { data: profile } = useProfile();
  const { data: tasks = [] } = useTasks();
  const { data: categories = [] } = useCategories();
  const tz = profile?.fuso_horario ?? "Europe/Lisbon";
  const today = profile ? localToday(tz) : undefined;
  const { data: completions = [] } = useCompletionsOn(today);
  const toggle = useToggleTask();
  const { openNew, openEdit } = useTaskDialog();
  const celebrate = useCelebrate();
  const periodToast = usePeriodBonusToast();
  const { weekly, monthly } = usePeriodTasks(today);

  const todays = useMemo(() => {
    if (!today) return [];
    const dow = dowOf(today);
    return tasks.filter((x) => x.ativa && x.tipo_periodo === "diaria" && x.dias_da_semana.includes(dow));
  }, [tasks, today]);
  const doneIds = new Set(completions.map((c) => c.task_id));
  const doneCount = todays.filter((x) => doneIds.has(x.id)).length;
  const catById = new Map(categories.map((c) => [c.id, c]));

  async function onToggle(id: string) {
    try {
      const res = await toggle.mutateAsync(id);
      if (res.bonus > 0) {
        toast.success(t("today.perfectDay", { xp: PERFECT_DAY_BONUS }));
        playSound("perfect");
      }
      if (res.period_bonus > 0) periodToast(res.period_bonus);
      celebrate(res);
      return res;
    } catch (e) {
      toast.error(economyError(t, e));
      return undefined;
    }
  }

  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  return (
    <>
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{longDate(tz)}</p>
          <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("today.title")}</h1>
        </div>
        <NewMenu className="hidden md:inline-flex" />
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <aside className="lg:order-2">
          <div className="space-y-4 lg:sticky lg:top-8">
            <LevelCard profile={profile} />
            <ComebackCard profile={profile} />
            {profile.streak_atual === 0 && profile.streak_recorde > 0 && (
              <Link to="/coach" search={{ plan: "comeback" }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-surface-raised">
                <span className="text-2xl" aria-hidden>🧭</span>
                <span className="flex-1">
                  <span className="block font-semibold">{t("coach.todayTitle")}</span>
                  <span className="block text-xs text-muted-foreground">{t("coach.todayHint")}</span>
                </span>
              </Link>
            )}
            <DailyChest profile={profile} due={todays.length} done={doneCount} />
            <FreezeCard profile={profile} />
            <FocusGoal today={today} />
            <BossCard />
          </div>
        </aside>

        <section className="space-y-4 lg:order-1" aria-labelledby="missions-title">
          <PreviewSampleTask />
          <NotificationsNudge />
          <TodayInstallInvite />
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="missions-title" className="font-display text-lg font-semibold">{t("today.missions")}</h2>
              <span className="font-display font-semibold text-accent">
                {t("today.progress", { done: num(doneCount), total: num(todays.length) })}
              </span>
            </div>
            <ProgressBar value={todays.length ? (doneCount / todays.length) * 100 : 0} label={t("today.progressLabel")} />
            <p className="mt-2 text-xs text-muted-foreground">
              {todays.length > 0 && doneCount === todays.length
                ? t("today.perfectDone")
                : t("today.perfectHint", { xp: PERFECT_DAY_BONUS, min: profile.minimo_streak })}
            </p>
          </div>

          {todays.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
              <p className="text-5xl" aria-hidden>🗺️</p>
              <h3 className="mt-3 text-xl font-semibold">
                {tasks.length === 0 ? t("today.emptyTitle") : t("today.restTitle")}
              </h3>
              <p className="mt-1 text-muted-foreground">
                {tasks.length === 0 ? t("today.emptyText") : t("today.restText")}
              </p>
              <Button variant="neon" className="mt-5" onClick={() => openNew()}>
                <Plus /> {t("tasks.new")}
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {todays.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  category={task.category_id ? catById.get(task.category_id) : undefined}
                  done={doneIds.has(task.id)}
                  onToggle={() => onToggle(task.id)}
                  onEdit={() => openEdit(task)}
                />
              ))}
            </ul>
          )}

          <PeriodSection title={t("today.thisWeek")} items={weekly.filter((x) => !x.status.reached || x.status.doneToday)}
            all={weekly.length} emptyText={t("today.allWeekDone")} catById={catById} onToggle={onToggle} onEdit={openEdit} period="week" />
          <PeriodSection title={t("today.thisMonth")} items={monthly.filter((x) => (x.task.modo_recorrencia === "dia_do_mes" ? x.status.dueNow || x.status.doneToday : !x.status.reached || x.status.doneToday))}
            all={monthly.length} emptyText={t("today.allMonthDone")} catById={catById} onToggle={onToggle} onEdit={openEdit} period="month" />
        </section>
      </div>

      <NewMenu fab className="fixed bottom-20 right-5 z-30 h-16 w-16 rounded-full md:hidden" />
    </>
  );
}

function PeriodSection({ title, items, all, emptyText, catById, onToggle, onEdit, period }: {
  title: string; items: PeriodTaskView[]; all: number; emptyText: string; catById: Map<string, Category>;
  onToggle: (id: string) => Promise<ToggleResult | undefined>;
  onEdit: (t: Task) => void; period: "week" | "month";
}) {
  const { t } = useTranslation();
  const { num } = useFormat();
  if (all === 0) return null;
  return (
    <div className="space-y-3 pt-2">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground">{emptyText}</p>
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

function FocusGoal({ today }: { today: string | undefined }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: goals = [] } = useGoals();
  const { data: milestones = [] } = useMilestones();
  const active = goals
    .filter((g) => g.estado === "ativo")
    .sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"))[0];
  if (!active) {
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
