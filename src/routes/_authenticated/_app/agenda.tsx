import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePeriodDays } from "@/hooks/use-game";
import { useAgenda } from "@/hooks/use-agenda";
import { useToggleWithFeedback } from "@/hooks/use-toggle-feedback";
import { formatDay } from "@/lib/agenda";
import { addDays, addMonths, localToday, monthEnd, monthStart, weekStart } from "@/lib/game";
import { pageHead } from "@/lib/head";
import { useProfile } from "@/hooks/use-game";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { DayList, EmptyAgenda } from "@/components/agenda/DayList";
import { WeekView } from "@/components/agenda/WeekView";
import { MonthView } from "@/components/agenda/MonthView";

const VIEWS = ["today", "tomorrow", "week", "month"] as const;
type View = (typeof VIEWS)[number];
type Search = { view?: View; d?: string };
const isView = (v: unknown): v is View => typeof v === "string" && (VIEWS as readonly string[]).includes(v);

export const Route = createFileRoute("/_authenticated/_app/agenda")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const view = s["view"];
    const d = s["d"];
    return {
      ...(isView(view) && view !== "today" ? { view } : {}),
      ...(typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? { d } : {}),
    };
  },
  head: () => pageHead("meta.agendaTitle", "meta.agendaDescription"),
  component: AgendaPage,
});

function AgendaPage() {
  const { t, i18n } = useTranslation();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const view: View = search.view ?? "today";
  const { data: profile } = useProfile();
  const today = profile ? localToday(profile.fuso_horario) : undefined;
  // The day new missions get scheduled on, and the one shown under the week and month grids.
  const selected = today ? (view === "today" ? today : view === "tomorrow" ? addDays(today, 1) : (search.d ?? today)) : undefined;
  const from = selected ? (view === "week" ? weekStart(selected) : view === "month" ? monthStart(selected) : selected) : undefined;
  const to = from && selected ? (view === "week" ? addDays(from, 6) : view === "month" ? monthEnd(selected) : selected) : undefined;
  const { tasks, catById, itemsOn } = useAgenda(from, to);
  const { data: stats = [] } = usePeriodDays(view === "month" ? from : undefined, view === "month" ? to : undefined);
  const onToggle = useToggleWithFeedback();
  const { openNew, openEdit } = useTaskDialog();

  if (!today || !selected || !from || !to) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  const go = (v: View, d?: string) => void navigate({ to: ".", search: { ...(v !== "today" ? { view: v } : {}), ...(d ? { d } : {}) } });
  const schedule = () => openNew({ titulo: "", tipo_periodo: "unica", data_agendada: selected, hora_agendada: null });
  const long = (d: string) => formatDay(i18n.language, d, { weekday: "long", day: "numeric", month: "long" });
  const empty = <EmptyAgenda onSchedule={schedule} />;

  const stepper = (label: string, prev: string, next: string, prevLabel: string, nextLabel: string) => (
    <div className="mb-3 flex items-center justify-between gap-2">
      <Button variant="outline" size="icon" aria-label={prevLabel} onClick={() => go(view, prev)}><ChevronLeft /></Button>
      <div className="min-w-0 text-center">
        <p className="truncate font-display font-semibold first-letter:uppercase">{label}</p>
        {!(today >= from && today <= to) && (
          <button type="button" className="text-xs text-accent underline-offset-4 hover:underline" onClick={() => go(view)}>{t("agenda.backToday")}</button>
        )}
      </div>
      <Button variant="outline" size="icon" aria-label={nextLabel} onClick={() => go(view, next)}><ChevronRight /></Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold sm:text-[32px]">{t("agenda.title")}</h1>
        <Button variant="neon" onClick={schedule}><Plus /> {t("agenda.schedule")}</Button>
      </header>

      <Tabs value={view} onValueChange={(v) => { if (isView(v)) go(v); }}>
        <TabsList aria-label={t("agenda.views")} className="grid h-11 w-full grid-cols-4 sm:w-auto">
          {VIEWS.map((v) => <TabsTrigger key={v} value={v} className="h-9">{t(`agenda.tabs.${v}`)}</TabsTrigger>)}
        </TabsList>

        <TabsContent value={view} className="mt-5">
          {(view === "today" || view === "tomorrow") && (
            <section className="space-y-3" aria-labelledby="agenda-day-title">
              <h2 id="agenda-day-title" className="font-display text-lg font-semibold first-letter:uppercase">{long(selected)}</h2>
              <DayList items={itemsOn(selected)} catById={catById} today={today} onToggle={onToggle} onEdit={openEdit} empty={empty} />
            </section>
          )}
          {view === "week" && (
            <>
              {stepper(
                `${formatDay(i18n.language, from, { day: "numeric", month: "short" })} – ${formatDay(i18n.language, to, { day: "numeric", month: "short", year: "numeric" })}`,
                addDays(from, -7), addDays(from, 7), t("agenda.prevWeek"), t("agenda.nextWeek"),
              )}
              <WeekView from={from} today={today} selected={selected} itemsOn={itemsOn} catById={catById}
                onSelect={(d) => go("week", d)} onToggle={onToggle} onEdit={openEdit} onSchedule={schedule} />
            </>
          )}
          {view === "month" && (
            <>
              {stepper(
                formatDay(i18n.language, from, { month: "long", year: "numeric" }),
                addMonths(from, -1), addMonths(from, 1), t("agenda.prevMonth"), t("agenda.nextMonth"),
              )}
              <MonthView month={from} today={today} selected={selected} tasks={tasks} stats={stats} itemsOn={itemsOn} catById={catById}
                onSelect={(d) => go("month", d)} onToggle={onToggle} onEdit={openEdit} onSchedule={schedule} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
