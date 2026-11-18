import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompletionCount } from "@/hooks/use-game";
import { isSnoozed, snoozeUntil } from "@/lib/notify-rules";
import { canPromptInstall, getInstallSnooze, isIOS, isStandalone, promptInstall, setInstallSnooze, subscribeInstall } from "@/lib/pwa";

function useCanPrompt() {
  return useSyncExternalStore(subscribeInstall, canPromptInstall, () => false);
}

export function IosSteps() {
  const { t } = useTranslation();
  return (
    <ol className="space-y-3">
      {[
        { icon: <Share className="size-5" />, text: t("pwa.ios1") },
        { icon: <SquarePlus className="size-5" />, text: t("pwa.ios2") },
        { icon: <span className="text-lg" aria-hidden>⚔</span>, text: t("pwa.ios3") },
      ].map((s, i) => (
        <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-raised text-accent">{s.icon}</span>
          <span className="text-sm"><b className="mr-1 text-accent">{i + 1}.</b>{s.text}</span>
        </li>
      ))}
    </ol>
  );
}

/** Install invitation. `inline` = settings variant (always shown, no snooze). */
export function InstallCard({ inline = false, onDone }: { inline?: boolean; onDone?: () => void }) {
  const { t } = useTranslation();
  const canPrompt = useCanPrompt();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  if (isStandalone()) return inline ? <p className="text-sm text-success">{t("pwa.installed")}</p> : null;
  const ios = isIOS();
  const snooze = () => { setInstallSnooze(snoozeUntil()); onDone?.(); };
  return (
    <div className={inline ? "space-y-4" : "relative space-y-4 rounded-3xl border border-primary/40 bg-card p-5 shadow-glow"}>
      {!inline && (
        <button type="button" onClick={snooze} aria-label={t("pwa.notNow")} className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-xp text-xl text-primary-foreground" aria-hidden>⚔</span>
        <div>
          <p className="font-display text-lg font-semibold">{t("pwa.installTitle")}</p>
          <p className="text-sm text-muted-foreground">{ios ? t("pwa.installIosText") : t("pwa.installText")}</p>
        </div>
      </div>
      {ios ? <IosSteps /> : canPrompt ? (
        <Button variant="neon" className="w-full" onClick={async () => { if (await promptInstall()) onDone?.(); }}>
          <Download /> {t("pwa.install")}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{t("pwa.installManual")}</p>
      )}
      {!inline && <Button variant="ghost" size="sm" className="w-full" onClick={snooze}>{t("pwa.notNow")}</Button>}
    </div>
  );
}

/** Shown on Today only after the first completed task, never on first open. */
export function TodayInstallInvite() {
  const { data: count = 0 } = useCompletionCount();
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(count > 0 && !isStandalone() && !isSnoozed(getInstallSnooze()));
  }, [count]);
  if (!show) return null;
  return <InstallCard onDone={() => setShow(false)} />;
}
