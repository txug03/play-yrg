import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/hooks/use-format";
import { DUO_TARGET_DAYS, NUDGE_DAILY_LIMIT, usePartner, useSocialAction, type SocialCard } from "@/hooks/use-social";
import { ProgressBar } from "@/components/game/XpBar";
import { friendErrorKey } from "./errors";
import { DayRing, UserAvatar, useTitleFor } from "./Bits";

function Side({ card, label }: { card: SocialCard; label: string }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const titleFor = useTitleFor();
  return (
    <div className="flex flex-1 flex-col items-center gap-2 rounded-xl bg-surface p-4 text-center">
      <p className="text-xs uppercase tracking-normal text-muted-foreground">{label}</p>
      <UserAvatar avatar={card.avatar} frame={card.moldura} className="h-12 w-12 text-3xl" />
      <p className="w-full truncate font-semibold">@{card.username}</p>
      <DayRing done={card.hoje_feitas ?? 0} total={card.hoje_total ?? 0} label={t("social.partner.ring", { done: card.hoje_feitas ?? 0, total: card.hoje_total ?? 0 })} />
      {card.cumprido_hoje && <p className="text-xs font-semibold text-success">✓ {t("social.partner.metToday")}</p>}
      <dl className="grid w-full grid-cols-3 gap-1 text-xs">
        <div><dt className="text-muted-foreground">{t("social.partner.streak")}</dt><dd className="font-display text-base font-semibold">🔥{num(card.streak ?? 0)}</dd></div>
        <div><dt className="text-muted-foreground">{t("social.partner.level")}</dt><dd className="font-display text-base font-semibold">{num(card.nivel ?? 1)}</dd></div>
        <div><dt className="text-muted-foreground">{t("social.partner.xp")}</dt><dd className="font-display text-base font-semibold">{num(card.xp_semana ?? 0)}</dd></div>
      </dl>
      <p className="text-[11px] text-muted-foreground">{titleFor(card.nivel ?? 1, card.titulo)}</p>
    </div>
  );
}

export function PartnerTab() {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data, isLoading } = usePartner();
  const nudge = useSocialAction<{ _tipo: string }>("send_nudge");
  const respond = useSocialAction<{ _id: string; _accept: boolean }>("respond_partner");
  const end = useSocialAction<{ _id: string }>("end_partnership");
  const err = (e: unknown) => toast.error(t(friendErrorKey((e as Error).message)));
  if (isLoading || !data) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  const { me, partner, partnership } = data;

  const send = (tipo: "empurrao" | "high_five") =>
    nudge.mutate({ _tipo: tipo }, { onSuccess: () => toast.success(t(`social.partner.sent_${tipo}`)), onError: err });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {data.incoming.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-card p-4">
          <UserAvatar avatar={r.user.avatar} frame={r.user.moldura} />
          <p className="flex-1">{t("social.partner.incoming", { name: r.user.username })}</p>
          <Button size="sm" variant="neon" onClick={() => respond.mutate({ _id: r.id, _accept: true }, { onError: err })}>{t("social.friends.accept")}</Button>
          <Button size="sm" variant="ghost" onClick={() => respond.mutate({ _id: r.id, _accept: false }, { onError: err })}>{t("social.friends.decline")}</Button>
        </div>
      ))}
      {data.outgoing.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
          <UserAvatar avatar={r.user.avatar} frame={r.user.moldura} />
          <p className="flex-1 text-sm text-muted-foreground">{t("social.partner.waiting", { name: r.user.username })}</p>
          <Button size="sm" variant="outline" onClick={() => end.mutate({ _id: r.id }, { onError: err })}>{t("social.friends.cancel")}</Button>
        </div>
      ))}

      {!partner || !partnership ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <p className="text-4xl" aria-hidden>🤝</p>
          <p className="mt-2 font-semibold">{t("social.partner.emptyTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("social.partner.emptyBody")}</p>
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
            <div className="flex gap-3">
              <Side card={me} label={t("social.partner.you")} />
              <Side card={partner} label={t("social.partner.partner")} />
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="neon" size="lg" disabled={nudge.isPending || data.nudges_left <= 0 || !!partner.cumprido_hoje || !!partner.livre_hoje} onClick={() => send("empurrao")}>
                💪 {t("social.partner.nudge")}
              </Button>
              <Button variant="outline" size="lg" disabled={nudge.isPending || data.nudges_left <= 0} onClick={() => send("high_five")}>
                ✋ {t("social.partner.highFive")}
              </Button>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              {partner.cumprido_hoje || partner.livre_hoje ? t("social.partner.nudgeDone") + " · " : ""}
              {t("social.partner.nudgesLeft", { count: data.nudges_left, total: NUDGE_DAILY_LIMIT })}
            </p>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">⚔️ {t("social.partner.duoTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("social.partner.duoRule", { days: DUO_TARGET_DAYS })}</p>
            <div className="mt-4 space-y-3">
              {[me, partner].map((c) => (
                <div key={c.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>@{c.username}</span>
                    <span className="font-display font-semibold">{num(c.dias_semana ?? 0)}/{DUO_TARGET_DAYS}</span>
                  </div>
                  <ProgressBar label={`@${c.username}`} value={Math.min((c.dias_semana ?? 0) / DUO_TARGET_DAYS, 1) * 100} />
                </div>
              ))}
            </div>
            {(me.dias_semana ?? 0) >= DUO_TARGET_DAYS && (partner.dias_semana ?? 0) >= DUO_TARGET_DAYS && (
              <p className="mt-3 text-sm font-semibold text-success">🎉 {t("social.partner.duoReached")}</p>
            )}
            {data.last_duo && (
              <p className="mt-3 text-xs text-muted-foreground">{t(data.last_duo.ok ? "social.partner.lastDuoOk" : "social.partner.lastDuoMiss")}</p>
            )}
          </section>
          <Button variant="ghost" className="text-destructive" onClick={() => window.confirm(t("social.partner.confirmEnd")) && end.mutate({ _id: partnership.id }, { onError: err })}>
            {t("social.partner.end")}
          </Button>
        </>
      )}
    </div>
  );
}
