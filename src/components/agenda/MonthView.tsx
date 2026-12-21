import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import type { Category, DayStat, Task } from "@/hooks/use-game";
import { formatDay, type AgendaItem } from "@/lib/agenda";
import { datesBetween, dayOfMonth, dowOf, monthEnd, monthStart, weekdayNames } from "@/lib/game";
import { cn } from "@/lib/utils";
import { DayList, EmptyAgenda, type Toggle } from "./DayList";

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const DOTS = 3;
const LABELS = 2;
const FLAME = "var(--color-flame)";

type Item = AgendaItem<Task>;
type Props = {
  month: string; today: string; selected: string; stats: DayStat[]; byDay: Map<string, Item[]>;
  catById: Map<string, Category>; onSelect: (day: string) => void; onToggle: Toggle; onEdit: (t: Task) => void; onSchedule: () => void;
};

/** Filled = one-off mission, outline = habit; a tick (and less opacity) = done. Never colour alone. */
function Mark({ solid, done, color }: { solid: boolean; done?: boolean; color?: string | undefined }) {
  const c = color ?? "var(--color-muted-foreground)";
  return (
    <span aria-hidden className={cn("grid size-2 shrink-0 place-items-center rounded-full border-[1.5px]", done && "opacity-60")}
      style={{ borderColor: c, backgroundColor: solid ? c : "transparent", color: solid ? "var(--color-background)" : c }}>
      {done && <Check className="size-1.5" strokeWidth={6} />}
    </span>
  );
}

/** The month: what each day holds, a ring on days already met, and the selected day's list underneath. */
export function MonthView({ month, today, selected, stats, byDay, catById, onSelect, onToggle, onEdit, onSchedule }: Props) {
  const { t, i18n } = useTranslation();
  const names = weekdayNames(i18n.language, "short");
  const first = monthStart(month);
  const days = datesBetween(first, monthEnd(month));
  const blanks = (dowOf(first) + 6) % 7;
  const met = new Set(stats.filter((s) => s.cumprido).map((s) => s.dia));
  const colorOf = (it: Item) => (it.state === "atrasada" ? FLAME : it.task.category_id ? catById.get(it.task.category_id)?.cor : undefined);
  const mark = (it: Item) => <Mark solid={it.kind === "unica"} done={it.done} color={colorOf(it)} />;

  const mine = byDay.get(selected) ?? [];
  const sections = [
    { key: "scheduled", items: mine.filter((i) => i.kind === "unica") },
    { key: "habits", items: mine.filter((i) => i.kind === "recorrente") },
  ].filter((s) => s.items.length > 0);

  return (
    <>
      <div className="rounded-lg border border-border bg-card p-2 sm:p-3">
        <div className="grid grid-cols-7 text-center text-xs capitalize text-muted-foreground" aria-hidden>
          {ORDER.map((d) => <span key={d} className="py-1">{names[d]}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {days.map((day) => {
            const items = byDay.get(day) ?? [];
            const scheduled = items.filter((i) => i.kind === "unica").length;
            const habits = items.length - scheduled;
            const label = [
              formatDay(i18n.language, day, { weekday: "long", day: "numeric", month: "long" }),
              scheduled > 0 ? t("agenda.scheduledCount", { count: scheduled }) : "",
              habits > 0 ? t("agenda.habitCount", { count: habits }) : "",
              items.length === 0 ? t("agenda.emptyShort") : "",
              met.has(day) ? t("agenda.dayMet") : "",
            ].filter(Boolean).join(", ");
            return (
              <button key={day} type="button" onClick={() => onSelect(day)} aria-pressed={day === selected} aria-label={label}
                className={cn("flex min-h-14 min-w-0 flex-col items-center gap-1 rounded-md py-1.5 transition-colors hover:bg-secondary/60 md:min-h-24", day === selected && "bg-secondary")}>
                <span className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full text-sm tabular-nums",
                  met.has(day) && "ring-2 ring-accent",
                  day === today && "bg-primary font-semibold text-primary-foreground",
                )}>
                  {dayOfMonth(day)}
                </span>
                <span className="flex h-3 items-center gap-0.5 text-[10px] leading-none text-muted-foreground md:hidden">
                  {items.slice(0, DOTS).map((it) => <span key={it.task.id} className="contents">{mark(it)}</span>)}
                  {items.length > DOTS && <span>{t("agenda.more", { n: items.length - DOTS })}</span>}
                </span>
                <span className="hidden w-full min-w-0 flex-col gap-0.5 px-1 text-left md:flex">
                  {items.slice(0, LABELS).map((it) => (
                    <span key={it.task.id}
                      className={cn("flex min-w-0 items-center gap-1 rounded-sm bg-surface px-1 py-0.5 text-[11px] leading-tight",
                        it.done && "text-tertiary line-through", it.state === "atrasada" && "text-flame")}>
                      {mark(it)}
                      <span className="truncate">{it.task.titulo}</span>
                    </span>
                  ))}
                  {items.length > LABELS && <span className="px-1 text-[10px] leading-none text-muted-foreground">{t("agenda.more", { n: items.length - LABELS })}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground" aria-label={t("agenda.legend.title")}>
        <li className="flex items-center gap-1.5"><Mark solid /> {t("agenda.legend.scheduled")}</li>
        <li className="flex items-center gap-1.5"><Mark solid={false} /> {t("agenda.legend.habit")}</li>
        <li className="flex items-center gap-1.5"><Mark solid color={FLAME} /> {t("agenda.legend.late")}</li>
        <li className="flex items-center gap-1.5"><Mark solid done /> {t("agenda.legend.done")}</li>
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full ring-2 ring-accent" /> {t("agenda.legend.dayMet")}</li>
      </ul>

      <section className="mt-6 space-y-3" aria-labelledby="month-day-title">
        <h2 id="month-day-title" className="font-display text-lg font-semibold first-letter:uppercase">
          {formatDay(i18n.language, selected, { weekday: "long", day: "numeric", month: "long" })}
        </h2>
        {sections.length === 0 && <EmptyAgenda onSchedule={onSchedule} />}
        {sections.map((s) => (
          <div key={s.key} className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(`agenda.sections.${s.key}`)}</h3>
            <DayList items={s.items} catById={catById} today={today} onToggle={onToggle} onEdit={onEdit} />
          </div>
        ))}
      </section>
    </>
  );
}
