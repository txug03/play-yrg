// One-off missions and the Agenda: display mirrors of the server rules
// (toggle_task / tasks_due_count / tasks_done_count). The database stays authoritative.
import { addDays, daysUntil, dowOf, isMonthDay, MONTH_DAY_MULT, periodStatus, type PeriodType, type RecurrenceMode } from "./game";

/** A one-off mission completed after its date is worth half the XP and half the coins. */
export const LATE_MULT = 0.5;

export type OneOffState = "agendada" | "hoje" | "atrasada" | "concluida";

export type AgendaTask = {
  id: string;
  tipo_periodo: PeriodType;
  modo_recorrencia: RecurrenceMode;
  meta_vezes: number;
  dias_do_mes: number[];
  dias_da_semana: number[];
  ativa: boolean;
  xp: number;
  data_agendada: string | null;
  hora_agendada: string | null;
  hora_lembrete: string | null;
};
export type AgendaCompletion = { task_id: string; data: string };

/** Computed, never stored. */
export function oneOffState(scheduled: string, done: boolean, today: string): OneOffState {
  if (done) return "concluida";
  if (scheduled < today) return "atrasada";
  return scheduled === today ? "hoje" : "agendada";
}

export const daysLate = (scheduled: string, today: string) => Math.max(0, daysUntil(scheduled, today));

/** XP of a one-off mission completed on `doneOn`: full on or before its date, half after. */
export const oneOffXp = (baseXp: number, scheduled: string, doneOn: string, mult = 1) =>
  Math.round(baseXp * mult * (doneOn > scheduled ? LATE_MULT : 1));
export const oneOffCoins = (baseCoins: number, scheduled: string, doneOn: string) =>
  doneOn > scheduled ? Math.round(baseCoins * LATE_MULT) : baseCoins;

/** Missions that count for the streak minimum on `day`: daily tasks of that weekday plus one-offs scheduled for it. */
export function dueCountOn(tasks: AgendaTask[], day: string) {
  const dow = dowOf(day);
  return tasks.filter(
    (t) =>
      t.ativa &&
      ((t.tipo_periodo === "diaria" && t.dias_da_semana.includes(dow)) || (t.tipo_periodo === "unica" && t.data_agendada === day)),
  ).length;
}

/** Done part of dueCountOn: a one-off finished before its date counts on its date; a late one never counts. */
export function doneCountOn(tasks: AgendaTask[], completions: AgendaCompletion[], day: string) {
  return tasks.filter((t) => {
    if (!t.ativa) return false;
    const mine = completions.filter((c) => c.task_id === t.id);
    if (t.tipo_periodo === "diaria") return mine.some((c) => c.data === day);
    return t.tipo_periodo === "unica" && t.data_agendada === day && mine.some((c) => c.data <= day);
  }).length;
}

/** Does this task fall on `day` by its own schedule? */
export function occursOn(task: AgendaTask, day: string) {
  if (task.tipo_periodo === "unica") return task.data_agendada === day;
  if (task.modo_recorrencia === "dia_do_mes") return isMonthDay(day, task.dias_do_mes);
  return task.dias_da_semana.includes(dowOf(day));
}

export type AgendaItem<T extends AgendaTask = AgendaTask> = {
  task: T;
  kind: "unica" | "recorrente";
  done: boolean;
  state: OneOffState;
  /** Can be checked or unchecked right now. */
  canToggle: boolean;
  time: string | null;
  xp: number;
  /** "X times per period" task with no fixed days. */
  flexible: boolean;
};

export function sortByTime<T extends { time: string | null }>(items: T[]) {
  const timed = items.filter((i) => i.time).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  return [...timed, ...items.filter((i) => !i.time)];
}

/**
 * What the Agenda shows on `day`. One-offs appear on their scheduled date; recurring tasks on the days they fall on.
 * Past days show what was completed plus the one-offs that were missed.
 */
export function itemsForDay<T extends AgendaTask>(tasks: T[], completions: AgendaCompletion[], day: string, today: string): AgendaItem<T>[] {
  const out: AgendaItem<T>[] = [];
  for (const task of tasks) {
    const mine = completions.filter((c) => c.task_id === task.id);
    if (task.tipo_periodo === "unica") {
      if (task.data_agendada !== day) continue;
      const done = mine.length > 0;
      if (!task.ativa && (day >= today || !done)) continue;
      out.push({
        task, kind: "unica", done, state: oneOffState(day, done, today), canToggle: task.ativa,
        time: task.hora_agendada, xp: oneOffXp(task.xp, day, mine[0]?.data ?? today), flexible: false,
      });
      continue;
    }
    const periodic = task.tipo_periodo !== "diaria";
    const monthDay = task.modo_recorrencia === "dia_do_mes";
    const base = { task, kind: "recorrente" as const, time: task.hora_lembrete, xp: monthDay ? task.xp * MONTH_DAY_MULT : task.xp,
      flexible: periodic && !monthDay && task.dias_da_semana.length === 7 };
    const doneThatDay = mine.some((c) => c.data === day);
    if (day < today) {
      if (doneThatDay) out.push({ ...base, done: true, state: "concluida", canToggle: false });
      continue;
    }
    if (!task.ativa) continue;
    if (day === today) {
      if (!periodic) {
        if (!occursOn(task, day)) continue;
        out.push({ ...base, done: doneThatDay, state: doneThatDay ? "concluida" : "hoje", canToggle: true });
        continue;
      }
      const st = periodStatus(task, completions, today, today);
      const show = monthDay ? st.dueNow || st.doneToday : st.doneToday || (st.dueNow && !st.reached);
      if (show) out.push({ ...base, done: st.doneToday, state: st.doneToday ? "concluida" : "hoje", canToggle: st.canCheck });
      continue;
    }
    if (!occursOn(task, day)) continue;
    if (periodic && !monthDay && periodStatus(task, completions, day, today).reached) continue;
    out.push({ ...base, done: false, state: "agendada", canToggle: false });
  }
  return sortByTime(out);
}

/**
 * Month calendar: an "X times per period" task with no fixed days is not a plan for any particular future day,
 * so it stays only where itemsForDay already puts it in the past (days it was completed) and today (while still owed).
 * One-offs come before habits.
 */
export function calendarItems<T extends AgendaTask>(items: AgendaItem<T>[], day: string, today: string): AgendaItem<T>[] {
  const kept = items.filter((i) => !(i.flexible && day > today));
  return [...kept.filter((i) => i.kind === "unica"), ...kept.filter((i) => i.kind === "recorrente")];
}

/** Unfinished one-offs whose date has passed, oldest first. */
export function overdueItems<T extends AgendaTask>(tasks: T[], completions: AgendaCompletion[], today: string): AgendaItem<T>[] {
  const done = new Set(completions.map((c) => c.task_id));
  return tasks
    .filter((t) => t.ativa && t.tipo_periodo === "unica" && !!t.data_agendada && t.data_agendada < today && !done.has(t.id))
    .sort((a, b) => (a.data_agendada ?? "").localeCompare(b.data_agendada ?? "") || (a.hora_agendada ?? "99").localeCompare(b.hora_agendada ?? "99"))
    .map((task) => ({
      task, kind: "unica" as const, done: false, state: "atrasada" as const, canToggle: true,
      time: task.hora_agendada, xp: oneOffXp(task.xp, task.data_agendada ?? today, today), flexible: false,
    }));
}

/** The Monday after `today` (never today itself). */
export const nextMonday = (today: string) => addDays(today, (8 - dowOf(today)) % 7 || 7);

export const formatDay = (lang: string, iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang, { ...o, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
