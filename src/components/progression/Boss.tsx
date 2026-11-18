import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Swords, ArrowUpRight } from "lucide-react";
import guardian from "@/assets/weekly-guardian.jpg";
import { useBossHistory, type BossRun } from "@/hooks/use-progression";
import { useProfile } from "@/hooks/use-game";
import { localToday, daysUntil, addDays } from "@/lib/game";
import { bossLife } from "@/lib/progression";
import { ProgressBar } from "@/components/game/XpBar";
import { Button } from "@/components/ui/button";
import { DataStatus } from "./Status";
export function BossCard() {
  const { t } = useTranslation();
  const q = useBossHistory();
  const run = q.data?.[0];
  return (
    <Link
      to="/boss"
      className="block rounded-lg border border-primary/40 bg-card overflow-hidden hover:border-accent"
    >
      <div className="flex items-center gap-3 p-3">
        <img
          src={guardian}
          alt=""
          width={1024}
          height={1024}
          loading="lazy"
          className="size-16 object-cover rounded-md"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-accent uppercase tracking-normal">{t("boss.title")}</p>
          <p className="font-display font-semibold text-sm">{t("boss.name")}</p>
          {run && (
            <p className="text-xs text-muted-foreground">
              {run.state === "defeated"
                ? t("boss.states.defeated")
                : t("boss.progress", { done: run.done, total: run.target })}
            </p>
          )}
          {q.error && <p className="text-xs text-muted-foreground">{t("insights.error")}</p>}
        </div>
        <ArrowUpRight className="size-4 shrink-0" />
      </div>
      {run && (
        <ProgressBar
          value={100 - bossLife(run)}
          label={t("boss.progressLabel")}
          className="h-1 rounded-none"
        />
      )}
    </Link>
  );
}
export function BossPage() {
  const { t, i18n } = useTranslation();
  const q = useBossHistory();
  const { data: p } = useProfile();
  const today = localToday(p?.fuso_horario ?? "Europe/Lisbon");
  const run = q.data?.[0];
  return (
    <div className="space-y-6">
      <header>
        <p className="text-accent uppercase text-xs tracking-normal">{t("boss.challenge")}</p>
        <h1 className="text-[22px] sm:text-[32px] font-semibold">{t("boss.title")}</h1>
      </header>
      <DataStatus pending={q.isPending} error={q.error} retry={() => q.refetch()} />
      {run && (
        <section className="grid gap-6 md:grid-cols-2 items-center">
          <img
            src={guardian}
            alt={t("boss.name")}
            width={1024}
            height={1024}
            className="w-full max-h-96 object-contain"
          />
          <div className="space-y-4">
            <h2 className="text-3xl font-semibold">{t("boss.name")}</h2>
            <p className="text-muted-foreground">{t("boss.description")}</p>
            <p
              className={`font-display text-xl ${run.state === "defeated" ? "text-foreground" : "text-accent"}`}
            >
              {t(`boss.states.${run.state}`)}
            </p>
            <div className="flex justify-between font-display">
              <span>{t("boss.life")}</span>
              <span>{Math.round(bossLife(run))}%</span>
            </div>
            <ProgressBar value={bossLife(run)} label={t("boss.life")} />
            <p>{t("boss.progress", { done: run.done, total: run.target })}</p>
            {run.state === "active" && (
              <p className="text-sm text-muted-foreground">
                {t("boss.time", { count: daysUntil(today, addDays(run.week, 7)) })}
              </p>
            )}
            <p className="text-foreground font-semibold">
              {t("boss.reward", { xp: run.xp, coins: run.coins })}
            </p>
            <Button variant="neon" asChild>
              <Link to="/today">
                <Swords />
                {t("boss.play")}
              </Link>
            </Button>
          </div>
        </section>
      )}
      <section className="border-t border-border pt-6 space-y-3">
        <h2 className="text-xl font-semibold">{t("boss.history")}</h2>
        {q.data?.slice(1).map((r) => (
          <History key={r.week} run={r} lang={i18n.language} />
        ))}
        {q.data?.length === 1 && <p className="text-muted-foreground">{t("boss.noHistory")}</p>}
      </section>
    </div>
  );
}
function History({ run, lang }: { run: BossRun; lang: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex justify-between gap-3 border-b border-border py-3">
      <span>
        {new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" }).format(
          new Date(`${run.week}T12:00:00Z`),
        )}
      </span>
      <span className={run.state === "defeated" ? "text-foreground" : "text-muted-foreground"}>
        {t(`boss.states.${run.state}`)} · {run.done}/{run.target}
      </span>
    </div>
  );
}
