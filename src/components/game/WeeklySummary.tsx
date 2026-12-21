import { FEATURES } from "@/config/features";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCompletionsRange, usePeriodDays, useTasks, useUpdateProfile, type Profile } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { addDays, localToday, weekdayNames, weekStart } from "@/lib/game";
import { fireConfetti } from "./Celebrations";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Shows last week's recap the first time the app is opened in a new week. */
export function WeeklySummary({ profile }: { profile: Profile }) {
  const { t, i18n } = useTranslation();
  const { num } = useFormat();
  const update = useUpdateProfile();
  const today = localToday(profile.fuso_horario);
  const cws = weekStart(today);
  const prev = addDays(cws, -7);
  const created = profile.criado_em.slice(0, 10);
  const due = profile.onboarded && (profile.ultima_semana_vista ?? "") < cws;
  const show = due && created < cws;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!due) return;
    if (show) setOpen(true);
    else update.mutate({ ultima_semana_vista: cws });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due, show, cws]);

  const { data: days = [] } = usePeriodDays(show ? prev : undefined, show ? addDays(prev, 6) : undefined);
  const { data: comps = [] } = useCompletionsRange(show ? prev : undefined, show ? addDays(prev, 6) : undefined);
  const { data: tasks = [] } = useTasks();
  // Ranking reward for the previous (Lisbon) week, granted by the server.
  const { data: reward } = useQuery({
    queryKey: ["weekly-reward", prev],
    enabled: show,
    queryFn: async () => {
      const { data } = await supabase.from("weekly_rewards").select("lugar, moedas, semana_inicio").order("semana_inicio", { ascending: false }).limit(1).maybeSingle();
      return data && data.semana_inicio >= addDays(prev, -1) ? data : null;
    },
  });

  useEffect(() => {
    if (open) fireConfetti(false);
  }, [open]);

  if (!show) return null;
  const weeklyMeta = tasks.filter((x) => x.ativa && x.tipo_periodo === "semanal").reduce((a, x) => a + x.meta_vezes, 0);
  const total = days.reduce((a, d) => a + d.due, 0) + weeklyMeta;
  const xp = days.reduce((a, d) => a + d.xp, 0);
  const met = days.filter((d) => d.cumprido).length;
  const best = [...days].sort((a, b) => b.xp - a.xp)[0];
  const names = weekdayNames(i18n.language, "long");
  const ratio = met / 7;
  const msg = ratio >= 0.7 ? "great" : ratio >= 0.3 ? "good" : "restart";

  function close() {
    setOpen(false);
    update.mutate({ ultima_semana_vista: cws });
  }

  const stats = [
    { icon: "✅", v: `${num(comps.length)}/${num(Math.max(total, comps.length))}`, k: "weekly.tasks" },
    { icon: "⚡", v: num(xp), k: "weekly.xp" },
    { icon: "🔥", v: `${num(met)}/7`, k: "weekly.days" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="rounded-xl border-border bg-card sm:max-w-md">
        <DialogHeader>
          <p className="text-sm uppercase tracking-[0.3em] text-accent">{t("weekly.kicker")}</p>
          <DialogTitle className="font-display text-3xl">{t("weekly.title")}</DialogTitle>
          <DialogDescription>{t(`weekly.messages.${msg}`)}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.k} className="rounded-lg bg-surface p-3 text-center">
              <p aria-hidden>{s.icon}</p>
              <p className="font-display text-xl font-semibold">{s.v}</p>
              <p className="text-[11px] text-muted-foreground">{t(s.k)}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="text-xs uppercase tracking-normal text-accent">⭐ {t("weekly.best")}</p>
          <p className="mt-1 font-semibold capitalize">
            {best && best.xp > 0
              ? t("weekly.bestText", { day: names[new Date(`${best.dia}T12:00:00Z`).getUTCDay()], xp: num(best.xp) })
              : t("weekly.noBest")}
          </p>
        </div>
        {reward && (
          <div className="rounded-lg border border-primary/40 bg-surface p-4">
            <p className="text-xs uppercase tracking-normal text-accent">🏆 {t("social.ranking.rewardTitle")}</p>
            <p className="mt-1 font-semibold">{t("social.ranking.reward", { place: reward.lugar, coins: reward.moedas })}</p>
          </div>
        )}
        {FEATURES.coachIA && profile.ia_consentimento && (
          <Link to="/coach" onClick={close} className="rounded-lg border border-border bg-surface p-4 text-sm font-semibold hover:bg-surface-raised">
            🧭 {t("coach.reviewLink")}
          </Link>
        )}
        <Button variant="neon" size="lg" onClick={close} autoFocus>{t("weekly.cta")}</Button>
      </DialogContent>
    </Dialog>
  );
}
