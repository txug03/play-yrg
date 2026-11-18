import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Stats } from "@/hooks/use-progression";
import { useCategories } from "@/hooks/use-game";
import { CHART_PALETTE, categoryColorMap } from "@/lib/chart-colors";
import { useIsDarkTheme } from "@/hooks/use-is-dark";
export function StatsCharts({ stats }: { stats: Stats }) {
  const { t, i18n } = useTranslation();
  const dark = useIsDarkTheme();
  const { data: userCats = [] } = useCategories();
  const colorMap = categoryColorMap(userCats, dark);
  const fallback = CHART_PALETTE[dark ? "dark" : "light"];
  const categories = stats.categories.map((c, i) => ({
    ...c,
    name: c.name || t("taskForm.noCategory"),
    fill: (c.name && colorMap.get(c.name)) || (c.name ? fallback[i % fallback.length]! : fallback[7]!),
  }));
  const days = stats.days.map((d) => ({
    ...d,
    label: new Intl.DateTimeFormat(i18n.language, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${d.day}T12:00:00Z`)),
  }));
  const config = {
    done: { label: t("insights.tasks"), color: "var(--chart-2)" },
    xp: { label: t("insights.xp"), color: "var(--chart-1)" },
  };
  return (
    <div className="grid gap-8 md:grid-cols-2">
      {categories.length > 0 && (
        <>
          <section className="min-w-0">
            <h2 className="text-lg font-semibold mb-4">{t("insights.byCategory")}</h2>
            <ChartContainer config={config} className="h-64 w-full">
              <BarChart
                data={categories}
                layout="vertical"
                margin={{ left: 10, right: 20 }}
                accessibilityLayer
              >
                <CartesianGrid horizontal={false} />
                <XAxis type="number" allowDecimals={false} />
                <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="done" radius={4}>
                  {categories.map((c) => (
                    <Cell key={c.name} fill={c.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {categories.map((c) => (
                <li key={c.name} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.fill }} aria-hidden />
                  {c.name}
                </li>
              ))}
            </ul>
          </section>
          <section className="min-w-0">
            <h2 className="text-lg font-semibold mb-4">{t("insights.distribution")}</h2>
            <ChartContainer config={config} className="h-52 w-full">
              <PieChart accessibilityLayer>
                <Pie
                  data={categories}
                  dataKey="done"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {categories.map((c) => (
                    <Cell key={c.name} fill={c.fill} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
              </PieChart>
            </ChartContainer>
            <ul className="space-y-1 text-xs">
              {categories.map((c) => (
                <li key={c.name} className="flex justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.fill }} aria-hidden />
                    {c.name}
                  </span>
                  <span>
                    {Math.round((c.done / Math.max(1, stats.done)) * 100)}% · {c.done}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      {(["done", "xp"] as const).map((k) => (
        <section key={k} className="min-w-0">
          <h2 className="text-lg font-semibold mb-4">
            {t(k === "done" ? "insights.productivity" : "insights.xpTrend")}
          </h2>
          <ChartContainer config={config} className="h-60 w-full">
            <LineChart data={days} margin={{ left: -20, right: 12 }} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" minTickGap={40} tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey={k}
                type="monotone"
                stroke={k === "done" ? "var(--chart-2)" : "var(--chart-1)"}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ChartContainer>
        </section>
      ))}
    </div>
  );
}
