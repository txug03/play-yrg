import { useTranslation } from "react-i18next";
import type { Category, DayStat, Task } from "@/hooks/use-game";
import { formatDay, type AgendaItem } from "@/lib/agenda";
import { datesBetween, dayOfMonth, dowOf, monthEnd, monthStart, weekdayNames } from "@/lib/game";
import { cn } from "@/lib/utils";
import { DayList, EmptyAgenda, type Toggle } from "./DayList";

const ORDER = [1, 2, 3, 4, 5, 6, 0];
type Props = {
  month: string; today: string; selected: string; tasks: Task[]; stats: DayStat[]; itemsOn: (day: string) => AgendaItem<Task>[];
  catById: Map<string, Category>; onSelect: (day: string) => void; onToggle: Toggle; onEdit: (t: Task) => void; onSchedule: () => void;
};

/** Month grid: a dot per one-off mission (category colour, up to 3, then "+N") and a ring on days already met. */
export function MonthView({ month, today, selected, tasks, stats, itemsOn, catById, onSelect, onToggle, onEdit, onSchedule }: Props) {
  const { t, i18n } = useTranslation();
  const names = weekdayNames(i18n.language, "short");
  const first = monthStart(month);
  const days = datesBetween(first, monthEnd(month));
  const blanks = (dowOf(first) + 6) % 7;
  const met = new Set(stats.filter((s) => s.cumprido).map((s) => s.dia));
  const oneOffs = tasks.filter((x) => x.tipo_periodo === "unica" && x.ativa);

  return (
    <>
      <div className="rounded-lg border border-border bg-card p-2 sm:p-3">
        <div className="grid grid-cols-7 text-center text-xs capitalize text-muted-foreground" aria-hidden>
          {ORDER.map((d) => <span key={d} className="py-1">{names[d]}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {days.map((day) => {
            const mine = oneOffs.filter((x) => x.data_agendada === day);
            const label = [
              formatDay(i18n.language, day, { weekday: "long", day: "numeric", month: "long" }),
              mine.length > 0 ? t("agenda.scheduledCount", { count: mine.length }) : "",
              met.has(day) ? t("agenda.dayMet") : "",
            ].filter(Boolean).join(", ");
            return (
              <button key={day} type="button" onClick={() => onSelect(day)} aria-pressed={day === selected} aria-label={label}
                className={cn("flex min-h-14 flex-col items-center gap-1 rounded-md py-1.5 transition-colors hover:bg-secondary/60", day === selected && "bg-secondary")}>
                <span className={cn(
                  "grid size-7 place-items-center rounded-full text-sm tabular-nums",
                  met.has(day) && "ring-2 ring-accent",
                  day === today && "bg-primary font-semibold text-primary-foreground",
                )}>
                  {dayOfMonth(day)}
                </span>
                <span className="flex h-3 items-center gap-0.5 text-[10px] leading-none text-muted-foreground">
                  {mine.slice(0, 3).map((x) => (
                    <span key={x.id} className="size-1.5 rounded-full"
                      style={{ backgroundColor: (x.category_id ? catById.get(x.category_id)?.cor : undefined) ?? "currentColor" }} />
                  ))}
                  {mine.length > 3 && <span>{t("agenda.more", { n: mine.length - 3 })}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <section className="mt-6 space-y-3" aria-labelledby="month-day-title">
        <h2 id="month-day-title" className="font-display text-lg font-semibold first-letter:uppercase">
          {formatDay(i18n.language, selected, { weekday: "long", day: "numeric", month: "long" })}
        </h2>
        <DayList items={itemsOn(selected)} catById={catById} today={today} onToggle={onToggle} onEdit={onEdit}
          empty={<EmptyAgenda onSchedule={onSchedule} />} />
      </section>
    </>
  );
}
