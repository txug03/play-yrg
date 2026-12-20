import { useTranslation } from "react-i18next";
import { weekdayNames } from "@/lib/game";
import type { TaskInput } from "@/hooks/use-game";

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const same = (a: number[], b: number[]) => a.length === b.length && b.every((x) => a.includes(x));

type R = Pick<TaskInput, "tipo_periodo" | "modo_recorrencia" | "meta_vezes" | "dias_do_mes" | "dias_da_semana" | "data_agendada">;

/** Human-readable recurrence sentence, e.g. "3 times a week". */
export function useRecurrenceText() {
  const { t, i18n } = useTranslation();
  const names = weekdayNames(i18n.language, "short");
  const list = (items: string[]) => new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(items);
  const dayList = (days: number[]) => list(ORDER.filter((d) => days.includes(d)).map((d) => names[d] ?? ""));

  return (r: R) => {
    if (r.tipo_periodo === "unica") {
      const date = r.data_agendada
        ? new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${r.data_agendada}T12:00:00Z`))
        : "";
      return t("recurrence.once", { date });
    }
    const allWeek = r.dias_da_semana.length === 7;
    if (r.tipo_periodo === "diaria") {
      if (allWeek) return t("recurrence.everyday");
      if (same(r.dias_da_semana, [1, 2, 3, 4, 5])) return t("recurrence.weekdays");
      if (same(r.dias_da_semana, [0, 6])) return t("recurrence.weekend");
      return t("recurrence.days", { days: dayList(r.dias_da_semana) });
    }
    if (r.tipo_periodo === "semanal") {
      return allWeek
        ? t("recurrence.timesWeek", { count: r.meta_vezes })
        : t("recurrence.timesWeekOn", { count: r.meta_vezes, days: dayList(r.dias_da_semana) });
    }
    if (r.modo_recorrencia === "dia_do_mes") {
      const sorted = [...r.dias_do_mes].sort((a, b) => (a === 0 ? 99 : a) - (b === 0 ? 99 : b));
      return t("recurrence.monthDays", {
        days: list(sorted.map((d) => (d === 0 ? t("recurrence.lastDay") : String(d)))),
      });
    }
    return t("recurrence.timesMonth", { count: r.meta_vezes });
  };
}
