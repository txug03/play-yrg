import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePeriodDays, useProfile } from "@/hooks/use-game";
import { useAgenda } from "@/hooks/use-agenda";
import { useToggleWithFeedback } from "@/hooks/use-toggle-feedback";
import { calendarItems, formatDay } from "@/lib/agenda";
import { addMonths, datesBetween, localToday, monthEnd, monthStart } from "@/lib/game";
import { pageHead } from "@/lib/head";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { MonthView } from "@/components/agenda/MonthView";

type Search = { d?: string };

export const Route = createFileRoute("/_authenticated/_app/agenda")({
  // Only the selected day lives in the URL; anything else (old ?view= links included) is dropped.
  validateSearch: (s: Record<string, unknown>): Search => {
    const d = s["d"];
    return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) ? { d } : {};
  },
  head: () => pageHead("meta.agendaTitle", "meta.agendaDescription"),
  component: AgendaPage,
});

function AgendaPage() {
  const { t, i18n } = useTranslation();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: profile } = useProfile();
  const today = profile ? localToday(profile.fuso_horario) : undefined;
  // The day shown under the grid and the one new missions get scheduled on; the month follows it.
  const selected = today ? (search.d ?? today) : undefined;
  const from = selected ? monthStart(selected) : undefined;
  const to = selected ? monthEnd(selected) : undefined;
  const { catById, itemsOn } = useAgenda(from, to);
  const { data: stats = [] } = usePeriodDays(from, to);
  const onToggle = useToggleWithFeedback();
  const { openNew, openEdit } = useTaskDialog();
  // Every day of the month, worked out once.
  const byDay = useMemo(
    () => new Map(from && to && today ? datesBetween(from, to).map((d) => [d, calendarItems(itemsOn(d), d, today)] as const) : []),
    [from, to, today, itemsOn],
  );

  if (!today || !selected || !from || !to) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  const go = (d?: string) => void navigate({ to: ".", search: d && d !== today ? { d } : {} });
  const schedule = () => openNew({ titulo: "", tipo_periodo: "unica", data_agendada: selected, hora_agendada: null });

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold sm:text-[32px]">{t("agenda.title")}</h1>
        <Button variant="neon" onClick={schedule}><Plus /> {t("agenda.schedule")}</Button>
      </header>

      <div className="mb-3 flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label={t("agenda.prevMonth")} onClick={() => go(addMonths(from, -1))}><ChevronLeft /></Button>
        <div className="min-w-0 text-center">
          <p className="truncate font-display font-semibold first-letter:uppercase" aria-live="polite">
            {formatDay(i18n.language, from, { month: "long", year: "numeric" })}
          </p>
          {!(today >= from && today <= to) && (
            <button type="button" className="text-xs text-accent underline-offset-4 hover:underline" onClick={() => go()}>{t("agenda.backToday")}</button>
          )}
        </div>
        <Button variant="outline" size="icon" aria-label={t("agenda.nextMonth")} onClick={() => go(addMonths(from, 1))}><ChevronRight /></Button>
      </div>

      <MonthView month={from} today={today} selected={selected} stats={stats} byDay={byDay} catById={catById}
        onSelect={go} onToggle={onToggle} onEdit={openEdit} onSchedule={schedule} />
    </div>
  );
}
