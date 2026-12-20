import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useToggleTask, type ToggleResult } from "@/hooks/use-game";
import { useCelebrate, usePeriodBonusToast } from "@/components/game/Celebrations";
import { economyError } from "@/components/game/Economy";
import { PERFECT_DAY_BONUS } from "@/lib/game";
import { playSound } from "@/lib/sounds";

/** toggle_task with the shared toasts, sounds and celebrations (Today and Agenda). */
export function useToggleWithFeedback() {
  const { t } = useTranslation();
  const toggle = useToggleTask();
  const celebrate = useCelebrate();
  const periodToast = usePeriodBonusToast();
  return async (id: string): Promise<ToggleResult | undefined> => {
    try {
      const res = await toggle.mutateAsync(id);
      if (res.bonus > 0) {
        toast.success(t("today.perfectDay", { xp: PERFECT_DAY_BONUS }));
        playSound("perfect");
      }
      if (res.period_bonus > 0) periodToast(res.period_bonus);
      if (res.completed && res.late) toast.message(t("today.lateDone"));
      celebrate(res);
      return res;
    } catch (e) {
      toast.error(economyError(t, e));
      return undefined;
    }
  };
}
