import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Snowflake } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import type { Category, Profile, Task, ToggleResult } from "@/hooks/use-game";
import type { PeriodTaskView } from "@/hooks/use-period-tasks";
import { useFormat } from "@/hooks/use-format";
import { levelProgress, MAX_FREEZES, PERFECT_DAY_BONUS } from "@/lib/game";
import { chestWidgetState } from "@/lib/notify-rules";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/config/features";
import { BossCard } from "@/components/progression/Boss";
import { TodayInstallInvite } from "@/components/pwa/Install";
import { NotificationsNudge } from "@/components/pwa/Notifications";
import { PreviewSampleTask } from "@/components/cosmetics/PreviewBar";
import { useCelebrationBusy } from "./Celebrations";
import { AvatarFrame, ComebackCard, FreezeCard, FreezeNotice, useDailyChest } from "./Economy";
import { LevelCard } from "./LevelCard";
import { ComebackCoachLink, EmptyMissions, FocusGoal, MissionList, PeriodSection } from "./TodayBits";
import { ProgressBar } from "./XpBar";

export type TodayViewProps = {
  profile: Profile;
  tz: string;
  today: string;
  hasTasks: boolean;
  todays: Task[];
  doneIds: Set<string>;
  /** Missions that count today (daily + one-offs scheduled for today) and how many are done. */
  total: number;
  doneTotal: number;
  /** "Scheduled for today" and "Overdue" sections. */
  oneOff: ReactNode;
  catById: Map<string, Category>;
  weekItems: PeriodTaskView[];
  weekAll: number;
  monthItems: PeriodTaskView[];
  monthAll: number;
  onToggle: (id: string) => Promise<ToggleResult | undefined>;
  onEdit: (t: Task) => void;
  onNew: () => void;
};

/** Phone-only layout of Today. Same data and actions as the tablet/desktop layout, different order. */
export function TodayMobile(p: TodayViewProps) {
  const { t } = useTranslation();
  const { num, longDate } = useFormat();
  const { profile, todays, total, doneTotal } = p;

  return (
    <div className="space-y-5 pb-16">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground first-letter:uppercase">{longDate(p.tz)}</p>
          <h1 className="text-[22px] font-semibold">{t("today.title")}</h1>
        </div>
        <Link to="/profile" aria-label={t("nav.profile")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full">
          <AvatarFrame profile={profile} className="h-10 w-10 rounded-full text-xl" />
        </Link>
      </header>

      <StatusLine profile={profile} />

      <ComebackCard profile={profile} />
      {profile.streak_atual === 0 && profile.streak_recorde > 0 && FEATURES.coachIA && <ComebackCoachLink />}

      <section className="space-y-3" aria-labelledby="missions-title">
        <FreezeNotice profile={profile} />
        <PreviewSampleTask />
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="missions-title" className="font-display text-base font-semibold">{t("today.missions")}</h2>
            <span className="text-sm font-semibold tabular-nums text-accent">
              {t("today.progress", { done: num(doneTotal), total: num(total) })}
            </span>
          </div>
          <ProgressBar className="mt-2" value={total ? (doneTotal / total) * 100 : 0} label={t("today.progressLabel")} />
          <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
            {total > 0 && doneTotal === total
              ? t("today.perfectDone")
              : t("today.perfectHint", { xp: PERFECT_DAY_BONUS, min: profile.minimo_streak })}
          </p>
        </div>
        {todays.length > 0 ? (
          <MissionList items={todays} catById={p.catById} doneIds={p.doneIds} onToggle={p.onToggle} onEdit={p.onEdit} />
        ) : (
          total === 0 && <EmptyMissions compact hasTasks={p.hasTasks} onNew={p.onNew} />
        )}
      </section>

      {p.oneOff}

      <PeriodSection compact title={t("today.thisWeek")} items={p.weekItems} all={p.weekAll} emptyText={t("today.allWeekDone")}
        noneText={t("today.nothingWeek")} catById={p.catById} onToggle={p.onToggle} onEdit={p.onEdit} period="week" />
      <PeriodSection compact title={t("today.thisMonth")} items={p.monthItems} all={p.monthAll} emptyText={t("today.allMonthDone")}
        noneText={t("today.nothingMonth")} catById={p.catById} onToggle={p.onToggle} onEdit={p.onEdit} period="month" />

      <section className="space-y-2" aria-labelledby="today-goals-title">
        <h2 id="today-goals-title" className="font-display text-base font-semibold">{t("nav.goals")}</h2>
        <FocusGoal compact today={p.today} />
      </section>

      {FEATURES.bossSemanal && <BossCard />}

      <div className="space-y-3 empty:hidden">
        <TodayInstallInvite compact />
        <NotificationsNudge compact />
      </div>

      <ChestWidget profile={profile} due={total} done={doneTotal} />
    </div>
  );
}

/** One discreet line (level, XP, streak, freezes); the sheet holds every detail of the cards it replaces. */
function StatusLine({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const [open, setOpen] = useState(false);
  const { level, current, needed } = levelProgress(profile.xp_total);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={t("today.statusLabel", { level: num(level), streak: num(profile.streak_atual), freezes: num(profile.congelamentos) })}
        className="flex min-h-11 w-full items-center gap-3 rounded-lg text-sm tabular-nums"
      >
        <span className="shrink-0 font-display font-semibold">{t("today.lvShort", { level: num(level) })}</span>
        <ProgressBar value={(current / needed) * 100} label={t("level.xpBar")} className="min-w-0 flex-1" />
        <span className="shrink-0"><span aria-hidden>🔥</span> {num(profile.streak_atual)}</span>
        <span className="inline-flex shrink-0 items-center gap-1">
          <Snowflake className="size-3.5 text-accent" aria-hidden /> {num(profile.congelamentos)}
        </span>
      </button>
      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[88dvh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{t("today.statusTitle")}</DrawerTitle>
            <DrawerDescription>{t("today.statusText")}</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-3 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <LevelCard profile={profile} />
            <FreezeCard profile={profile} />
            {profile.congelamentos < MAX_FREEZES && <p className="px-1 text-xs text-muted-foreground">{t("freeze.info")}</p>}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

const READY_SEEN_KEY = "yrg-chest-ready-seen";

/** Phone-only daily chest: a small widget above the "+" button. Rules and the open flow come from useDailyChest. */
function ChestWidget({ profile, due, done }: { profile: Profile; due: number; done: number }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const c = useDailyChest(profile, due);
  const busy = useCelebrationBusy();
  const [sheet, setSheet] = useState<"info" | "ready" | null>(null);
  const [queued, setQueued] = useState(false);
  const state = chestWidgetState({ loaded: c.loaded, opened: !!c.chest, met: c.cumprido, done });
  const ready = state === "ready";
  const wasReady = useRef<boolean | null>(null);

  // Queue the "ready" pop-up only at the moment the day is met, once per day, never on load.
  useEffect(() => {
    if (!c.loaded) return;
    if (wasReady.current === false && ready) {
      const day = `${profile.id}:${new Date().toDateString()}`;
      if (sessionStorage.getItem(READY_SEEN_KEY) !== day) {
        sessionStorage.setItem(READY_SEEN_KEY, day);
        setQueued(true);
      }
    }
    wasReady.current = ready;
  }, [c.loaded, ready, profile.id]);

  // Level-up and goal celebrations go first; the chest pop-up waits for them to close.
  useEffect(() => {
    if (!queued) return;
    if (!ready) { setQueued(false); return; }
    if (busy) return;
    const id = window.setTimeout(() => { setQueued(false); setSheet("ready"); }, 500);
    return () => { window.clearTimeout(id); };
  }, [queued, ready, busy]);

  useEffect(() => {
    if (state === "hidden") setSheet(null);
  }, [state]);

  async function open() {
    const r = await c.onOpen();
    if (r) toast.success(r.already ? t("chest.opened", { n: num(r.moedas) }) : t("chest.won", { n: num(r.moedas) }));
    setSheet(null);
  }

  const shown = Math.min(done, c.need);
  const pct = c.need ? Math.min(100, (done / c.need) * 100) : 0;

  return (
    <>
      {state !== "hidden" && (
        <button
          type="button"
          onClick={ready ? open : () => setSheet("info")}
          disabled={c.open.isPending}
          aria-label={ready ? t("chest.open") : t("chest.widgetLabel", { done: num(shown), need: num(c.need) })}
          className={cn(
            "fixed bottom-[calc(env(safe-area-inset-bottom)+10rem)] right-5 z-30 flex min-h-11 w-16 flex-col items-center gap-1 rounded-xl border bg-card px-2 py-2 shadow-sm",
            "animate-in fade-in slide-in-from-right-4 duration-300 md:hidden",
            ready ? "border-accent" : "border-border",
          )}
        >
          <span aria-hidden className={cn("text-2xl leading-none", ready && "animate-chest")}>🎁</span>
          {ready ? (
            <span className="text-center text-[11px] font-semibold leading-tight">{c.open.isPending ? t("chest.opening") : t("chest.open")}</span>
          ) : (
            <>
              <ProgressBar value={pct} label={t("chest.title")} />
              <span className="text-[11px] font-semibold leading-none tabular-nums">{t("chest.count", { done: num(shown), need: num(c.need) })}</span>
            </>
          )}
        </button>
      )}
      <Drawer open={sheet !== null} onOpenChange={(o) => { if (!o) setSheet(null); }} shouldScaleBackground={false}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>{sheet === "ready" ? t("chest.ready") : t("chest.title")}</DrawerTitle>
            <DrawerDescription>{sheet === "ready" ? t("chest.readyText") : t("chest.need", { count: c.need })}</DrawerDescription>
          </DrawerHeader>
          {sheet === "ready" ? (
            <DrawerFooter className="pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <Button variant="neon" onClick={open} disabled={c.open.isPending}>
                {c.open.isPending ? t("chest.opening") : t("chest.openNow")}
              </Button>
              <Button variant="ghost" onClick={() => setSheet(null)}>{t("chest.later")}</Button>
            </DrawerFooter>
          ) : (
            <div className="space-y-2 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <ProgressBar value={pct} label={t("chest.title")} className="h-2" />
              <p className="text-sm text-muted-foreground">{t("chest.progress", { done: num(shown), need: num(c.need) })}</p>
              <p className="text-xs text-muted-foreground">{t("chest.odds")}</p>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}
