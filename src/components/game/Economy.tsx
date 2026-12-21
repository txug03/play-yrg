import { FEATURES } from "@/config/features";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Snowflake } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  equippedOf,
  useChest,
  useCoinHistory,
  useComeback,
  useCompleteComebackMission,
  useOpenChest,
  useRenameComebackMission,
  useStartComeback,
  useTasks,
  useTodaySummary,
  useUseFreeze,
  type Profile,
} from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { AvatarFrame as CosmeticAvatar } from "@/components/cosmetics/AvatarFrame";
import { COMEBACK_REWARD, MAX_FREEZES, localToday, nextMonthStart, titleKey } from "@/lib/game";
import { fireConfetti, useCelebrate } from "./Celebrations";
import { ProgressBar } from "./XpBar";
import { cn } from "@/lib/utils";

/** Maps a server error message to a translated, user-friendly text. */
export function economyError(t: (k: string) => string, e: unknown) {
  const msg = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? "");
  if (msg.includes("insufficient coins")) return t("shop.errInsufficient");
  if (msg.includes("already owned")) return t("shop.errOwned");
  if (msg.includes("level required")) return t("shop.errLevel");
  if (msg.includes("coins spent")) return t("errors.coinsSpent");
  if (msg.includes("no freezes")) return t("freeze.none");
  if (msg.includes("nothing to protect")) return t("freeze.error");
  if (msg.includes("task not completed")) return t("comeback.taskNotDone");
  return t("errors.generic");
}

export function CoinBadge({ amount, className }: { amount: number; className?: string }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 font-display font-semibold text-foreground", className)}
      aria-label={`${num(amount)} ${t("coins.label")}`}
    >
      {t("coins.short", { n: num(amount) })}
    </span>
  );
}

export function AvatarFrame({ profile, className }: { profile: Profile; className?: string }) {
  return <CosmeticAvatar avatar={profile.avatar} frame={equippedOf(profile).moldura} className={className} />;
}

/** Translated title: equipped special title, otherwise the level title. */
export function useDisplayTitle(profile: Profile | undefined, level: number) {
  const { t } = useTranslation();
  const special = equippedOf(profile).titulo;
  return special ? t(`shop.items.${special}.name`) : t(titleKey(level));
}

let audioCtx: AudioContext | null = null;
export function playCheckSound(sound: string | undefined) {
  if (!sound || typeof window === "undefined") return;
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    const notes = sound === "sound_arcade" ? [660, 990] : [880, 1320];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = sound === "sound_arcade" ? "square" : "sine";
      o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.26);
    });
  } catch {
    /* audio unavailable */
  }
}

export const EFFECT_EMOJI: Record<string, string> = { effect_stars: "✨", effect_hearts: "💖", effect_fire: "🔥" };

// ---------- Daily chest ----------
/** Chest state and open flow shared by the card and the phone widget. */
export function useDailyChest(profile: Profile, due: number) {
  const { t } = useTranslation();
  const today = localToday(profile.fuso_horario);
  const chestQ = useChest(today);
  const summaryQ = useTodaySummary(today);
  const chest = chestQ.data;
  const cumprido = summaryQ.data ?? false;
  const open = useOpenChest();
  const [won, setWon] = useState<number | null>(null);
  const need = Math.ceil((due * profile.minimo_streak) / 100);

  async function onOpen() {
    try {
      const r = await open.mutateAsync();
      setWon(r.moedas);
      if (!r.already) fireConfetti();
      return r;
    } catch (e) {
      toast.error(economyError(t, e));
      return undefined;
    }
  }
  return { chest, cumprido, loaded: chestQ.isSuccess && summaryQ.isSuccess, open, won, need, onOpen };
}

export function DailyChest({ profile, due, done }: { profile: Profile; due: number; done: number }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { chest, cumprido, open, won, need, onOpen } = useDailyChest(profile, due);

  return (
    <section aria-labelledby="chest-title" className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className={cn("text-4xl", cumprido && !chest && "animate-chest")}>
          {chest ? "🪙" : cumprido ? "🎁" : "🔒"}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="chest-title" className="font-display font-semibold">{t("chest.title")}</h2>
          {chest ? (
            <p className="text-sm text-foreground" role="status">
              {won !== null ? t("chest.won", { n: num(won) }) : t("chest.opened", { n: num(chest.moedas) })}
            </p>
          ) : due === 0 ? (
            <p className="text-sm text-muted-foreground">{t("chest.noTasks")}</p>
          ) : cumprido ? (
            <p className="text-xs text-muted-foreground">{t("chest.odds")}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{t("chest.locked")}</p>
          )}
        </div>
      </div>
      {!chest && due > 0 && !cumprido && (
        <div className="mt-3">
          <ProgressBar value={need ? Math.min(100, (done / need) * 100) : 0} label={t("chest.title")} className="h-2" />
          <p className="mt-1 text-xs text-muted-foreground">{t("chest.progress", { done: num(Math.min(done, need)), need: num(need) })}</p>
        </div>
      )}
      {!chest && cumprido && (
        <Button variant="neon" className="mt-3 w-full" onClick={onOpen} disabled={open.isPending}>
          {open.isPending ? t("chest.opening") : t("chest.open")}
        </Button>
      )}
      {chest && <p className="mt-2 text-xs text-muted-foreground">{t("chest.balance", { n: num(profile.moedas) })}</p>}
    </section>
  );
}

// ---------- Streak freeze ----------
/** Freeze state and the use action shared by the card and the phone notice. */
function useFreezeAction(profile: Profile) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const use = useUseFreeze();
  const [confirm, setConfirm] = useState(false);
  const canProtect = !!profile.freeze_dia && profile.freeze_streak > 0;

  async function onUse() {
    try {
      const r = await use.mutateAsync();
      toast.success(t("freeze.used", { streak: num(r.streak) }));
    } catch (e) {
      toast.error(economyError(t, e));
    } finally {
      setConfirm(false);
    }
  }
  return { use, confirm, setConfirm, canProtect, onUse };
}

function FreezeConfirm({ profile, fz }: { profile: Profile; fz: ReturnType<typeof useFreezeAction> }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  return (
    <AlertDialog open={fz.confirm} onOpenChange={fz.setConfirm}>
      <AlertDialogContent className="rounded-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("freeze.confirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("freeze.confirmText", { n: num(profile.freeze_streak) })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={fz.onUse}>{t("freeze.confirm")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Phone only: one discreet line while a missed day can still be protected. */
export function FreezeNotice({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const fz = useFreezeAction(profile);
  if (!fz.canProtect || profile.congelamentos <= 0) return null;
  return (
    <div role="status" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-accent/60 py-1 pl-3 pr-1 text-sm">
      <Snowflake className="size-4 text-accent" aria-hidden />
      <p className="min-w-0">{t("freeze.noticeShort", { n: num(profile.freeze_streak) })}</p>
      <Button size="sm" variant="outline" className="h-11 shrink-0" onClick={() => fz.setConfirm(true)} disabled={fz.use.isPending}>
        {t("freeze.protect")}
      </Button>
      <FreezeConfirm profile={profile} fz={fz} />
    </div>
  );
}

export function FreezeCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num, lang } = useFormat();
  const fz = useFreezeAction(profile);
  const { use, setConfirm, canProtect } = fz;
  const today = localToday(profile.fuso_horario);
  const refill = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${nextMonthStart(today)}T12:00:00Z`),
  );

  return (
    <section aria-labelledby="freeze-title" className={cn("rounded-lg border bg-card p-4", canProtect ? "border-accent" : "border-border")}>
      <div className="flex items-center gap-3">
        <Snowflake className="size-6 text-accent" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="freeze-title" className="font-display font-semibold">{t("freeze.title")}</h2>
          <p className="text-xs text-muted-foreground">
            {profile.congelamentos < MAX_FREEZES ? t("freeze.refill", { date: refill }) : t("freeze.info")}
          </p>
        </div>
        <span className="font-display text-lg font-semibold text-accent">
          {t("freeze.available", { n: num(profile.congelamentos), max: num(MAX_FREEZES) })}
        </span>
      </div>
      {canProtect && (
        <div className="mt-3 space-y-2">
          <p className="text-sm">{t("freeze.canProtect", { n: num(profile.freeze_streak) })}</p>
          {profile.congelamentos > 0 ? (
            <Button variant="neon" className="w-full" onClick={() => setConfirm(true)} disabled={use.isPending}>
              <Snowflake /> {t("freeze.use")}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">{t("freeze.none")}</p>
          )}
        </div>
      )}
      <FreezeConfirm profile={profile} fz={fz} />
    </section>
  );
}

// ---------- Comeback mode ----------
export function ComebackCard({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: cb, isLoading } = useComeback();
  const { data: tasks = [] } = useTasks();
  const start = useStartComeback();
  const complete = useCompleteComebackMission();
  const rename = useRenameComebackMission();
  const celebrate = useCelebrate();
  const [editing, setEditing] = useState<{ id: string; v: string } | null>(null);

  if (isLoading) return null;
  if (!cb && (profile.streak_atual > 0 || profile.streak_recorde === 0 || profile.freeze_dia)) return null;

  const label = (titulo: string) => (titulo.startsWith("comeback.") ? t(titulo) : titulo);

  async function onComplete(id: string) {
    try {
      const r = await complete.mutateAsync(id);
      if (r.cycle_done) {
        fireConfetti(true);
        toast.success(t("comeback.done", { xp: num(r.xp), coins: num(r.coins) }));
        celebrate(r);
      } else toast.success(t("comeback.missionDone"));
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }

  if (!cb) {
    return (
      <section className="rounded-lg border border-accent/60 bg-card p-4">
        <p className="text-xs uppercase tracking-normal text-accent">🌱 {t("comeback.title")}</p>
        <p className="mt-1 font-semibold">{t("comeback.intro")}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t("comeback.reward", { xp: COMEBACK_REWARD.xp, coins: COMEBACK_REWARD.coins })}</p>
        <Button
          variant="neon"
          className="mt-3 w-full"
          disabled={start.isPending}
          onClick={() => start.mutate(undefined, { onError: (e) => toast.error(economyError(t, e)) })}
        >
          {t("comeback.start")}
        </Button>
      </section>
    );
  }

  const done = cb.missions.filter((m) => m.concluida_em).length;
  return (
    <section aria-labelledby="comeback-title" className="rounded-lg border border-accent/60 bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 id="comeback-title" className="font-display font-semibold">🌱 {t("comeback.title")}</h2>
        <span className="font-display font-semibold text-accent">{t("comeback.progress", { done: num(done), total: num(cb.missions.length) })}</span>
      </div>
      <ProgressBar value={(done / Math.max(cb.missions.length, 1)) * 100} label={t("comeback.title")} className="mt-2 h-2" />
      <ul className="mt-3 space-y-2">
        {cb.missions.map((m) => {
          const linked = m.task_id ? tasks.find((x) => x.id === m.task_id) : undefined;
          return (
            <li key={m.id} className="flex items-center gap-2 rounded-xl bg-surface p-2">
              <span aria-hidden>{m.concluida_em ? "✅" : "▫️"}</span>
              {editing?.id === m.id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (editing.v.trim()) rename.mutate({ id: m.id, titulo: editing.v.trim() });
                    setEditing(null);
                  }}
                >
                  <Input value={editing.v} onChange={(e) => setEditing({ id: m.id, v: e.target.value })} maxLength={80} autoFocus className="h-8" />
                  <Button size="sm" type="submit">{t("common.save")}</Button>
                </form>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm", m.concluida_em && "text-muted-foreground line-through")}>{label(linked?.titulo ?? m.titulo)}</p>
                  {m.task_id && !m.concluida_em && <p className="text-xs text-muted-foreground">{t("comeback.linkedHint")}</p>}
                </div>
              )}
              {!m.concluida_em && editing?.id !== m.id && (
                <>
                  {!m.task_id && (
                    <Button size="sm" variant="ghost" onClick={() => setEditing({ id: m.id, v: label(m.titulo) })}>
                      {t("comeback.rename")}
                    </Button>
                  )}
                  <Button size="sm" variant="neon" disabled={complete.isPending} onClick={() => onComplete(m.id)}>
                    {t("comeback.complete")}
                  </Button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- Coin history ----------
export function CoinHistory() {
  const { t } = useTranslation();
  const { num, lang } = useFormat();
  const { data = [], isLoading } = useCoinHistory();
  if (isLoading) return <div className="h-32 animate-pulse rounded-lg bg-card" />;
  if (data.length === 0) return <p className="rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground">{t("coins.historyEmpty")}</p>;
  const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card">
      {data.map((tx) => (
        <li key={tx.id} className="flex items-center justify-between gap-3 p-3 text-sm">
          <div className="min-w-0">
            <p className="font-semibold">{t(tx.tipo === "boss" && !FEATURES.bossSemanal ? "coins.tx.bonus" : `coins.tx.${tx.tipo}`)}</p>
            <p className="text-xs text-muted-foreground">{fmt.format(new Date(tx.criado_em))}</p>
          </div>
          <span className={cn("font-display font-semibold", tx.quantidade > 0 ? "text-foreground" : "text-muted-foreground")}>
            {tx.quantidade > 0 ? "+" : ""}
            {num(tx.quantidade)} 🪙
          </span>
        </li>
      ))}
    </ul>
  );
}
