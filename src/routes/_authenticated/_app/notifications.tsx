import { FEATURES } from "@/config/features";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Bell, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useDevices, useNotifSettings, usePush, useRemoveDevice, useSaveNotifSettings, type NotifSettings } from "@/hooks/use-push";
import { InstallCard } from "@/components/pwa/Install";
import { PushStateInfo, pushResultToast } from "@/components/pwa/Notifications";

export const Route = createFileRoute("/_authenticated/_app/notifications")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.notifTitle") },
      { name: "description", content: i18n.t("meta.notifDescription") },
      { property: "og:title", content: i18n.t("meta.notifTitle") },
      { property: "og:description", content: i18n.t("meta.notifDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function deviceName(ua: string | null, t: (k: string) => string) {
  if (!ua) return t("notif.device");
  const os = /iphone|ipad/i.test(ua) ? "iOS" : /android/i.test(ua) ? "Android" : /mac/i.test(ua) ? "macOS" : /windows/i.test(ua) ? "Windows" : /linux/i.test(ua) ? "Linux" : "";
  const br = /edg\//i.test(ua) ? "Edge" : /firefox/i.test(ua) ? "Firefox" : /chrome|crios/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : "";
  return [br, os].filter(Boolean).join(" · ") || t("notif.device");
}

function NotificationsPage() {
  const { t, i18n: i } = useTranslation();
  const { data: s } = useNotifSettings();
  const save = useSaveNotifSettings();
  const push = usePush();
  const { data: devices = [] } = useDevices();
  const remove = useRemoveDevice();
  const [busy, setBusy] = useState(false);

  async function set(patch: Partial<NotifSettings>) {
    try { await save.mutateAsync(patch); } catch { toast.error(t("errors.generic")); }
  }
  async function toggleMaster(on: boolean) {
    if (!on) return set({ ativo: false });
    setBusy(true);
    try {
      const r = push.state === "active" ? (await set({ ativo: true }), "active") : await push.enable();
      pushResultToast(t, r);
    } catch { toast.error(t("errors.generic")); } finally { setBusy(false); }
  }
  async function test() {
    setBusy(true);
    try {
      const { sent } = await push.sendTest();
      if (sent > 0) toast.success(t("notif.testSent")); else toast.error(t("notif.testNone"));
    } catch { toast.error(t("notif.notConfigured")); } finally { setBusy(false); }
  }

  if (!s) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  const time = (k: keyof NotifSettings, label: string) => (
    <div className="space-y-1">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type="time" value={String(s[k])} disabled={!s.ativo} className="h-11 rounded-xl"
        onChange={(e) => e.target.value && set({ [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="flex items-center gap-3 text-[22px] sm:text-[32px] font-semibold sm:text-4xl"><Bell /> {t("notif.title")}</h1>

      <Section title={t("notif.general")}>
        <Row label={t("notif.master")} hint={t("notif.masterHint")}>
          <Switch checked={s.ativo && push.state === "active"} disabled={busy} aria-label={t("notif.master")} onCheckedChange={toggleMaster} />
        </Row>
        <PushStateInfo state={push.state} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold">
            {t("notif.thisDevice")}: <span className={push.state === "active" ? "text-success" : "text-muted-foreground"}>{t(`notif.short.${push.state}`)}</span>
          </span>
          <Button size="sm" variant="outline" disabled={busy || !s.ativo || devices.length === 0} onClick={test}><Send /> {t("notif.test")}</Button>
        </div>
      </Section>

      <Section title={t("notif.types")}>
        <div className="divide-y divide-border">
          <Row label={t("notif.taskReminder")} hint={t("notif.taskReminderHint")}>
            <Switch checked={s.lembrete_tarefas} disabled={!s.ativo} aria-label={t("notif.taskReminder")} onCheckedChange={(v) => set({ lembrete_tarefas: v })} />
          </Row>
          <Row label={t("notif.evening")} hint={t("notif.eveningHint")}>
            <Switch checked={s.alerta_noite} disabled={!s.ativo} aria-label={t("notif.evening")} onCheckedChange={(v) => set({ alerta_noite: v })} />
          </Row>
          <Row label={t("notif.morning")} hint={t("notif.morningHint")}>
            <Switch checked={s.resumo_manha} disabled={!s.ativo} aria-label={t("notif.morning")} onCheckedChange={(v) => set({ resumo_manha: v })} />
          </Row>
          <Row label={t("notif.streakFreeze")} hint={t("notif.streakFreezeHint")}>
            <Switch checked={s.streak_congelamentos} disabled={!s.ativo} aria-label={t("notif.streakFreeze")} onCheckedChange={(v) => set({ streak_congelamentos: v })} />
          </Row>
          <Row label={t("notif.goals")} hint={t("notif.goalsHint")}>
            <Switch checked={s.metas_objetivos} disabled={!s.ativo} aria-label={t("notif.goals")} onCheckedChange={(v) => set({ metas_objetivos: v })} />
          </Row>
          <Row label={t("notif.comeback")} hint={t("notif.comebackHint")}>
            <Switch checked={s.regresso} disabled={!s.ativo} aria-label={t("notif.comeback")} onCheckedChange={(v) => set({ regresso: v })} />
          </Row>
          {!FEATURES.coachIA && (
            <Row label={t("notif.weekSummary")} hint={t("notif.weekSummaryHint")}>
              <Switch checked={s.resumo_semana} disabled={!s.ativo} aria-label={t("notif.weekSummary")} onCheckedChange={(v) => set({ resumo_semana: v })} />
            </Row>
          )}
          <Row label={t("notif.friends")} hint={t("notif.friendsHint")}>
            <Switch checked={s.amizades} disabled={!s.ativo} aria-label={t("notif.friends")} onCheckedChange={(v) => set({ amizades: v })} />
          </Row>
          <Row label={t("notif.nudges")} hint={t("notif.nudgesHint")}>
            <Switch checked={s.empurroes} disabled={!s.ativo} aria-label={t("notif.nudges")} onCheckedChange={(v) => set({ empurroes: v })} />
          </Row>
          {FEATURES.coachIA && (
            <Row label={t("notif.review")} hint={t("notif.reviewHint")}>
              <Switch checked={s.revisao_semanal} disabled={!s.ativo} aria-label={t("notif.review")} onCheckedChange={(v) => set({ revisao_semanal: v })} />
            </Row>
          )}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {time("hora_alerta_noite", t("notif.eveningTime"))}
          {time("hora_resumo_manha", t("notif.morningTime"))}
          {time("silencio_inicio", t("notif.quietStart"))}
          {time("silencio_fim", t("notif.quietEnd"))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t("notif.tzHint")} {t("notif.capHint")}</p>
      </Section>

      <Section title={t("notif.devices")}>
        {devices.length === 0 ? <p className="text-sm text-muted-foreground">{t("notif.noDevices")}</p> : (
          <ul className="divide-y divide-border">
            {devices.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{deviceName(d.user_agent, t)} {d.endpoint === push.endpoint && <span className="ml-1 text-xs text-accent">({t("notif.thisDevice")})</span>}</p>
                  <p className="text-xs text-muted-foreground">{t("notif.since", { date: new Intl.DateTimeFormat(i.language, { dateStyle: "medium" }).format(new Date(d.criado_em)) })}</p>
                </div>
                <Button size="icon" variant="ghost" className="text-destructive" aria-label={t("notif.remove")}
                  onClick={() => remove.mutateAsync(d).then(() => push.refresh()).catch(() => toast.error(t("errors.generic")))}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("pwa.installTitle")}>
        <InstallCard inline />
      </Section>

      <Section title={t("notif.helpTitle")}>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          {[1, 2, 3, 4].map((n) => <li key={n}>{t(`notif.help${n}`)}</li>)}
        </ul>
      </Section>
    </div>
  );
}
