import { useEffect } from "react";
import { useCompletionsOn, useProfile, useTasks } from "@/hooks/use-game";
import { dowOf, localToday } from "@/lib/game";
import { badgeCount } from "@/lib/notify-rules";
import { setBadge } from "@/lib/pwa";

/** Keeps the app-icon badge equal to today's remaining daily missions. */
export function AppBadge() {
  const { data: profile } = useProfile();
  const { data: tasks } = useTasks();
  const today = profile ? localToday(profile.fuso_horario) : undefined;
  const { data: done } = useCompletionsOn(today);
  useEffect(() => {
    if (!today || !tasks || !done) return;
    const dow = dowOf(today);
    const due = tasks.filter((x) => x.ativa && x.tipo_periodo === "diaria" && x.dias_da_semana.includes(dow));
    const ids = new Set(done.map((c) => c.task_id));
    setBadge(badgeCount(due.length, due.filter((x) => ids.has(x.id)).length));
  }, [today, tasks, done]);
  return null;
}
