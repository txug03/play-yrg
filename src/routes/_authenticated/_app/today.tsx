import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { Button } from "@/components/ui/button";
import { useCategories, useCompletionsOn, useProfile, useTasks, useToggleTask } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { dowOf, localToday, PERFECT_DAY_BONUS } from "@/lib/game";
import { LevelCard } from "@/components/game/LevelCard";
import { TaskItem } from "@/components/game/TaskItem";
import { ProgressBar } from "@/components/game/XpBar";
import { LevelUpOverlay } from "@/components/game/LevelUpOverlay";
import { useTaskDialog } from "@/components/game/TaskDialog";

export const Route = createFileRoute("/_authenticated/_app/today")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.todayTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.todayTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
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
  const [levelUp, setLevelUp] = useState<number | null>(null);

  const todays = useMemo(() => {
    if (!today) return [];
    const dow = dowOf(today);
    return tasks.filter((x) => x.ativa && x.dias_da_semana.includes(dow));
  }, [tasks, today]);
  const doneIds = new Set(completions.map((c) => c.task_id));
  const doneCount = todays.filter((x) => doneIds.has(x.id)).length;
  const catById = new Map(categories.map((c) => [c.id, c]));

  async function onToggle(id: string) {
    try {
      const res = await toggle.mutateAsync(id);
      if (res.bonus > 0) toast.success(t("today.perfectDay", { xp: PERFECT_DAY_BONUS }));
      if (res.leveled_up) setLevelUp(res.nivel);
      return res;
    } catch {
      toast.error(t("errors.generic"));
      return undefined;
    }
  }

  if (!profile) return <div className="h-64 animate-pulse rounded-3xl bg-card" />;

  return (
    <>
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{longDate(tz)}</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{t("today.title")}</h1>
        </div>
        <Button variant="neon" onClick={openNew} className="hidden md:inline-flex">
          <Plus /> {t("tasks.new")}
        </Button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <aside className="lg:order-2">
          <div className="lg:sticky lg:top-8">
            <LevelCard profile={profile} />
          </div>
        </aside>

        <section className="space-y-4 lg:order-1" aria-labelledby="missions-title">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="missions-title" className="font-display text-lg font-semibold">{t("today.missions")}</h2>
              <span className="font-display font-bold text-accent">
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
            <div className="rounded-3xl border border-dashed border-border bg-surface p-10 text-center">
              <p className="text-5xl" aria-hidden>🗺️</p>
              <h3 className="mt-3 text-xl font-semibold">
                {tasks.length === 0 ? t("today.emptyTitle") : t("today.restTitle")}
              </h3>
              <p className="mt-1 text-muted-foreground">
                {tasks.length === 0 ? t("today.emptyText") : t("today.restText")}
              </p>
              <Button variant="neon" className="mt-5" onClick={openNew}>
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
        </section>
      </div>

      <Button
        variant="neon"
        size="icon"
        onClick={openNew}
        aria-label={t("tasks.new")}
        className="fixed bottom-20 right-5 z-30 h-16 w-16 rounded-full md:hidden"
      >
        <Plus className="!size-7" />
      </Button>

      {levelUp !== null && <LevelUpOverlay level={levelUp} onClose={() => setLevelUp(null)} />}
    </>
  );
}
