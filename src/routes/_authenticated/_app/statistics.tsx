import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BarChart3 } from "lucide-react";
import i18n from "@/i18n";
import { useProfile } from "@/hooks/use-game";
import { useStats } from "@/hooks/use-progression";
import { addDays, localToday } from "@/lib/game";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DataStatus } from "@/components/progression/Status";
import { Heatmap } from "@/components/progression/Heatmap";
import { StatsCharts } from "@/components/progression/StatsCharts";
import { WeeklyReview } from "@/components/progression/WeeklyReview";
export const Route = createFileRoute("/_authenticated/_app/statistics")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.statsTitle") },
      { name: "description", content: i18n.t("meta.statsDescription") },
      { property: "og:title", content: i18n.t("meta.statsTitle") },
      { property: "og:description", content: i18n.t("meta.statsDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StatisticsPage,
});
function StatisticsPage() {
  const { t } = useTranslation();
  const { data: p } = useProfile();
  const today = localToday(p?.fuso_horario ?? "Europe/Lisbon");
  const created = p
    ? new Intl.DateTimeFormat("en-CA", { timeZone: p.fuso_horario }).format(new Date(p.criado_em))
    : today;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs text-accent uppercase tracking-normal">{t("app.vs")}</p>
        <h1 className="text-[22px] sm:text-[32px] font-semibold flex gap-3 items-center">
          <BarChart3 />
          {t("nav.statistics")}
        </h1>
      </header>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{t("insights.overview")}</TabsTrigger>
          <TabsTrigger value="review">{t("review.title")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6">
          <Overview today={today} created={created} />
        </TabsContent>
        <TabsContent value="review" className="mt-6">
          <WeeklyReview today={today} created={created} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
function Overview({ today, created }: { today: string; created: string }) {
  const { t, i18n } = useTranslation();
  const [period, setPeriod] = useState("30");
  const from = period === "all" ? created : addDays(today, -Number(period) + 1);
  const q = useStats(from, today);
  const s = q.data;
  const num = (n: number) => new Intl.NumberFormat(i18n.language).format(n);
  return (
    <div className="space-y-7">
      <Tabs value={period} onValueChange={setPeriod}>
        <TabsList className="flex flex-wrap h-auto">
          {["7", "30", "90", "all"].map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`insights.periods.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <DataStatus pending={q.isPending} error={q.error} retry={() => q.refetch()} />
      {s && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["insights.tasks", num(s.done)],
              ["insights.rate", `${num(s.rate)}%`],
              ["insights.xp", num(s.xp)],
              ["insights.activeDays", num(s.active_days)],
              ["streak.current", num(s.streak)],
              ["streak.record", num(s.record)],
              ["profile.goalsDone", num(s.goals)],
            ].map(([key, value]) => (
              <div key={key} className="rounded-lg border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">{t(String(key))}</p>
                <p className="font-display text-3xl text-accent mt-2">{value}</p>
              </div>
            ))}
          </div>
          {s.schedule_estimated && (
            <p className="text-xs text-muted-foreground">{t("insights.estimated")}</p>
          )}
          {s.done === 0 && <p className="py-4 text-muted-foreground">{t("insights.empty")}</p>}
          <StatsCharts stats={s} />
        </>
      )}
      <Heatmap today={today} created={created} />
    </div>
  );
}
