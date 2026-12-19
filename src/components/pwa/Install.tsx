import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompletionCount } from "@/hooks/use-game";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { isSnoozed, showInstallNotice, snoozeUntil } from "@/lib/notify-rules";
import { canPromptInstall, getInstallSnooze, isIOS, isInstalled, promptInstall, setInstallSnooze, subscribeInstall } from "@/lib/pwa";

export type InstallState = "checking" | "installed" | "available";
const installSnapshot = (): InstallState => (isInstalled() ? "installed" : "available");
const installServerSnapshot = (): InstallState => "checking";
/** "checking" until the browser can tell whether the app runs installed. */
export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribeInstall, installSnapshot, installServerSnapshot);
}

/** Phone variant of a Today notice: one line of text, one main action and "Not now". */
export function CompactNotice({ icon, text, action, onSnooze }: { icon: ReactNode; text: string; action?: ReactNode; onSnooze: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="shrink-0 text-accent" aria-hidden>{icon}</span>
        <span className="min-w-0">{text}</span>
      </p>
      <div className="mt-1 flex items-center justify-end gap-1">
        <Button variant="ghost" size="sm" className="h-11" onClick={onSnooze}>{t("pwa.notNow")}</Button>
        {action}
      </div>
    </div>
  );
}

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
        { icon: <img src="/favicon.svg?v=2" alt="" aria-hidden width={24} height={24} className="size-6 rounded-md" />, text: t("pwa.ios3") },
      ].map((s, i) => (
        <li key={i} className="flex items-center gap-3 rounded-lg bg-surface p-3">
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
  const state = useInstallState();
  if (state === "checking") return null;
  if (state === "installed") {
    return inline ? (
      <div role="status" className="space-y-1">
        <p className="font-semibold text-success">{t("pwa.installedState")}</p>
        <p className="text-sm text-muted-foreground">{t("pwa.installed")}</p>
      </div>
    ) : null;
  }
  const ios = isIOS();
  const snooze = () => { setInstallSnooze(snoozeUntil()); onDone?.(); };
  return (
    <div className={inline ? "space-y-4" : "relative space-y-4 rounded-xl border border-primary/40 bg-card p-5 "}>
      {!inline && (
        <button type="button" onClick={snooze} aria-label={t("pwa.notNow")} className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
      <div className="flex items-center gap-3">
        <img src="/favicon.svg?v=2" alt="" aria-hidden width={48} height={48} className="h-12 w-12 rounded-lg" />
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

function InstallCompact({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const canPrompt = useCanPrompt();
  const [steps, setSteps] = useState(false);
  const ios = isIOS();
  const snooze = () => { setInstallSnooze(snoozeUntil()); onDone(); };
  return (
    <>
      <CompactNotice
        icon={<Download className="size-4" />}
        text={ios ? t("pwa.compactIos") : canPrompt ? t("pwa.compactText") : t("pwa.installManual")}
        onSnooze={snooze}
        action={
          ios ? (
            <Button size="sm" className="h-11" onClick={() => setSteps(true)}>{t("pwa.howTo")}</Button>
          ) : canPrompt ? (
            <Button size="sm" className="h-11" onClick={async () => { if (await promptInstall()) onDone(); }}>{t("pwa.installShort")}</Button>
          ) : undefined
        }
      />
      <Drawer open={steps} onOpenChange={setSteps} shouldScaleBackground={false}>
        <DrawerContent className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle>{t("pwa.installTitle")}</DrawerTitle>
            <DrawerDescription>{t("pwa.installIosText")}</DrawerDescription>
          </DrawerHeader>
          <IosSteps />
        </DrawerContent>
      </Drawer>
    </>
  );
}

/** Shown on Today only after the first completed task, never on first open, never once installed. */
export function TodayInstallInvite({ compact = false }: { compact?: boolean }) {
  const { data: count } = useCompletionCount();
  const install = useInstallState();
  const [snoozed, setSnoozed] = useState<boolean | null>(null);
  useEffect(() => {
    setSnoozed(isSnoozed(getInstallSnooze()));
  }, []);
  if (!showInstallNotice({ completions: count, install, snoozed })) return null;
  const done = () => { setSnoozed(true); };
  return compact ? <InstallCompact onDone={done} /> : <InstallCard onDone={done} />;
}
