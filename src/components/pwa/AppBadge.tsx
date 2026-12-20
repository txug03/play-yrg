import { useEffect } from "react";
import { useCompletionsOn, useOneOffCompletions, useProfile, useTasks } from "@/hooks/use-game";
import { dowOf, localToday } from "@/lib/game";
import { badgeCount } from "@/lib/notify-rules";
import { setBadge } from "@/lib/pwa";

/** Keeps the app-icon badge equal to today's remaining daily and one-off missions. */
export function AppBadge() {
  const { data: profile } = useProfile();
  const { data: tasks } = useTasks();
  const today = profile ? localToday(profile.fuso_horario) : undefined;
  const { data: done } = useCompletionsOn(today);
  const { data: one } = useOneOffCompletions();
  useEffect(() => {
    if (!today || !tasks || !done || !one) return;
    const dow = dowOf(today);
    const due = tasks.filter((x) => x.ativa && x.tipo_periodo === "diaria" && x.dias_da_semana.includes(dow));
    const ids = new Set(done.map((c) => c.task_id));
    const oneIds = new Set(one.map((c) => c.task_id));
    const single = tasks.filter((x) => x.ativa && x.tipo_periodo === "unica" && x.data_agendada === today);
    setBadge(badgeCount(due.length + single.length, due.filter((x) => ids.has(x.id)).length + single.filter((x) => oneIds.has(x.id)).length));
  }, [today, tasks, done, one]);
  return null;
}
