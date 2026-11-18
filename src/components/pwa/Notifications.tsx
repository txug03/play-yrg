import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useNotifSettings, usePush, type PushState } from "@/hooks/use-push";
import { isSnoozed, snoozeUntil } from "@/lib/notify-rules";
import { IosSteps } from "./Install";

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
  return <p className="rounded-2xl bg-surface p-3 text-sm text-muted-foreground">{t(`notif.state.${state}`)}</p>;
}

const NUDGE_KEY = "yrg-notif-nudge";

/** Discreet Today banner when reminders are off. */
export function NotificationsNudge() {
  const { t } = useTranslation();
  const { data } = useNotifSettings();
  const { state } = usePush();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { setHidden(isSnoozed(Number(localStorage.getItem(NUDGE_KEY)) || null)); }, []);
  if (hidden || !data || (data.ativo && state === "active") || state === "unsupported") return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
      <BellRing className="size-5 shrink-0 text-accent" />
      <p className="flex-1 text-muted-foreground">{t("notif.nudge")}</p>
      <Button asChild size="sm" variant="outline"><Link to="/notifications">{t("notif.activate")}</Link></Button>
      <button type="button" aria-label={t("common.close")} className="p-1 text-muted-foreground hover:text-foreground"
        onClick={() => { localStorage.setItem(NUDGE_KEY, String(snoozeUntil())); setHidden(true); }}>
        <X className="size-4" />
      </button>
    </div>
  );
}
