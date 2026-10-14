import { useMemo } from "react";
import { addDays, monthStart, periodStatus, weekStart, type PeriodStatus } from "@/lib/game";
import { useCompletionsRange, useTasks, type Task } from "@/hooks/use-game";

export type PeriodTaskView = { task: Task; status: PeriodStatus };

/** Weekly and monthly tasks with their progress in the period containing `ref`. */
export function usePeriodTasks(today: string | undefined, ref: string | undefined = today) {
  const { data: tasks = [] } = useTasks();
  const from = ref ? addDays([weekStart(ref), monthStart(ref)].sort()[0]!, -1) : undefined;
  const to = ref ? addDays(ref, 40) : undefined;
  const { data: completions = [] } = useCompletionsRange(from, to);
  return useMemo(() => {
    if (!today || !ref) return { weekly: [] as PeriodTaskView[], monthly: [] as PeriodTaskView[], completions };
    const view = (tp: "semanal" | "mensal") =>
      tasks
        .filter((x) => x.ativa && x.tipo_periodo === tp)
        .map((task) => ({ task, status: periodStatus(task, completions, ref, today) }));
    return { weekly: view("semanal"), monthly: view("mensal"), completions };
  }, [tasks, completions, today, ref]);
}
