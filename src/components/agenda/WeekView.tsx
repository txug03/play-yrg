import { useTranslation } from "react-i18next";
import type { Category, Task } from "@/hooks/use-game";
import { formatDay, type AgendaItem } from "@/lib/agenda";
import { addDays } from "@/lib/game";
import { cn } from "@/lib/utils";
import { DayList, EmptyAgenda, type Toggle } from "./DayList";

type Props = {
  from: string; today: string; selected: string; itemsOn: (day: string) => AgendaItem<Task>[]; catById: Map<string, Category>;
  onSelect: (day: string) => void; onToggle: Toggle; onEdit: (t: Task) => void; onSchedule: () => void;
};

/** Monday to Sunday: seven columns on wide screens (pick a day to act on it), a list per day on phones. */
export function WeekView({ from, today, selected, itemsOn, catById, onSelect, onToggle, onEdit, onSchedule }: Props) {
  const { t, i18n } = useTranslation();
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const head = (day: string) => (
    <>
      <span className="text-xs capitalize text-muted-foreground">{formatDay(i18n.language, day, { weekday: "short" })}</span>
      <span className={cn("grid size-8 place-items-center rounded-full text-sm font-semibold tabular-nums", day === today && "bg-primary text-primary-foreground")}>
        {formatDay(i18n.language, day, { day: "numeric" })}
      </span>
    </>
  );
  return (
    <>
      <div className="hidden lg:block">
        <div className="grid grid-cols-7 gap-2">
          {days.map((day) => {
            const items = itemsOn(day);
            return (
              <div key={day} className={cn("min-w-0 rounded-lg border bg-card p-2", day === selected ? "border-accent" : "border-border")}>
                <button type="button" onClick={() => onSelect(day)} aria-pressed={day === selected}
                  aria-label={formatDay(i18n.language, day, { weekday: "long", day: "numeric", month: "long" })}
                  className="flex h-11 w-full items-center justify-between rounded-md px-1">
                  {head(day)}
                </button>
                <ul className="mt-2 space-y-1">
                  {items.map((it) => {
                    const cat = it.task.category_id ? catById.get(it.task.category_id) : undefined;
                    return (
                      <li key={it.task.id} title={it.task.titulo}
                        className={cn("truncate rounded-md border-l-2 bg-surface px-2 py-1 text-xs", it.done && "text-tertiary line-through", it.state === "atrasada" && "text-flame")}
                        style={{ borderLeftColor: cat?.cor ?? "var(--border)" }}>
                        {it.time && <span className="mr-1 tabular-nums text-muted-foreground">{it.time.slice(0, 5)}</span>}
                        {it.task.titulo}
                      </li>
                    );
                  })}
                  {items.length === 0 && <li className="px-1 text-xs text-tertiary">—</li>}
                </ul>
              </div>
            );
          })}
        </div>
        <section className="mt-6 space-y-3" aria-labelledby="week-day-title">
          <h2 id="week-day-title" className="font-display text-lg font-semibold first-letter:uppercase">
            {formatDay(i18n.language, selected, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          <DayList items={itemsOn(selected)} catById={catById} today={today} onToggle={onToggle} onEdit={onEdit}
            empty={<EmptyAgenda onSchedule={onSchedule} />} />
        </section>
      </div>

      <div className="space-y-5 lg:hidden">
        {days.map((day) => (
          <section key={day} className="space-y-1">
            <h2 className="flex items-center gap-2">{head(day)}</h2>
            <DayList items={itemsOn(day)} catById={catById} today={today} onToggle={onToggle} onEdit={onEdit}
              empty={<p className="px-2 text-sm text-tertiary">{t("agenda.emptyShort")}</p>} />
          </section>
        ))}
      </div>
    </>
  );
}
