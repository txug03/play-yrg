import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { progressionRpc, type Notices } from "@/hooks/use-progression";
import { useUserId } from "@/hooks/use-game";
import { fireConfetti } from "@/components/game/Celebrations";
import { playSound } from "@/lib/sounds";
import { FEATURES } from "@/config/features";
export function ProgressionSync() {
  const uid = useUserId();
  const qc = useQueryClient();
  const { t } = useTranslation();
  const running = useRef(false);
  const seen = useRef(new Set<string>());
  useEffect(() => {
    let alive = true;
    const sync = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const notices = await progressionRpc<Notices>("phase4_sync");
        if (!alive) return;
        const achievements = notices.achievements.filter((x) => !seen.current.has(x.id));
        const bosses = FEATURES.bossSemanal ? notices.boss.filter((x) => !seen.current.has(x)) : [];
        await progressionRpc("phase4_ack", {
          _achievements: achievements.map((x) => x.id),
          _bosses: bosses,
        });
        if (!alive) return;
        for (const item of achievements) {
          seen.current.add(item.id);
          toast.success(
            t("achievements.unlocked", { name: t(`achievements.items.${item.id}.name`) }),
            { duration: 5000 },
          );
        }
        if (achievements.length) playSound("achievement");
        if (achievements.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          fireConfetti();
        for (const week of bosses) {
          seen.current.add(week);
          toast.success(t("boss.victory"));
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) fireConfetti(true);
        }
        if (achievements.length || bosses.length) {
          qc.invalidateQueries({ queryKey: ["progression"] });
          qc.invalidateQueries({ queryKey: ["profile"] });
          qc.invalidateQueries({ queryKey: ["coins"] });
        }
      } catch {
        /* Surfaces retryable errors on the destination pages, without blocking missions. */
      } finally {
        running.current = false;
      }
    };
    void sync();
    const unsub = qc.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "success") {
        qc.invalidateQueries({ queryKey: ["progression"] });
        void sync();
      }
    });
    return () => {
      alive = false;
      unsub();
    };
  }, [uid, qc, t]);
  return null;
}
