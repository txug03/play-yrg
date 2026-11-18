import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { useFormat } from "@/hooks/use-format";
import { useLeaderboard, type LeaderRow } from "@/hooks/use-social";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./Bits";

type Metric = "xp" | "dias" | "streak";
const METRICS: Metric[] = ["xp", "dias", "streak"];
const MEDALS = ["🥇", "🥈", "🥉"];

export function RankingTab() {
  const { t } = useTranslation();
  const { num } = useFormat();
  const [metric, setMetric] = useState<Metric>("xp");
  const [offset, setOffset] = useState<0 | 1>(0);
  const { data, isLoading } = useLeaderboard(metric, offset);
  const rows = data?.rows ?? [];
  const podium = rows.slice(0, 3);
  const unit = (r: LeaderRow) => (metric === "xp" ? `${num(r.xp)} XP` : metric === "dias" ? `${num(r.dias)}/7` : `🔥 ${num(r.streak)}`);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label={t("social.ranking.metric")} className="flex rounded-2xl bg-surface p-1">
          {METRICS.map((m) => (
            <button key={m} role="tab" aria-selected={metric === m} onClick={() => setMetric(m)}
              className={cn("rounded-xl px-3 py-2 text-sm font-semibold transition-colors", metric === m ? "bg-primary text-primary-foreground shadow-glow" : "text-muted-foreground hover:text-foreground")}>
              {t(`social.ranking.metrics.${m}`)}
            </button>
          ))}
        </div>
        <div role="tablist" aria-label={t("social.ranking.week")} className="ml-auto flex rounded-2xl bg-surface p-1">
          {([0, 1] as const).map((o) => (
            <button key={o} role="tab" aria-selected={offset === o} onClick={() => setOffset(o)}
              className={cn("rounded-xl px-3 py-2 text-sm font-semibold transition-colors", offset === o ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t(o === 0 ? "social.ranking.thisWeek" : "social.ranking.lastWeek")}
            </button>
          ))}
        </div>
      </div>

      {data?.me_hidden && <p className="rounded-2xl bg-surface p-3 text-sm text-muted-foreground">{t("social.ranking.hidden")} <Link to="/privacy" className="text-accent underline">{t("social.privacy.title")}</Link></p>}
      {data?.reward && (
        <p className="rounded-2xl border border-primary/40 bg-card p-3 text-sm">
          🎁 {t("social.ranking.reward", { place: data.reward.lugar, coins: data.reward.moedas })}
        </p>
      )}

      {isLoading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-card" />
      ) : rows.length <= 1 ? (
        <div className="rounded-3xl border border-dashed border-border p-8 text-center">
          <p className="text-4xl" aria-hidden>🏆</p>
          <p className="mt-2 font-semibold">{t("social.ranking.emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("social.ranking.emptyBody")}</p>
        </div>
      ) : (
        <>
          <ol className="grid grid-cols-3 items-end gap-2" aria-label={t("social.ranking.podium")}>
            {[podium[1], podium[0], podium[2]].map((r, i) =>
              r ? (
                <li key={r.id} className={cn("flex flex-col items-center rounded-t-3xl border border-border bg-card p-3 text-center animate-in slide-in-from-bottom-4 fade-in duration-700",
                  i === 1 ? "h-48 bg-gradient-hero shadow-glow" : i === 0 ? "h-40" : "h-36", r.me && "border-accent")}>
                  <span className="text-2xl" aria-hidden>{MEDALS[r.pos - 1] ?? r.pos}</span>
                  <UserAvatar avatar={r.avatar} className="mt-1 h-12 w-12 text-3xl" />
                  <span className="mt-1 w-full truncate text-xs font-semibold">@{r.username}</span>
                  <span className="mt-auto font-display text-sm font-bold">{unit(r)}</span>
                </li>
              ) : <li key={i} />,
            )}
          </ol>
          <ol className="space-y-2">
            {rows.map((r) => (
              <li key={r.id} className={cn("flex items-center gap-3 rounded-2xl border bg-card p-3", r.me ? "border-accent shadow-glow" : "border-border")} aria-current={r.me ? "true" : undefined}>
                <span className="w-7 text-center font-display font-bold text-muted-foreground">{r.pos}</span>
                <UserAvatar avatar={r.avatar} className="h-9 w-9 text-xl" />
                <span className="flex-1 truncate font-semibold">@{r.username}{r.me && <span className="ml-2 text-xs text-accent">{t("social.ranking.you")}</span>}</span>
                <span className="font-display font-bold">{unit(r)}</span>
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">{t("social.ranking.rewardRule")}</p>
        </>
      )}
    </div>
  );
}
