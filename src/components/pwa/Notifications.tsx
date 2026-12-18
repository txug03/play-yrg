import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDevices, useNotifSettings, usePush, type PushState } from "@/hooks/use-push";
import { isSnoozed, notificationsOn, showNotifNotice, snoozeUntil } from "@/lib/notify-rules";
import { CompactNotice, IosSteps } from "./Install";

export function pushResultToast(t: (k: string) => string, r: string) {
  if (r === "active") toast.success(t("notif.enabled"));
  else if (r === "denied") toast.error(t("notif.state.denied"));
  else if (r === "preview") toast.message(t("notif.state.preview"));
  else if (r === "unsupported") toast.error(t("notif.state.unsupported"));
  else if (r === "nokey") toast.error(t("notif.notConfigured"));
  else if (r !== "ios-install" && r !== "inactive") toast.error(t("errors.generic"));
}

/** Explains the current device state; shows iOS install steps when needed. */
export function PushStateInfo({ state }: { state: PushState }) {
  const { t } = useTranslation();
  if (state === "ios-install") return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("notif.state.ios-install")}</p>
      <IosSteps />
    </div>
  );
  if (state === "active" || state === "inactive") return null;
  return <p className="rounded-lg bg-surface p-3 text-sm text-muted-foreground">{t(`notif.state.${state}`)}</p>;
}

const NUDGE_KEY = "yrg-notif-nudge";

/** Whether the Today reminder notice applies; `show` is false while anything is still being checked. */
function useNotifNotice() {
  const { data } = useNotifSettings();
  const devicesQ = useDevices();
  const push = usePush();
  const [snoozed, setSnoozed] = useState<boolean | null>(null);
  useEffect(() => { setSnoozed(isSnoozed(Number(localStorage.getItem(NUDGE_KEY)) || null)); }, []);
  const devices = devicesQ.data ?? (devicesQ.isError ? [] : undefined);
  const checking = snoozed === null || !data || !devices || !push.ready;
  const on = notificationsOn({
    master: !!data?.ativo,
    deviceActive: push.state === "active",
    saved: !!push.endpoint && !!devices?.some((d) => d.endpoint === push.endpoint),
  });
  return {
    show: showNotifNotice({ checking, snoozed: snoozed === true, on, supported: push.state !== "unsupported" }),
    push,
    snooze: () => { localStorage.setItem(NUDGE_KEY, String(snoozeUntil())); setSnoozed(true); },
  };
}

/** Discreet Today banner when reminders are off. */
export function NotificationsNudge({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { show, push, snooze } = useNotifNotice();
  const [busy, setBusy] = useState(false);
  if (!show) return null;
  if (compact) {
    // Permission can be asked right here; every other case is explained on the Notifications screen.
    const direct = push.state === "inactive";
    return (
      <CompactNotice
        icon={<BellRing className="size-4" />}
        text={t("notif.nudge")}
        onSnooze={snooze}
        action={direct ? (
          <Button size="sm" className="h-11" disabled={busy} onClick={async () => {
            setBusy(true);
            try { pushResultToast(t, await push.enable()); } catch { toast.error(t("errors.generic")); } finally { setBusy(false); }
          }}>{t("notif.activate")}</Button>
        ) : (
          <Button asChild size="sm" className="h-11"><Link to="/notifications">{t("notif.activate")}</Link></Button>
        )}
      />
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      <BellRing className="size-5 shrink-0 text-accent" />
      <p className="flex-1 text-muted-foreground">{t("notif.nudge")}</p>
      <Button asChild size="sm" variant="outline"><Link to="/notifications">{t("notif.activate")}</Link></Button>
      <button type="button" aria-label={t("common.close")} className="p-1 text-muted-foreground hover:text-foreground"
        onClick={snooze}>
        <X className="size-4" />
      </button>
    </div>
  );
}
