import { useCallback, useMemo } from "react";
import { useCategories, useCompletionsRange, useOneOffCompletions, useProfile, useTasks } from "@/hooks/use-game";
import { itemsForDay, type AgendaCompletion } from "@/lib/agenda";
import { addDays, localToday, monthEnd, monthStart, weekStart } from "@/lib/game";

/** Tasks and completions needed to show the days between `from` and `to` (weekly/monthly progress included). */
export function useAgenda(from: string | undefined, to: string | undefined) {
  const { data: profile } = useProfile();
  const { data: tasks = [] } = useTasks();
  const { data: categories = [] } = useCategories();
  const tz = profile?.fuso_horario ?? "Europe/Lisbon";
  const today = profile ? localToday(tz) : undefined;
  const lo = from ? [weekStart(from), monthStart(from)].sort()[0] : undefined;
  const hi = to ? [addDays(weekStart(to), 6), monthEnd(to)].sort()[1] : undefined;
  const { data: range = [] } = useCompletionsRange(lo, hi);
  const { data: oneOff = [] } = useOneOffCompletions();

  const completions = useMemo(() => {
    const seen = new Set<string>();
    const out: AgendaCompletion[] = [];
    for (const c of [...range, ...oneOff]) {
      const k = `${c.task_id}:${c.data}`;
      if (!seen.has(k)) { seen.add(k); out.push({ task_id: c.task_id, data: c.data }); }
    }
    return out;
  }, [range, oneOff]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const itemsOn = useCallback((day: string) => (today ? itemsForDay(tasks, completions, day, today) : []), [tasks, completions, today]);

  return { profile, tz, today, tasks, catById, completions, itemsOn };
}
