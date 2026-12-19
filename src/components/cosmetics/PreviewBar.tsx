import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Eye, Moon, RotateCcw, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEquipCosmetic, useOwnedItems, usePurchaseCosmetic, useProfile } from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { economyError } from "@/components/game/Economy";
import { setPreviewDark, shopReturn, stopPreview, useCosmeticRuntime } from "@/lib/cosmetic-runtime";
import { playEffect } from "@/lib/effects";
import { playSound } from "@/lib/sounds";

/** Floating bar shown while a theme/effect is previewed across the app (memory only). */
export function PreviewBar() {
  const { t } = useTranslation();
  const { num } = useFormat();
  const navigate = useNavigate();
  const rt = useCosmeticRuntime();
  const { data: owned = new Set<string>() } = useOwnedItems();
  const { data: profile } = useProfile();
  const buy = usePurchaseCosmetic();
  const equip = useEquipCosmetic();
  const item = rt.preview;
  if (!item) return null;
  const has = owned.has(item.id);
  const name = t(`shop.items.${item.id}.name`);
  const dark = rt.previewDark ?? document.documentElement.classList.contains("dark");

  const back = () => {
    shopReturn.tab = item.categoria;
    stopPreview();
    navigate({ to: "/shop", search: { tab: "shop" } });
  };
  async function onBuy() {
    if (!item) return;
    try {
      await buy.mutateAsync(item.id);
      playSound("purchase");
      toast.success(t("shop.bought", { name }));
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }
  async function onEquip() {
    if (!item) return;
    try {
      await equip.mutateAsync({ slug: item.id });
      toast.success(t("shop.equippedToast"));
      stopPreview();
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }
  const center = () => ({ x: window.innerWidth / 2, y: window.innerHeight * 0.5 });

  return (
    <div
      role="region"
      aria-label={t("shop.pv.region")}
      className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[60] mx-auto max-w-3xl rounded-xl border border-accent bg-popover p-3 shadow-lg md:bottom-auto md:top-3 md:left-[248px] md:right-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Eye className="size-4 text-accent" aria-hidden />
        <p className="min-w-0 flex-1 truncate text-sm">
          {t("shop.pv.previewing")} <strong className="font-semibold">{name}</strong>
        </p>
        <Button size="sm" variant="ghost" onClick={() => stopPreview()} aria-label={t("shop.pv.exit")}>
          <X /> <span className="hidden sm:inline">{t("shop.pv.exit")}</span>
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {item.categoria === "tema" && (
          <Button size="sm" variant="outline" onClick={() => setPreviewDark(!dark)}>
            {dark ? <Sun /> : <Moon />} {dark ? t("shop.pv.seeLight") : t("shop.pv.seeDark")}
          </Button>
        )}
        {item.categoria === "efeito" && (
          <>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><RotateCcw className="size-3" />{t("shop.pv.replay")}</span>
            <Button size="sm" variant="outline" onClick={() => playEffect("small", center())}>{t("shop.pv.onCheck")}</Button>
            <Button size="sm" variant="outline" onClick={() => playEffect("big")}>{t("shop.pv.onLevel")}</Button>
            <Button size="sm" variant="outline" onClick={() => playEffect("big")}>{t("shop.pv.onGoal")}</Button>
          </>
        )}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" onClick={back}>{t("shop.pv.back")}</Button>
          {has ? (
            <Button size="sm" disabled={equip.isPending} onClick={onEquip}>{t("shop.equip")}</Button>
          ) : (
            <Button size="sm" disabled={buy.isPending || (profile ? profile.moedas < item.preco : false)} onClick={onBuy}>
              {t("shop.pv.buy", { price: num(item.preco) })}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Local-only sample mission shown on Today during a preview: fires the effect, writes nothing. */
export function PreviewSampleTask() {
  const { t } = useTranslation();
  const rt = useCosmeticRuntime();
  if (!rt.preview) return null;
  return (
    <div className="rounded-lg border border-dashed border-accent bg-card p-3">
      <p className="mb-1 text-xs text-muted-foreground">{t("shop.pv.readOnly")}</p>
      <button
        type="button"
        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-secondary/60"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          playSound("check");
          playEffect("small", { x: r.left + 22, y: r.top + r.height / 2 });
        }}
      >
        <span className="grid h-6 w-6 place-items-center rounded-full border-[1.5px] border-accent" aria-hidden />
        <span className="flex-1 text-[15px]">{t("shop.pv.sampleTask")}</span>
        <span className="text-xs text-tertiary">{t("shop.pv.noXp")}</span>
      </button>
    </div>
  );
}
