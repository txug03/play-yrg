import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Category, Task, ToggleResult } from "@/hooks/use-game";
import { daysLate, type AgendaItem } from "@/lib/agenda";
import { PostponeMenu } from "@/components/game/PostponeMenu";
import { TaskItem } from "@/components/game/TaskItem";

export type Toggle = (id: string) => Promise<ToggleResult | undefined>;
type RowProps = { item: AgendaItem<Task>; category?: Category | undefined; today: string; onToggle: Toggle; onEdit: (t: Task) => void };

/** One mission in the Agenda or in Today's one-off sections: category, difficulty, XP, state, and Postpone when it applies. */
export function AgendaRow({ item, category, today, onToggle, onEdit }: RowProps) {
  const { t } = useTranslation();
  const { task } = item;
  const late = item.state === "atrasada";
  return (
    <TaskItem
      task={task}
      category={category}
      done={item.done}
      locked={!item.canToggle}
      xp={item.xp}
      warn={late}
      onToggle={() => onToggle(task.id)}
      onEdit={() => onEdit(task)}
      extra={
        <>
          <span>{t(`difficulty.${task.dificuldade}`)}</span>
          {late ? (
            <span className="font-semibold text-flame">
              {t("today.daysLate", { count: daysLate(task.data_agendada ?? today, today) })} · {t("today.halfXp")}
            </span>
          ) : (
            <span className={item.done ? "text-accent" : undefined}>{t(`oneOff.states.${item.state}`)}</span>
          )}
          {item.flexible && <span>{t("agenda.flexible")}</span>}
        </>
      }
      actions={item.kind === "unica" && !item.done && item.canToggle ? <PostponeMenu task={task} today={today} /> : undefined}
    />
  );
}

export function DayList({ items, catById, today, onToggle, onEdit, empty }: {
  items: AgendaItem<Task>[]; catById: Map<string, Category>; today: string; onToggle: Toggle; onEdit: (t: Task) => void; empty?: ReactNode;
}) {
  if (items.length === 0) return <>{empty}</>;
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <AgendaRow key={item.task.id} item={item} category={item.task.category_id ? catById.get(item.task.category_id) : undefined}
          today={today} onToggle={onToggle} onEdit={onEdit} />
      ))}
    </ul>
  );
}

export function EmptyAgenda({ onSchedule }: { onSchedule: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
      <p className="text-4xl" aria-hidden>🗓️</p>
      <p className="mx-auto mt-3 max-w-xs text-muted-foreground">{t("agenda.empty")}</p>
      <Button variant="neon" className="mt-5" onClick={onSchedule}>
        <Plus /> {t("agenda.schedule")}
      </Button>
    </div>
  );
}
