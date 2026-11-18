import { useEffect } from "react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { applyUpdate, initPwa } from "@/lib/pwa";

/** Registers the service worker (published app only) and offers updates. */
export function PwaBootstrap() {
  useEffect(() => {
    void initPwa(() => {
      toast(i18n.t("pwa.updateAvailable"), {
        duration: Infinity,
        action: { label: i18n.t("pwa.update"), onClick: applyUpdate },
      });
    });
  }, []);
  return null;
}
