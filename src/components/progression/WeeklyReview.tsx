import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  useStats,
  useReviews,
  useSaveReview,
  useBossHistory,
  type Review,
} from "@/hooks/use-progression";
import { addDays, weekStart } from "@/lib/game";
import { FEATURES } from "@/config/features";
import { DataStatus } from "./Status";
export function WeeklyReview({ today, created }: { today: string; created: string }) {
  const { t, i18n } = useTranslation();
  const current = weekStart(today);
  const [week, setWeek] = useState(
    addDays(current, -7) < weekStart(created) ? current : addDays(current, -7),
  );
  const stats = useStats(week, addDays(week, 6));
  const prev = useStats(addDays(week, -7), addDays(week, -1));
  const reviews = useReviews();
  const save = useSaveReview();
  const bosses = useBossHistory();
  const [draft, setDraft] = useState<Review>({ week, victory: "", obstacle: "", priority: "" });
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (dirty) return;
    const existing = reviews.data?.find((r) => r.week === week);
    setDraft(existing ?? { week, victory: "", obstacle: "", priority: "" });
  }, [reviews.data, week, dirty]);
  const changeWeek = (next: string) => {
    if (dirty && !window.confirm(t("review.unsaved"))) return;
    setDirty(false);
    setWeek(next);
  };
  const fmt = (d: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date(`${d}T12:00:00Z`),
    );
  const s = stats.data;
  const previous = prev.data;
  const boss = bosses.data?.find((b) => b.week === week);
  return (
    <section className="space-y-6">
      <div className="flex justify-between gap-3 items-center">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("goals.prev")}
          disabled={week <= weekStart(created)}
          onClick={() => changeWeek(addDays(week, -7))}
        >
          <ChevronLeft />
        </Button>
        <h2 className="font-display text-center">
          {fmt(week)} — {fmt(addDays(week, 6))}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("goals.next")}
          disabled={week >= current}
          onClick={() => changeWeek(addDays(week, 7))}
        >
          <ChevronRight />
        </Button>
      </div>
      <DataStatus
        pending={stats.isPending || reviews.isPending}
        error={stats.error || reviews.error}
        retry={() => {
          stats.refetch();
          reviews.refetch();
        }}
      />
      {s && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["insights.tasks", s.done],
              ["insights.rate", `${s.rate}%`],
              ["insights.xp", s.xp],
              ["coins.label", s.coins],
            ].map(([k, v]) => (
              <div key={k} className="border border-border bg-card rounded-lg p-4">
                <p className="text-xs text-muted-foreground">{t(String(k))}</p>
                <p className="font-display text-2xl mt-1">{v}</p>
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <p>{t("review.streaks", { current: s.streak, record: s.record })}</p>
              {FEATURES.bossSemanal && (
                <p>
                  {t("review.boss", {
                    status: boss ? t(`boss.states.${boss.state}`) : t("insights.noData"),
                  })}
                </p>
              )}
              <p>
                {t("review.topCategory", { name: s.categories[0]?.name || t("insights.noData") })}
              </p>
            </div>
            {previous?.has_history && previous.days.length >= 7 && (
              <div>
                <h3 className="font-semibold mb-2">{t("review.comparison")}</h3>
                <dl className="space-y-1 text-sm">
                  {[
                    ["insights.tasks", s.done - previous.done],
                    ["insights.xp", s.xp - previous.xp],
                    ["insights.rate", Math.round((s.rate - previous.rate) * 10) / 10],
                  ].map(([key, value]) => (
                    <div className="flex justify-between" key={key}>
                      <dt>{t(String(key))}</dt>
                      <dd className={Number(value) >= 0 ? "text-accent" : "text-muted-foreground"}>
                        {Number(value) > 0 ? "+" : ""}
                        {value}
                        {key === "insights.rate" ? t("review.points") : ""}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
          {s.active_goals.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold">{t("review.activeGoals")}</h3>
              {s.active_goals.map((g) => (
                <p key={g.id} className="text-sm text-muted-foreground">
                  {g.title} ·{" "}
                  {Math.round(
                    g.mode === "numerico"
                      ? Math.min(100, (Number(g.value) / Math.max(1, Number(g.target))) * 100)
                      : g.milestones_total
                        ? (g.milestones_done / g.milestones_total) * 100
                        : 0,
                  )}
                  %
                </p>
              ))}
            </div>
          )}
          {s.schedule_estimated && (
            <p className="text-xs text-muted-foreground">{t("insights.estimated")}</p>
          )}
        </>
      )}
      <form
        className="border-t border-border pt-5 space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await save.mutateAsync(draft);
            setDirty(false);
            toast.success(t("review.saved"));
          } catch {
            toast.error(t("insights.error"));
          }
        }}
      >
        {(["victory", "obstacle", "priority"] as const).map((key) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={`review-${key}`}>{t(`review.${key}`)}</Label>
            <Textarea
              id={`review-${key}`}
              maxLength={4000}
              value={draft[key]}
              onChange={(e) => {
                setDirty(true);
                setDraft((d) => ({ ...d, [key]: e.target.value }));
              }}
              className="min-h-24"
            />
          </div>
        ))}
        <Button variant="neon" disabled={save.isPending || reviews.isPending || !!reviews.error}>
          <Save />
          {t("common.save")}
        </Button>
        {save.error && (
          <p role="alert" className="text-destructive">
            {t("insights.error")}
          </p>
        )}
      </form>
      {reviews.data && reviews.data.length > 0 && (
        <section className="border-t border-border pt-5">
          <h3 className="font-semibold mb-3">{t("review.history")}</h3>
          <div className="flex flex-wrap gap-2">
            {reviews.data.map((r) => (
              <Button key={r.week} variant="outline" onClick={() => changeWeek(r.week)}>
                {fmt(r.week)}
              </Button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
