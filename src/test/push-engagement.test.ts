import { describe, expect, it } from "vitest";
import { ENGAGEMENT_PRIORITY, isComebackMark, isStreakMilestone, pickEngagement } from "@/lib/notify-rules";
import { compose, type Due } from "@/lib/push-send.server";
import pt from "@/i18n/locales/pt-PT.json";
import en from "@/i18n/locales/en.json";

const due = (tipo: string, payload: Record<string, unknown>): Due[] => [{ user_id: "u", idioma: "pt-PT", tipo, referencia: "", dia: "2026-12-24", payload }];
/** Seeds that land on each of the 4 text variants. */
const seeds = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];
const bodies = (tipo: string, payload: Record<string, unknown>, lang = "pt-PT") => seeds.map((s) => compose(lang, tipo, due(tipo, payload), s).body);

describe("engagement notification rules", () => {
  it("priority order is the one the owner defined", () => {
    expect([...ENGAGEMENT_PRIORITY]).toEqual(["congelamento", "ultima_hora", "noite", "manha", "meta_semana", "objetivo_prazo", "mensal_fecho", "marco_streak", "resumo_semana", "regresso"]);
  });
  it("sends at most 3 a day, highest priority first", () => {
    expect(pickEngagement({ due: ["regresso", "mensal_fecho", "meta_semana", "objetivo_prazo"], sentToday: 0 })).toEqual(["meta_semana", "objetivo_prazo", "mensal_fecho"]);
    expect(pickEngagement({ due: ["meta_semana", "objetivo_prazo"], sentToday: 2 })).toEqual(["meta_semana"]);
    expect(pickEngagement({ due: ["noite"], sentToday: 3 })).toEqual([]);
  });
  it("task reminders, social and test never use the daily cap", () => {
    expect(pickEngagement({ due: ["tarefa", "empurrao", "teste"], sentToday: 0 })).toEqual([]);
  });
  it("keeps room for a higher-priority notification still to come today", () => {
    expect(pickEngagement({ due: ["meta_semana", "objetivo_prazo"], sentToday: 1, pendingLater: ["noite"] })).toEqual(["meta_semana"]);
    expect(pickEngagement({ due: ["meta_semana"], sentToday: 1, pendingLater: ["noite", "ultima_hora"] })).toEqual([]);
  });
  it("with 2 or more days away only the comeback invite is sent", () => {
    expect(pickEngagement({ due: ["manha", "noite", "regresso"], sentToday: 0, daysAway: 2 })).toEqual(["regresso"]);
    expect(pickEngagement({ due: ["manha", "regresso"], sentToday: 0, daysAway: 1 })).toEqual(["manha", "regresso"]);
  });
  it("comeback marks are 2, 7, 14 and 30 days, nothing after", () => {
    expect([1, 2, 3, 7, 14, 30, 31, 60].filter(isComebackMark)).toEqual([2, 7, 14, 30]);
  });
  it("streak milestones are 7, 14, 30, 60, 100, then every 50", () => {
    expect([6, 7, 14, 21, 30, 50, 60, 100, 120, 150, 175, 200, 250].filter(isStreakMilestone)).toEqual([7, 14, 30, 60, 100, 150, 200, 250]);
  });
});

describe("engagement notification texts", () => {
  it("every new type has a title and 4 variants in both languages", () => {
    for (const lang of [pt, en]) {
      const push = lang.push as Record<string, Record<string, string>>;
      for (const k of ["freeze", "lastHour", "weekGoal", "monthEnd", "goalDeadline", "comeback", "weekSummary", "streakMilestone"]) {
        expect(push[k]?.["title"], k).toBeTruthy();
        for (const n of [1, 2, 3, 4]) expect(push[k]?.[`body${n}`] ?? push[k]?.[`body${n}_other`], `${k}.body${n}`).toBeTruthy();
      }
    }
    expect(Object.keys(en.push)).toEqual(Object.keys(pt.push));
  });
  it("no variant leaves a placeholder unfilled", () => {
    const cases: [string, Record<string, unknown>][] = [
      ["congelamento", { streak: 12, congelamentos: 1 }],
      ["ultima_hora", { faltam: 1, streak: 9 }],
      ["meta_semana", { count: 1, task: "Ginásio", done: 2, goal: 3, left: 1, days: 1, tasks: ["Ginásio"] }],
      ["mensal_fecho", { count: 1, task: "Renda", done: 0, goal: 1, days: 1 }],
      ["objetivo_prazo", { goal: "Correr 10 km", days: 7, pct: 40 }],
      ["regresso", { dias: 7 }],
      ["resumo_semana", { done: 5, total: 9, xp: 120, days: 1 }],
      ["marco_streak", { streak: 30 }],
    ];
    for (const [tipo, payload] of cases)
      for (const lang of ["pt-PT", "en"]) {
        const all = bodies(tipo, payload, lang);
        expect(new Set(all).size, `${tipo} ${lang}`).toBe(4);
        for (const b of all) expect(b, `${tipo} ${lang}`).not.toMatch(/\{\{|push\./);
      }
  });
  it("uses the singular for one mission, one freeze and one day", () => {
    expect(bodies("ultima_hora", { faltam: 1, streak: 9 })).toContain("Falta 1 missão para salvares a streak de 9 dias.");
    expect(bodies("ultima_hora", { faltam: 2, streak: 9 })).toContain("Faltam 2 missões para salvares a streak de 9 dias.");
    expect(bodies("congelamento", { streak: 12, congelamentos: 1 })).toContain("Só hoje podes proteger ontem. Tens 1 congelamento disponível.");
    expect(bodies("congelamento", { streak: 12, congelamentos: 2 })).toContain("Só hoje podes proteger ontem. Tens 2 congelamentos disponíveis.");
    expect(bodies("meta_semana", { count: 1, task: "Ginásio", done: 2, goal: 3, left: 1, days: 4 })).toContain("Restam 4 dias para «Ginásio» (2/3). Tu consegues.");
  });
  it("groups several weekly goals and several monthly tasks in one text", () => {
    expect(new Set(bodies("meta_semana", { count: 2, tasks: ["Ginásio", "Ler"], task: "Ginásio", done: 1, goal: 3, left: 2, days: 4 }))).toEqual(new Set(["Tens 2 metas semanais por fechar: Ginásio, Ler."]));
    expect(new Set(bodies("mensal_fecho", { count: 3, task: "Renda", done: 0, goal: 1, days: 2 }))).toEqual(new Set(["Último sprint do mês: 3 missões mensais por fechar."]));
  });
  it("the morning summary mentions overdue one-off missions", () => {
    const one = compose("pt-PT", "manha", due("manha", { total: 3, atrasadas: 1 }), "a").body;
    expect(one).toContain("Tens 1 missão atrasada (50% do XP).");
    expect(compose("pt-PT", "manha", due("manha", { total: 3, atrasadas: 2 }), "a").body).toContain("Tens 2 missões atrasadas (50% do XP).");
    expect(compose("pt-PT", "manha", due("manha", { total: 3, atrasadas: 0 }), "a").body).not.toContain("atrasada");
  });
  it("the streak milestone title carries the number of days", () => {
    expect(compose("pt-PT", "marco_streak", due("marco_streak", { streak: 30 }), "a").title).toBe("🔥 30 dias seguidos");
  });
});
