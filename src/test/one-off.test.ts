import { describe, expect, it } from "vitest";
import { doneCountOn, dueCountOn, nextMonday, oneOffCoins, oneOffState, oneOffXp, overdueItems, type AgendaTask } from "@/lib/agenda";
import { DIFFICULTY_COINS, DIFFICULTY_XP } from "@/lib/game";

const task = (over: Partial<AgendaTask>): AgendaTask => ({
  id: "t", tipo_periodo: "unica", modo_recorrencia: "dias_fixos", meta_vezes: 1, dias_do_mes: [], dias_da_semana: [0, 1, 2, 3, 4, 5, 6],
  ativa: true, xp: 20, data_agendada: "2026-12-16", hora_agendada: null, hora_lembrete: null, ...over,
});
const TODAY = "2026-12-16"; // a Wednesday

describe("one-off mission state", () => {
  it("is scheduled, today, overdue or done depending on the date", () => {
    expect(oneOffState("2026-12-20", false, TODAY)).toBe("agendada");
    expect(oneOffState("2026-12-16", false, TODAY)).toBe("hoje");
    expect(oneOffState("2026-12-15", false, TODAY)).toBe("atrasada");
    expect(oneOffState("2026-12-15", true, TODAY)).toBe("concluida");
    expect(oneOffState("2026-12-20", true, TODAY)).toBe("concluida");
  });
  it("lists only unfinished past missions as overdue, oldest first", () => {
    const tasks = [
      task({ id: "late2", data_agendada: "2026-12-15" }),
      task({ id: "late1", data_agendada: "2026-12-10" }),
      task({ id: "done", data_agendada: "2026-12-12" }),
      task({ id: "today", data_agendada: TODAY }),
      task({ id: "future", data_agendada: "2026-12-30" }),
    ];
    expect(overdueItems(tasks, [{ task_id: "done", data: "2026-12-14" }], TODAY).map((i) => i.task.id)).toEqual(["late1", "late2"]);
  });
});

describe("one-off mission XP and coins", () => {
  it("gives 100% on the day and before it, 50% when late", () => {
    expect(oneOffXp(DIFFICULTY_XP.media, "2026-12-16", "2026-12-16")).toBe(20);
    expect(oneOffXp(DIFFICULTY_XP.media, "2026-12-16", "2026-12-14")).toBe(20);
    expect(oneOffXp(DIFFICULTY_XP.media, "2026-12-16", "2026-12-17")).toBe(10);
    expect(oneOffXp(DIFFICULTY_XP.epica, "2026-12-16", "2026-12-25")).toBe(25);
  });
  it("rounds the late half and keeps the streak multiplier", () => {
    expect(oneOffXp(DIFFICULTY_XP.dificil, "2026-12-16", "2026-12-17")).toBe(18); // 17.5 rounded
    expect(oneOffXp(DIFFICULTY_XP.media, "2026-12-16", "2026-12-16", 1.5)).toBe(30);
    expect(oneOffXp(DIFFICULTY_XP.media, "2026-12-16", "2026-12-17", 1.5)).toBe(15);
  });
  it("halves the coins when late", () => {
    expect(oneOffCoins(DIFFICULTY_COINS.epica, "2026-12-16", "2026-12-16")).toBe(12);
    expect(oneOffCoins(DIFFICULTY_COINS.epica, "2026-12-16", "2026-12-17")).toBe(6);
    expect(oneOffCoins(DIFFICULTY_COINS.dificil, "2026-12-16", "2026-12-17")).toBe(4); // 3.5 rounded
    expect(oneOffCoins(DIFFICULTY_COINS.facil, "2026-12-16", "2026-12-17")).toBe(1);
  });
});

describe("daily count with one-off missions", () => {
  const daily = task({ id: "d", tipo_periodo: "diaria", data_agendada: null });
  const single = task({ id: "s", data_agendada: "2026-12-16" });
  const weekly = task({ id: "w", tipo_periodo: "semanal", modo_recorrencia: "x_por_periodo", meta_vezes: 3, data_agendada: null });
  const tasks = [daily, single, weekly];

  it("counts a one-off only on its own day", () => {
    expect(dueCountOn(tasks, "2026-12-15")).toBe(1);
    expect(dueCountOn(tasks, "2026-12-16")).toBe(2);
    expect(dueCountOn(tasks, "2026-12-17")).toBe(1);
  });
  it("never counts an overdue one-off on later days, done or not", () => {
    expect(dueCountOn(tasks, "2026-12-18")).toBe(1);
    const late = [{ task_id: "s", data: "2026-12-18" }];
    expect(doneCountOn(tasks, late, "2026-12-18")).toBe(0);
    expect(doneCountOn(tasks, late, "2026-12-16")).toBe(0);
  });
  it("counts a one-off finished early as done on its day", () => {
    const early = [{ task_id: "s", data: "2026-12-14" }];
    expect(doneCountOn(tasks, early, "2026-12-16")).toBe(1);
    expect(doneCountOn(tasks, early, "2026-12-14")).toBe(0);
  });
  it("ignores paused missions", () => {
    expect(dueCountOn([{ ...single, ativa: false }], "2026-12-16")).toBe(0);
  });
});

describe("postpone shortcuts", () => {
  it("next Monday is never today", () => {
    expect(nextMonday("2026-12-16")).toBe("2026-12-21"); // Wednesday
    expect(nextMonday("2026-12-21")).toBe("2026-12-28"); // Monday
    expect(nextMonday("2026-12-20")).toBe("2026-12-21"); // Sunday
  });
});
