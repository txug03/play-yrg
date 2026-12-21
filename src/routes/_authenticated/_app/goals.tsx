import { FEATURES } from "@/config/features";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Pencil, Archive, ArchiveRestore, Sparkles } from "lucide-react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCategories,
  useCompletionsRange,
  useGoals,
  useMilestones,
  usePeriodDays,
  useProfile,
  useSetGoalArchived,
  useSetGoalValue,
  useTasks,
  useToggleMilestone,
  type DayStat,
  type Goal,
  type Milestone,
} from "@/hooks/use-game";
import { usePeriodTasks, type PeriodTaskView } from "@/hooks/use-period-tasks";
import { useFormat } from "@/hooks/use-format";
import { useRecurrenceText } from "@/hooks/use-recurrence";
import { addDays, addMonths, dayOfMonth, dowOf, localToday, monthEnd, monthStart, weekdayNames, weekStart } from "@/lib/game";
import { GoalCard, ProgressRing, useGoalInfo } from "@/components/game/GoalBits";
import { ProgressBar } from "@/components/game/XpBar";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { useCelebrate, fireConfetti } from "@/components/game/Celebrations";
import { cn } from "@/lib/utils";

type Search = { tab?: "week" | "month" | "goals" | undefined; goal?: string | undefined };

export const Route = createFileRoute("/_authenticated/_app/goals")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    tab: s["tab"] === "month" || s["tab"] === "goals" ? s["tab"] : s["tab"] === "week" ? "week" : undefined,
    goal: typeof s["goal"] === "string" ? s["goal"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: i18n.t("meta.goalsTitle") },
      { name: "description", content: i18n.t("meta.goalsDescription") },
      { property: "og:title", content: i18n.t("meta.goalsTitle") },
      { property: "og:description", content: i18n.t("meta.goalsDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GoalsPage,
});

const ORDER = [1, 2, 3, 4, 5, 6, 0];

function GoalsPage() {
  const { t } = useTranslation();
  const { tab = "week", goal } = Route.useSearch();
  const navigate = useNavigate({ from: "/goals" });
  const { data: profile } = useProfile();
  const today = profile ? localToday(profile.fuso_horario) : undefined;
  if (!profile || !today) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  return (
    <>
      <h1 className="mb-5 text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("goals.title")}</h1>
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Search["tab"] } })}>
        <TabsList className="mb-5 grid h-12 w-full grid-cols-3 rounded-xl bg-surface sm:w-96">
          {(["week", "month", "goals"] as const).map((k) => (
            <TabsTrigger key={k} value={k} className="h-10 rounded-lg font-semibold data-[state=active]:bg-surface-raised data-[state=active]:text-accent">
              {t(`goals.tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="week"><WeekTab today={today} /></TabsContent>
        <TabsContent value="month"><MonthTab today={today} /></TabsContent>
        <TabsContent value="goals">
          <GoalsTab today={today} selected={goal} onSelect={(id) => navigate({ search: { tab: "goals", goal: id } })} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function PeriodNav({ label, onPrev, onNext, canNext }: { label: string; onPrev: () => void; onNext: () => void; canNext: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-card p-2">
      <Button size="icon" variant="ghost" onClick={onPrev} aria-label={t("goals.prev")}><ChevronLeft /></Button>
      <span className="font-display font-semibold capitalize">{label}</span>
      <Button size="icon" variant="ghost" onClick={onNext} disabled={!canNext} aria-label={t("goals.next")}><ChevronRight /></Button>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xl" aria-hidden>{icon}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function PeriodTaskList({ title, items, empty }: { title: string; items: PeriodTaskView[]; empty: string }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const rec = useRecurrenceText();
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {items.map(({ task, status }) => (
            <li key={task.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{status.reached && "✅ "}{task.titulo}</span>
                <span className="font-display font-semibold text-accent">{num(status.done)}/{num(status.total)}</span>
              </div>
              <ProgressBar value={status.total ? (status.done / status.total) * 100 : 0} label={task.titulo} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {rec(task)}
                {status.missed > 0 && <span className="ml-2 text-destructive">· {t("tasks.missedCount", { count: status.missed })}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type DayState = "met" | "missed" | "free" | "future" | "today";
function dayState(d: DayStat, today: string): DayState {
  if (d.dia > today) return "future";
  if (d.due === 0) return "free";
  if (d.cumprido) return "met";
  return d.dia === today ? "today" : "missed";
}

function WeekTab({ today }: { today: string }) {
  const { t, i18n: i } = useTranslation();
  const { num } = useFormat();
  const [ws, setWs] = useState(weekStart(today));
  const we = addDays(ws, 6);
  const { data: days = [] } = usePeriodDays(ws, we);
  const { weekly } = usePeriodTasks(today, ws);
  const names = weekdayNames(i.language, "short");
  const fmt = new Intl.DateTimeFormat(i.language, { day: "numeric", month: "short", timeZone: "UTC" });
  const f = (iso: string) => fmt.format(new Date(`${iso}T12:00:00Z`));

  const past = days.filter((d) => d.dia <= today);
  const dueSum = past.reduce((a, d) => a + d.due, 0) + weekly.reduce((a, w) => a + w.status.total, 0);
  const doneSum = past.reduce((a, d) => a + Math.min(d.done, d.due), 0) + weekly.reduce((a, w) => a + Math.min(w.status.done, w.status.total), 0);
  const xp = days.reduce((a, d) => a + d.xp, 0);
  const met = days.filter((d) => d.cumprido).length;
  const dailyDue = past.reduce((a, d) => a + d.due, 0);
  const dailyDone = past.reduce((a, d) => a + Math.min(d.done, d.due), 0);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <PeriodNav label={`${f(ws)} – ${f(we)}`} onPrev={() => setWs(addDays(ws, -7))} onNext={() => setWs(addDays(ws, 7))} canNext={ws < weekStart(today)} />
        <section className="flex flex-col items-center gap-5 rounded-xl border border-border bg-card p-5 sm:flex-row">
          <ProgressRing value={dueSum ? (doneSum / dueSum) * 100 : 0} size={140} label={t("goals.week.ring")}>
            <div>
              <p className="font-display text-3xl font-semibold">{num(doneSum)}<span className="text-lg text-muted-foreground">/{num(dueSum)}</span></p>
              <p className="text-xs text-muted-foreground">{t("goals.week.ring")}</p>
            </div>
          </ProgressRing>
          <div className="grid w-full flex-1 grid-cols-7 gap-1.5">
            {ORDER.map((dow, idx) => {
              const d = days[idx];
              const st = d ? dayState(d, today) : "future";
              return (
                <div key={dow} className="flex flex-col items-center gap-1">
                  <span className="text-[11px] capitalize text-muted-foreground">{names[dow]}</span>
                  <span title={t(`goals.status.${st}`)} aria-label={`${names[dow]}: ${t(`goals.status.${st}`)}`}
                    className={cn("grid h-9 w-9 place-items-center rounded-full border text-sm",
                      st === "met" && "border-transparent bg-accent text-primary-foreground ",
                      st === "missed" && "border-destructive/60 text-destructive",
                      st === "free" && "border-dashed border-border text-muted-foreground",
                      st === "future" && "border-border/50 text-muted-foreground/50",
                      st === "today" && "border-accent text-accent")}>
                    {st === "met" ? "✓" : st === "missed" ? "✕" : st === "free" ? "~" : d ? dayOfMonth(d.dia) : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
        <div className="grid grid-cols-2 gap-3">
          <Stat icon="⚡" value={num(xp)} label={t("goals.week.xp")} />
          <Stat icon="🔥" value={`${num(met)}/7`} label={t("goals.week.daysMet")} />
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {(["met", "missed", "free", "future"] as const).map((s) => <span key={s}>{s === "met" ? "✓" : s === "missed" ? "✕" : s === "free" ? "~" : "·"} {t(`goals.status.${s}`)}</span>)}
        </div>
      </div>
      <div className="space-y-4">
        <PeriodTaskList title={t("goals.week.weeklyTasks")} items={weekly} empty={t("goals.week.noWeekly")} />
        <section className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-display text-lg font-semibold">{t("goals.week.dailySummary")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("goals.week.dailyLine", { done: num(dailyDone), due: num(dailyDue) })}</p>
          <ProgressBar value={dailyDue ? (dailyDone / dailyDue) * 100 : 0} label={t("goals.week.dailySummary")} className="mt-3 h-2" />
        </section>
      </div>
    </div>
  );
}

function heat(d: DayStat, today: string) {
  if (d.dia > today || d.due === 0) return "none";
  const p = d.done / d.due;
  if (p >= 1) return "perfect";
  if (p >= 0.7) return "high";
  if (p >= 0.4) return "mid";
  return "low";
}
const HEAT: Record<string, string> = {
  none: "bg-surface text-muted-foreground",
  low: "bg-primary/20",
  mid: "bg-primary/45",
  high: "bg-primary/75 text-primary-foreground",
  perfect: "bg-accent text-primary-foreground ",
};

function MonthTab({ today }: { today: string }) {
  const { t, i18n: i } = useTranslation();
  const { num } = useFormat();
  const [ms, setMs] = useState(monthStart(today));
  const me = monthEnd(ms);
  const { data: days = [] } = usePeriodDays(ms, me);
  const { data: comps = [] } = useCompletionsRange(ms, me);
  const { monthly } = usePeriodTasks(today, ms);
  const names = weekdayNames(i.language, "short");
  const label = new Intl.DateTimeFormat(i.language, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ms}T12:00:00Z`));
  const lead = (dowOf(ms) + 6) % 7;
  const xp = days.reduce((a, d) => a + d.xp, 0);
  const best = useMemo(() => {
    let run = 0, max = 0;
    for (const d of days) {
      if (d.dia > today || d.due === 0) continue;
      run = d.cumprido ? run + 1 : 0;
      max = Math.max(max, run);
    }
    return max;
  }, [days, today]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <PeriodNav label={label} onPrev={() => setMs(addMonths(ms, -1))} onNext={() => setMs(addMonths(ms, 1))} canNext={ms < monthStart(today)} />
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {ORDER.map((d) => <span key={d} className="text-[11px] capitalize text-muted-foreground">{names[d]}</span>)}
            {Array.from({ length: lead }, (_, k) => <span key={`b${k}`} />)}
            {days.map((d) => {
              const h = heat(d, today);
              return (
                <span key={d.dia} title={`${d.done}/${d.due}`}
                  className={cn("grid aspect-square place-items-center rounded-lg text-xs font-semibold", HEAT[h], d.dia === today && "ring-2 ring-accent")}>
                  {dayOfMonth(d.dia)}
                </span>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            {(["none", "low", "mid", "high", "perfect"] as const).map((h) => (
              <span key={h} className="flex items-center gap-1.5"><span className={cn("h-3 w-3 rounded", HEAT[h])} />{t(`goals.month.legend.${h}`)}</span>
            ))}
          </div>
        </section>
        <div className="grid grid-cols-3 gap-3">
          <Stat icon="⚡" value={num(xp)} label={t("goals.month.xp")} />
          <Stat icon="🔥" value={num(best)} label={t("goals.month.bestStreak")} />
          <Stat icon="✅" value={num(comps.length)} label={t("goals.month.completed")} />
        </div>
      </div>
      <PeriodTaskList title={t("goals.month.monthlyTasks")} items={monthly} empty={t("goals.month.noMonthly")} />
    </div>
  );
}

function GoalsTab({ today, selected, onSelect }: { today: string; selected?: string | undefined; onSelect: (id: string | undefined) => void }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<Goal["estado"]>("ativo");
  const { data: goals = [] } = useGoals();
  const { data: milestones = [] } = useMilestones();
  const { data: categories = [] } = useCategories();
  const { openNewGoal } = useTaskDialog();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const list = goals.filter((g) => g.estado === filter).sort((a, b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));
  const current = goals.find((g) => g.id === selected);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["ativo", "concluido", "arquivado"] as const).map((f) => (
            <Button key={f} size="sm" variant="chip" data-active={filter === f} onClick={() => setFilter(f)}>{t(`goals.filters.${f}`)}</Button>
          ))}
          <Button size="sm" variant="neon" className="ml-auto" onClick={openNewGoal}>{t("goals.new")}</Button>
        </div>
        {list.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
            <p className="text-4xl" aria-hidden>🎯</p>
            <p className="mt-2 text-muted-foreground">{t(`goals.empty.${filter}`)}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((g) => (
              <li key={g.id}>
                <GoalCard goal={g} milestones={milestones} category={g.category_id ? catById.get(g.category_id) : undefined}
                  today={today} active={g.id === selected} onClick={() => onSelect(g.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-8">
          {current ? <GoalDetail goal={current} milestones={milestones} today={today} onBack={() => onSelect(undefined)} /> : (
            <div className="grid h-64 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">{t("goals.selectHint")}</div>
          )}
        </div>
      </div>
      {current && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-background p-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)] lg:hidden">
          <GoalDetail goal={current} milestones={milestones} today={today} onBack={() => onSelect(undefined)} />
        </div>
      )}
    </div>
  );
}

function GoalDetail({ goal, milestones, today, onBack }: { goal: Goal; milestones: Milestone[]; today: string; onBack: () => void }) {
  const { t, i18n: i } = useTranslation();
  const { num } = useFormat();
  const { mine, progress, left, warn } = useGoalInfo(goal, milestones, today);
  const { data: tasks = [] } = useTasks();
  const { data: categories = [] } = useCategories();
  const linked = tasks.filter((x) => x.goal_id === goal.id);
  const ids = linked.map((x) => x.id);
  const { data: counts = {} } = useQuery({
    queryKey: ["completions", "linked", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("task_completions").select("task_id").in("task_id", ids);
      if (error) throw error;
      return data.reduce<Record<string, number>>((a, r) => ({ ...a, [r.task_id]: (a[r.task_id] ?? 0) + 1 }), {});
    },
  });
  const toggle = useToggleMilestone();
  const setValue = useSetGoalValue();
  const archive = useSetGoalArchived();
  const celebrate = useCelebrate();
  const { openEditGoal } = useTaskDialog();
  const [val, setVal] = useState(String(goal.valor_atual));
  const cat = categories.find((c) => c.id === goal.category_id);
  const active = goal.estado === "ativo";
  const dfmt = new Intl.DateTimeFormat(i.language, { day: "numeric", month: "long", year: "numeric" });

  async function onToggle(m: Milestone) {
    try {
      const r = await toggle.mutateAsync(m.id);
      if (r.completed && r.xp_gained) {
        toast.success(t("today.xpGain", { xp: r.xp_gained }));
        if (!r.goal_completed) fireConfetti(false);
      }
      celebrate(r, goal.titulo);
    } catch {
      toast.error(t("errors.generic"));
    }
  }
  async function onValue() {
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    try {
      const r = await setValue.mutateAsync({ id: goal.id, valor: n });
      toast.success(t("goals.detail.valueSaved"));
      celebrate(r, goal.titulo);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  return (
    <article className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Button size="icon" variant="ghost" onClick={onBack} aria-label={t("common.back")} className="lg:hidden"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl font-semibold">{goal.titulo}</h2>
          <p className="text-xs text-muted-foreground">
            {cat && `${cat.emoji} ${cat.nome} · `}{t(`goals.sizes.${goal.tamanho}`)} · {num(goal.xp_total)} XP
          </p>
        </div>
      </div>
      {goal.descricao && <p className="text-sm text-muted-foreground">{goal.descricao}</p>}

      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span>{t("goals.progress")}</span>
          <span className="font-display font-semibold text-accent">{num(Math.round(progress))}%</span>
        </div>
        <ProgressBar value={progress} label={t("goals.progress")} />
        <p className={cn("mt-2 text-xs", warn ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {goal.estado === "concluido" && goal.concluido_em
            ? `🏆 ${t("goals.detail.completedOn", { date: dfmt.format(new Date(goal.concluido_em)) })}`
            : goal.prazo
              ? `⏳ ${dfmt.format(new Date(`${goal.prazo}T12:00:00Z`))} · ${left !== null && left < 0 ? t("goals.overdue") : t("goals.daysLeft", { count: left ?? 0 })}`
              : t("goals.noDeadline")}
        </p>
        {warn && <p className="mt-1 text-xs font-semibold text-destructive">⚠️ {t("goals.warning")}</p>}
      </div>

      {goal.modo_progresso === "numerico" && (
        <div className="space-y-2 rounded-lg bg-surface p-4">
          <p className="text-sm font-medium">{t("goals.detail.value")}</p>
          <p className="font-display text-2xl font-semibold">{num(Number(goal.valor_atual))} / {num(Number(goal.valor_alvo ?? 0))} <span className="text-base text-muted-foreground">{goal.unidade}</span></p>
          {active && (
            <div className="flex gap-2">
              <Input type="number" step="any" min={0} value={val} onChange={(e) => setVal(e.target.value)} className="h-11 rounded-xl" aria-label={t("goals.detail.value")} />
              <Button variant="neon" onClick={onValue} disabled={setValue.isPending}>{t("goals.detail.update")}</Button>
            </div>
          )}
        </div>
      )}

      <section className="space-y-2">
        <h3 className="font-display font-semibold">{t("goals.detail.milestones")}</h3>
        {mine.length === 0 ? <p className="text-sm text-muted-foreground">{t("goals.detail.noMilestones")}</p> : (
          <ul className="space-y-2">
            {mine.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
                <button type="button" onClick={() => onToggle(m)} disabled={!active || toggle.isPending} aria-pressed={m.concluido}
                  aria-label={m.titulo}
                  className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-lg border-2 border-input transition-all hover:border-accent disabled:cursor-not-allowed",
                    m.concluido && "animate-pop border-transparent bg-accent ")}>
                  {m.concluido && <Check className="size-5 text-primary-foreground" strokeWidth={3} />}
                </button>
                <span className={cn("flex-1 text-sm font-medium", m.concluido && "text-muted-foreground line-through")}>{m.titulo}</span>
                <span className="font-display text-xs text-accent">+{num(m.xp)} XP</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-display font-semibold">{t("goals.detail.linkedTasks")}</h3>
        {linked.length === 0 ? <p className="text-sm text-muted-foreground">{t("goals.detail.noLinked")}</p> : (
          <ul className="space-y-1.5 text-sm">
            {linked.map((x) => (
              <li key={x.id} className="flex justify-between rounded-lg bg-surface px-3 py-2">
                <span className="truncate">{x.titulo}</span>
                <span className="text-muted-foreground">{t("goals.detail.timesDone", { count: counts[x.id] ?? 0 })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-2 pt-2">
        {active && <Button variant="outline" onClick={() => openEditGoal(goal)}><Pencil /> {t("goals.detail.edit")}</Button>}
        {active && FEATURES.coachIA && (
          <Button asChild variant="outline">
            <Link to="/coach" search={{ goal: goal.titulo }}><Sparkles /> {t("coach.suggestCta")}</Link>
          </Button>
        )}
        <Button variant="ghost" onClick={() => archive.mutate({ id: goal.id, archived: goal.estado !== "arquivado" })}>
          {goal.estado === "arquivado" ? <><ArchiveRestore /> {t("goals.detail.unarchive")}</> : <><Archive /> {t("goals.detail.archive")}</>}
        </Button>
      </div>
    </article>
  );
}
