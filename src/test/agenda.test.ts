import { describe, expect, it } from "vitest";
import { itemsForDay, sortByTime, type AgendaTask } from "@/lib/agenda";
import { addDays } from "@/lib/game";

const base: AgendaTask = {
  id: "t", tipo_periodo: "diaria", modo_recorrencia: "dias_fixos", meta_vezes: 1, dias_do_mes: [], dias_da_semana: [0, 1, 2, 3, 4, 5, 6],
  ativa: true, xp: 20, data_agendada: null, hora_agendada: null, hora_lembrete: null,
};
const MONDAY = "2026-12-14";
const week = Array.from({ length: 7 }, (_, i) => addDays(MONDAY, i));
const ids = (tasks: AgendaTask[], completions: { task_id: string; data: string }[], day: string, today: string) =>
  itemsForDay(tasks, completions, day, today).map((i) => i.task.id);

describe("agenda days", () => {
  it("shows a weekly task only on its weekdays", () => {
    // Monday and Thursday, twice a week
    const weekly: AgendaTask = { ...base, id: "w", tipo_periodo: "semanal", modo_recorrencia: "x_por_periodo", meta_vezes: 2, dias_da_semana: [1, 4] };
    const shown = week.filter((d) => ids([weekly], [], d, MONDAY).includes("w"));
    expect(shown).toEqual(["2026-12-14", "2026-12-17"]);
  });
  it("stops showing a weekly task on later days once its target is reached", () => {
    const weekly: AgendaTask = { ...base, id: "w", tipo_periodo: "semanal", modo_recorrencia: "x_por_periodo", meta_vezes: 1, dias_da_semana: [1, 4] };
    expect(ids([weekly], [{ task_id: "w", data: MONDAY }], "2026-12-17", "2026-12-15")).toEqual([]);
  });
  it("shows a daily task on its weekdays and a monthly fixed-day task on that day", () => {
    const daily: AgendaTask = { ...base, id: "d", dias_da_semana: [1, 2, 3, 4, 5] };
    const monthly: AgendaTask = { ...base, id: "m", tipo_periodo: "mensal", modo_recorrencia: "dia_do_mes", dias_do_mes: [18] };
    expect(ids([daily, monthly], [], "2026-12-18", MONDAY)).toEqual(["d", "m"]);
    expect(ids([daily, monthly], [], "2026-12-19", MONDAY)).toEqual([]);
  });
  it("shows a one-off only on its date and lets it be completed early", () => {
    const single: AgendaTask = { ...base, id: "s", tipo_periodo: "unica", data_agendada: "2026-12-16" };
    expect(ids([single], [], "2026-12-15", MONDAY)).toEqual([]);
    const [item] = itemsForDay([single], [], "2026-12-16", MONDAY);
    expect(item).toMatchObject({ kind: "unica", state: "agendada", done: false, canToggle: true, xp: 20 });
  });
  it("past days show what was completed and the one-offs that were missed", () => {
    const daily: AgendaTask = { ...base, id: "d" };
    const skipped: AgendaTask = { ...base, id: "x" };
    const missed: AgendaTask = { ...base, id: "s", tipo_periodo: "unica", data_agendada: MONDAY };
    const items = itemsForDay([daily, skipped, missed], [{ task_id: "d", data: MONDAY }], MONDAY, "2026-12-16");
    expect(items.map((i) => [i.task.id, i.state, i.canToggle])).toEqual([["d", "concluida", false], ["s", "atrasada", true]]);
    expect(items[1]?.xp).toBe(10);
  });
});

describe("agenda order", () => {
  it("puts timed items first by time, then the rest in their order", () => {
    const sorted = sortByTime([{ id: "a", time: null }, { id: "b", time: "18:30:00" }, { id: "c", time: "09:00:00" }, { id: "d", time: null }]);
    expect(sorted.map((x) => x.id)).toEqual(["c", "b", "a", "d"]);
  });
  it("orders a day by time", () => {
    const one = (id: string, hora: string | null): AgendaTask => ({ ...base, id, tipo_periodo: "unica", data_agendada: MONDAY, hora_agendada: hora });
    expect(ids([one("none", null), one("late", "21:00:00"), one("early", "08:00:00")], [], MONDAY, MONDAY)).toEqual(["early", "late", "none"]);
  });
});
