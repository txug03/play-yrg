import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStats } from "@/hooks/use-progression";
import { addDays, addMonths, datesBetween, dowOf, monthEnd, monthStart } from "@/lib/game";
import { activityBand } from "@/lib/progression";
import { DataStatus } from "./Status";
const BAND_CLASS = {
  free: "bg-surface border-border border-dashed",
  none: "bg-muted border-border",
  veryLow: "bg-primary/20 border-primary/25",
  low: "bg-primary/40 border-primary/50",
  moderate: "bg-primary/70 border-primary",
  high: "bg-accent/70 border-accent",
  perfect: "bg-success border-success",
};
export function Heatmap({ today, created }: { today: string; created: string }) {
  const { t, i18n } = useTranslation();
  const first = created > addDays(today, -364) ? created : addDays(today, -364);
  const q = useStats(first, today);
  const [month, setMonth] = useState(monthStart(today));
  const [selected, setSelected] = useState(today);
  const map = useMemo(() => new Map(q.data?.days.map((x) => [x.day, x])), [q.data]);
  const detail = map.get(selected);
  const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(i18n.language, { ...options, timeZone: "UTC" }).format(
      new Date(`${date}T12:00:00Z`),
    );
  return (
    <section className="border-t border-border pt-6 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">{t("insights.activity")}</h2>
        <span className="text-xs text-muted-foreground">{t("insights.lastYear")}</span>
      </div>
      <DataStatus pending={q.isPending} error={q.error} retry={() => q.refetch()} />
      {q.data && (
        <>
          <div className="hidden sm:grid heatmap-year gap-1" aria-label={t("insights.activity")}>
            {datesBetween(first, today).map((day) => {
              const a = map.get(day);
              const band = a ? activityBand(a) : "free";
              return (
                <Button
                  key={day}
                  variant="ghost"
                  title={t("insights.dayHint", {
                    date: fmt(day, { dateStyle: "medium" }),
                    done: a?.done ?? 0,
                    due: a?.due ?? 0,
                    xp: a?.xp ?? 0,
                  })}
                  aria-label={fmt(day, { dateStyle: "full" })}
                  onClick={() => {
                    setSelected(day);
                    setMonth(monthStart(day));
                  }}
                  className={`heat-cell p-0 rounded-sm border ${BAND_CLASS[band]} ${day === today ? "ring-1 ring-gold" : ""}`}
                />
              );
            })}
          </div>
          <div className="grid gap-6 md:grid-cols-[1fr_240px]">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={month <= monthStart(first)}
                  aria-label={t("goals.prev")}
                  onClick={() => setMonth(addMonths(month, -1))}
                >
                  <ChevronLeft />
                </Button>
                <h3 className="font-display capitalize">
                  {fmt(month, { month: "long", year: "numeric" })}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={month >= monthStart(today)}
                  aria-label={t("goals.next")}
                  onClick={() => setMonth(addMonths(month, 1))}
                >
                  <ChevronRight />
                </Button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                <>
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className="text-xs text-muted-foreground py-1">
                      {fmt(addDays("2024-01-01", i), { weekday: "short" })}
                    </span>
                  ))}
                  {Array.from({ length: (dowOf(month) + 6) % 7 }, (_, i) => (
                    <span key={`pad${i}`} />
                  ))}
                  {datesBetween(month, monthEnd(month)).map((day) => {
                    const a = map.get(day);
                    const disabled = day < first || day > today;
                    const band = a ? activityBand(a) : "free";
                    return (
                      <Button
                        key={day}
                        variant="ghost"
                        disabled={disabled}
                        aria-label={fmt(day, { dateStyle: "full" })}
                        aria-pressed={selected === day}
                        title={t("insights.dayHint", {
                          date: fmt(day, { dateStyle: "medium" }),
                          done: a?.done ?? 0,
                          due: a?.due ?? 0,
                          xp: a?.xp ?? 0,
                        })}
                        onClick={() => setSelected(day)}
                        className={`aspect-square h-auto min-h-8 rounded-md border font-display ${BAND_CLASS[band]} ${selected === day ? "ring-2 ring-ring" : ""} ${day === today ? "underline underline-offset-4" : ""}`}
                      >
                        {Number(day.slice(8))}
                      </Button>
                    );
                  })}
                </>
              </div>
            </div>
            <div className="space-y-3 py-3" aria-live="polite">
              <h3 className="font-display text-lg">{fmt(selected, { dateStyle: "long" })}</h3>
              {detail ? (
                <>
                  <p className="font-display text-3xl text-accent">
                    {detail.done}/{detail.due}
                  </p>
                  <p className="text-sm">{t("insights.completedPlanned")}</p>
                  <p>
                    {t("insights.percent", {
                      value: detail.due
                        ? Math.min(100, Math.round((detail.done / detail.due) * 100))
                        : 0,
                    })}
                  </p>
                  <p className="text-foreground">{t("insights.xpValue", { value: detail.xp })}</p>
                  <p className="text-sm text-muted-foreground">
                    {t(`insights.bands.${activityBand(detail)}`)}
                  </p>
                </>
              ) : (
                <p className="text-muted-foreground">{t("insights.noData")}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {Object.entries(BAND_CLASS).map(([band, cls]) => (
              <span key={band} className="flex items-center gap-1">
                <span className={`size-3 rounded-sm border ${cls}`} />
                {t(`insights.bands.${band}`)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
