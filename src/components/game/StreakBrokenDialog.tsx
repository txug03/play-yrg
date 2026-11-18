import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/hooks/use-format";

export function StreakBrokenDialog({
  open,
  lost,
  record,
  onClose,
}: {
  open: boolean;
  lost: number;
  record: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { num } = useFormat();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-xl border-border bg-card text-center sm:max-w-sm">
        <DialogHeader className="items-center text-center">
          <div aria-hidden className="text-6xl">🌱</div>
          <DialogTitle className="font-display text-2xl">{t("streak.brokenTitle")}</DialogTitle>
          <DialogDescription className="text-base">{t("streak.brokenText")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-surface p-3">
            <p className="text-xs text-muted-foreground">{t("streak.lost")}</p>
            <p className="font-display text-2xl font-semibold">{num(lost)}</p>
          </div>
          <div className="rounded-lg bg-surface p-3">
            <p className="text-xs text-muted-foreground">{t("streak.record")}</p>
            <p className="font-display text-2xl font-semibold">🏆 {num(record)}</p>
          </div>
        </div>
        <Button variant="neon" size="lg" onClick={onClose}>
          {t("streak.brokenCta")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
