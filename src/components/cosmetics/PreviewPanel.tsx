import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { useFormat } from "@/hooks/use-format";
import { equippedOf, type Profile, type ShopItem } from "@/hooks/use-game";
import { levelProgress, titleKey } from "@/lib/game";
import { XpBar } from "@/components/game/XpBar";
import { AvatarFrame } from "./AvatarFrame";

/** Client-only "how it would look" preview. Never writes anything. */
export function PreviewPanel({
  item,
  profile,
  username,
  action,
  onClose,
}: {
  item: ShopItem | null;
  profile: Profile;
  username: string | null;
  action: React.ReactNode;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const mobile = useIsMobile();
  const open = !!item;
  const title = t("shop.previewTitle");
  const desc = item ? t(`shop.items.${item.id}.name`) : "";
  const body = item ? <PreviewBody item={item} profile={profile} username={username} /> : null;
  const footer = (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="outline" onClick={onClose}>{t("shop.close")}</Button>
      {action}
    </div>
  );
  if (mobile) {
    return (
      <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent className="max-h-[92vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{desc}</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-5 overflow-y-auto px-4 pb-6">{body}{footer}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{desc}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">{body}{footer}</div>
      </DialogContent>
    </Dialog>
  );
}

function PreviewBody({ item, profile, username }: { item: ShopItem; profile: Profile; username: string | null }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const eq = equippedOf(profile);
  const [withFrame, setWithFrame] = useState(true);
  const { level, current, needed } = levelProgress(profile.xp_total);
  const avatar = item.categoria === "avatar" ? item.preview : profile.avatar;
  const frame = item.categoria === "moldura" ? item.id : item.categoria === "avatar" && !withFrame ? null : eq.moldura;
  const titleSlug = item.categoria === "titulo" ? item.id : eq.titulo;
  const title = titleSlug ? t(`shop.items.${titleSlug}.name`) : t(titleKey(level));

  return (
    <>
      {item.categoria === "avatar" && eq.moldura && (
        <div className="flex gap-2" role="group">
          <Button size="sm" variant="chip" data-active={withFrame} onClick={() => setWithFrame(true)}>{t("shop.withFrame")}</Button>
          <Button size="sm" variant="chip" data-active={!withFrame} onClick={() => setWithFrame(false)}>{t("shop.noFrame")}</Button>
        </div>
      )}
      <section aria-label={t("shop.sizeLarge")} className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-5">
          <AvatarFrame avatar={avatar} frame={frame} className="h-20 w-20 text-5xl" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold">{profile.nome}</p>
            <p className="truncate text-sm text-accent">{title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("level.short", { level: num(level) })} · 🔥 {num(profile.streak_atual)}
            </p>
          </div>
        </div>
        <div className="mt-4"><XpBar current={current} needed={needed} /></div>
      </section>
      <section aria-label={t("shop.sizeSmall")} className="space-y-2">
        <p className="text-xs text-muted-foreground">{t("shop.sizeSmall")}</p>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
          <AvatarFrame avatar={avatar} frame={frame} className="h-9 w-9 text-xl" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">@{username ?? profile.nome}</span>
            <span className="block truncate text-[11px] text-muted-foreground">{title}</span>
          </span>
          <span className="font-display text-sm font-semibold">🔥 {num(profile.streak_atual)}</span>
        </div>
      </section>
    </>
  );
}
