import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useCategories, useCompletionsOn, useOneOffCompletions, useProfile, useTasks } from "@/hooks/use-game";
import { useToggleWithFeedback } from "@/hooks/use-toggle-feedback";
import { itemsForDay, overdueItems } from "@/lib/agenda";
import { usePeriodTasks } from "@/hooks/use-period-tasks";
import { useIsPhone } from "@/hooks/use-mobile";
import { NewMenu } from "@/components/game/NewMenu";
import { useFormat } from "@/hooks/use-format";
import { dowOf, localToday, PERFECT_DAY_BONUS } from "@/lib/game";
import { LevelCard } from "@/components/game/LevelCard";
import { ComebackCard, DailyChest, FreezeCard } from "@/components/game/Economy";
import { ComebackCoachLink, EmptyMissions, FocusGoal, MissionList, OneOffSections, PeriodSection } from "@/components/game/TodayBits";
import { TodayMobile } from "@/components/game/TodayMobile";
import { ProgressBar } from "@/components/game/XpBar";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { FEATURES } from "@/config/features";
import { BossCard } from "@/components/progression/Boss";
import { TodayInstallInvite } from "@/components/pwa/Install";
import { NotificationsNudge } from "@/components/pwa/Notifications";
import { PreviewSampleTask } from "@/components/cosmetics/PreviewBar";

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
  const { data: oneOffDone = [] } = useOneOffCompletions();
  const onToggle = useToggleWithFeedback();
  const { openNew, openEdit } = useTaskDialog();
  const { weekly, monthly } = usePeriodTasks(today);

  const todays = useMemo(() => {
    if (!today) return [];
    const dow = dowOf(today);
    return tasks.filter((x) => x.ativa && x.tipo_periodo === "diaria" && x.dias_da_semana.includes(dow));
  }, [tasks, today]);
  const doneIds = new Set(completions.map((c) => c.task_id));
  const doneCount = todays.filter((x) => doneIds.has(x.id)).length;
  const catById = new Map(categories.map((c) => [c.id, c]));

  // One-off missions: today's count for the day (like the server does); overdue ones never do.
  const oneOffs = tasks.filter((x) => x.tipo_periodo === "unica");
  const scheduled = today ? itemsForDay(oneOffs, oneOffDone, today, today) : [];
  const overdue = today ? overdueItems(oneOffs, oneOffDone, today) : [];
  const total = todays.length + scheduled.length;
  const doneTotal = doneCount + scheduled.filter((i) => i.done).length;

  const isPhone = useIsPhone();
  if (!profile || !today || isPhone === undefined) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  const weekItems = weekly.filter((x) => !x.status.reached || x.status.doneToday);
  const monthItems = monthly.filter((x) => (x.task.modo_recorrencia === "dia_do_mes" ? x.status.dueNow || x.status.doneToday : !x.status.reached || x.status.doneToday));
  // Sits above the bottom bar (plus the home-indicator area); the spacer keeps the last block clear of it.
  const oneOff = <OneOffSections scheduled={scheduled} overdue={overdue} today={today} catById={catById} onToggle={onToggle} onEdit={openEdit} compact={isPhone} />;
  const fab = (
    <>
      <div aria-hidden className="h-10 md:hidden" />
      <NewMenu fab className="fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] right-5 z-30 h-16 w-16 rounded-full md:hidden" />
    </>
  );

  // Phone only: same data and actions, reorganised layout. Tablet and desktop keep the layout below.
  if (isPhone) {
    return (
      <>
        <TodayMobile
          profile={profile} tz={tz} today={today} hasTasks={tasks.length > 0} todays={todays} doneIds={doneIds} total={total} doneTotal={doneTotal} oneOff={oneOff}
          catById={catById} weekItems={weekItems} weekAll={weekly.length} monthItems={monthItems} monthAll={monthly.length}
          onToggle={onToggle} onEdit={openEdit} onNew={() => openNew()}
        />
        {fab}
      </>
    );
  }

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
            {profile.streak_atual === 0 && profile.streak_recorde > 0 && FEATURES.coachIA && <ComebackCoachLink />}
            <DailyChest profile={profile} due={total} done={doneTotal} />
            <FreezeCard profile={profile} />
            <FocusGoal today={today} />
            {FEATURES.bossSemanal && <BossCard />}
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
                {t("today.progress", { done: num(doneTotal), total: num(total) })}
              </span>
            </div>
            <ProgressBar value={total ? (doneTotal / total) * 100 : 0} label={t("today.progressLabel")} />
            <p className="mt-2 text-xs text-muted-foreground">
              {total > 0 && doneTotal === total
                ? t("today.perfectDone")
                : t("today.perfectHint", { xp: PERFECT_DAY_BONUS, min: profile.minimo_streak })}
            </p>
          </div>

          {todays.length > 0 ? (
            <MissionList items={todays} catById={catById} doneIds={doneIds} onToggle={onToggle} onEdit={openEdit} />
          ) : (
            total === 0 && <EmptyMissions hasTasks={tasks.length > 0} onNew={() => openNew()} />
          )}

          {oneOff}

          <PeriodSection title={t("today.thisWeek")} items={weekItems}
            all={weekly.length} emptyText={t("today.allWeekDone")} catById={catById} onToggle={onToggle} onEdit={openEdit} period="week" />
          <PeriodSection title={t("today.thisMonth")} items={monthItems}
            all={monthly.length} emptyText={t("today.allMonthDone")} catById={catById} onToggle={onToggle} onEdit={openEdit} period="month" />
        </section>
      </div>

      {fab}
    </>
  );
}
