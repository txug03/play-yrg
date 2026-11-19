import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Lock, Square, Volume2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  equippedOf,
  useEquipCosmetic,
  useOwnedItems,
  usePurchaseCosmetic,
  useShopItems,
  type Profile,
  type ShopItem,
} from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { economyError } from "@/components/game/Economy";
import { AVATAR_COLLECTIONS, EFFECT_THUMB, RARITY_DOT, RUNTIME_CATEGORIES, SHOP_TABS, rarityRank, type Rarity, type ShopTab } from "@/lib/cosmetics";
import { shopReturn, startPreview, themeKeyOf, type RuntimeSlot } from "@/lib/cosmetic-runtime";
import { effectKeyOf } from "@/lib/effects";
import { playSample, playSound, stopSample } from "@/lib/sounds";
import { cn } from "@/lib/utils";
import { AvatarFrame } from "./AvatarFrame";
import { PreviewPanel } from "./PreviewPanel";

type Filter = "all" | "tobuy" | "mine";
type Sort = "default" | "price" | "rarity";

function Thumb({ item, profile }: { item: ShopItem; profile: Profile }) {
  const { t } = useTranslation();
  const box = "grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-surface";
  if (item.categoria === "avatar") return <div className={cn(box, "text-4xl")} aria-hidden>{item.preview}</div>;
  if (item.categoria === "moldura")
    return <div className={box}><AvatarFrame avatar={profile.avatar} frame={item.id} className="h-11 w-11 text-2xl" /></div>;
  if (item.categoria === "titulo")
    return (
      <div className={cn(box, "px-1 text-center")} aria-hidden>
        <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-accent">{t(`shop.items.${item.id}.name`)}</span>
      </div>
    );
  if (item.categoria === "tema") return <ThemeMock themeKey={themeKeyOf(item.id)} />;
  if (item.categoria === "efeito") {
    const fx = EFFECT_THUMB[effectKeyOf(item.id) ?? ""] ?? { color: "var(--accent)", motion: "burst" as const };
    return (
      <div className={cn(box, "relative overflow-hidden")} aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`fx-dot fx-${fx.motion}`} style={{ backgroundColor: fx.color, left: `${12 + i * 14}%`, animationDelay: `${i * 0.18}s` }} />
        ))}
      </div>
    );
  }
  return <div className={cn(box, "text-accent")} aria-hidden><Volume2 className="size-7" /></div>;
}

/** Mini mockup of the Today screen tinted with a theme's tokens. */
export function ThemeMock({ themeKey, className }: { themeKey?: string | undefined; className?: string }) {
  return (
    <div data-cosmetic-theme={themeKey} className={cn("flex h-16 w-16 shrink-0 flex-col gap-1 rounded-lg border border-border bg-background p-1.5", className)} aria-hidden>
      <div className="h-1 w-full rounded-full bg-muted"><div className="h-1 w-2/3 rounded-full bg-accent" /></div>
      {[true, false, false].map((d, i) => (
        <div key={i} className="flex items-center gap-1 rounded bg-card px-1 py-0.5">
          <span className={cn("size-2 rounded-full border border-accent", d && "bg-accent")} />
          <span className="h-1 flex-1 rounded bg-muted-foreground/40" />
        </div>
      ))}
    </div>
  );
}

export function ShopCatalog({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: items = [], isLoading, isError } = useShopItems();
  const { data: owned = new Set<string>() } = useOwnedItems();
  const buy = usePurchaseCosmetic();
  const equip = useEquipCosmetic();
  const [tab, setTab] = useState<ShopTab>(() => {
    const r = shopReturn.tab;
    shopReturn.tab = null;
    return r ?? "avatar";
  });
  const navigate = useNavigate();
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    return () => {
      stopSample();
    };
  }, []);
  const listen = (it: ShopItem) => {
    if (playing === it.id) {
      stopSample();
      setPlaying(null);
      return;
    }
    const secs = playSample(it.id) ?? 0;
    setPlaying(it.id);
    setTimeout(() => setPlaying((p) => (p === it.id ? null : p)), secs * 1000);
  };
  const previewGlobal = (it: ShopItem) => {
    startPreview({ id: it.id, categoria: it.categoria as RuntimeSlot, preco: it.preco });
    navigate({ to: "/today" });
  };
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("default");
  const [preview, setPreview] = useState<ShopItem | null>(null);
  const [confirm, setConfirm] = useState<ShopItem | null>(null);
  const [equipAsk, setEquipAsk] = useState<ShopItem | null>(null);
  const [justBought, setJustBought] = useState<string | null>(null);
  const eq = equippedOf(profile) as Record<string, string | undefined>;

  const isEquipped = (it: ShopItem) => (it.categoria === "avatar" ? profile.avatar === it.preview : eq[it.categoria] === it.id);
  const locked = (it: ShopItem) => !owned.has(it.id) && it.nivel_minimo != null && profile.nivel < it.nivel_minimo;

  const list = useMemo(() => {
    let l = items.filter((i) => i.categoria === tab);
    if (filter === "tobuy") l = l.filter((i) => !owned.has(i.id));
    if (filter === "mine") l = l.filter((i) => owned.has(i.id));
    if (sort === "price") l = [...l].sort((a, b) => a.preco - b.preco);
    if (sort === "rarity") l = [...l].sort((a, b) => rarityRank(a.raridade) - rarityRank(b.raridade) || a.preco - b.preco);
    return l;
  }, [items, tab, filter, sort, owned]);

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  if (isError) return <p className="text-destructive">{t("errors.generic")}</p>;

  async function onBuy(it: ShopItem) {
    try {
      await buy.mutateAsync(it.id);
      playSound("purchase");
      setJustBought(it.id);
      setTimeout(() => setJustBought(null), 900);
      toast.success(t("shop.bought", { name: t(`shop.items.${it.id}.name`) }));
      setConfirm(null);
      setPreview(null);
      setEquipAsk(it);
    } catch (e) {
      toast.error(economyError(t, e));
      setConfirm(null);
    }
  }

  async function onEquip(it: ShopItem, on = true) {
    try {
      await equip.mutateAsync(on ? { slug: it.id } : { tipo: it.categoria });
      toast.success(on ? t("shop.equippedToast") : t("shop.unequippedToast"));
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }

  const actionFor = (it: ShopItem, size: "sm" | "default" = "sm") => {
    const has = owned.has(it.id);
    const on = has && isEquipped(it);
    if (on)
      return it.categoria === "avatar" ? (
        <span className="text-xs font-semibold text-accent">{t("shop.equipped")}</span>
      ) : (
        <Button size={size} variant="outline" disabled={equip.isPending} onClick={() => onEquip(it, false)}>{t("shop.unequip")}</Button>
      );
    if (has) return <Button size={size} disabled={equip.isPending} onClick={() => onEquip(it)}>{t("shop.equip")}</Button>;
    if (locked(it))
      return (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="h-3 w-3" aria-hidden /> {t("shop.levelRequired", { n: num(it.nivel_minimo ?? 0) })}
        </span>
      );
    return <Button size={size} onClick={() => setConfirm(it)}>{t("shop.buy")}</Button>;
  };

  const card = (it: ShopItem) => {
    const has = owned.has(it.id);
    const on = has && isEquipped(it);
    return (
      <li key={it.id} className={cn("flex gap-3 rounded-lg border bg-card p-3 transition-colors", on ? "border-accent" : "border-border", justBought === it.id && "animate-pop", locked(it) && "opacity-70")}>
        <Thumb item={it} profile={profile} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate font-semibold">{t(`shop.items.${it.id}.name`)}</p>
            {has ? (
              <span className="shrink-0 text-xs font-semibold text-muted-foreground">{on ? t("shop.equipped") : t("shop.owned")}</span>
            ) : (
              <span className="shrink-0 font-display text-sm font-semibold">{num(it.preco)} 🪙</span>
            )}
          </div>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: RARITY_DOT[it.raridade as Rarity] ?? RARITY_DOT.comum }} aria-hidden />
            {t(`shop.rarity.${it.raridade}`)}
            {it.animada && <> · {t("shop.animated")}</>}
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-1">
            {it.categoria === "som" ? (
              <Button size="sm" variant="ghost" aria-pressed={playing === it.id} onClick={() => listen(it)}>
                {playing === it.id ? <><Square /> {t("shop.pv.stop")}</> : <><Volume2 /> {t("shop.pv.listen")}</>}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => ((RUNTIME_CATEGORIES as readonly string[]).includes(it.categoria) ? previewGlobal(it) : setPreview(it))}>
                {t("shop.previewBtn")}
              </Button>
            )}
            {actionFor(it)}
          </div>
        </div>
      </li>
    );
  };

  const grid = (l: ShopItem[]) => <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{l.map(card)}</ul>;
  const short = confirm ? confirm.preco - profile.moedas : 0;

  return (
    <div className="space-y-5">
      <Tabs value={tab} onValueChange={(v) => setTab(v as ShopTab)}>
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          {SHOP_TABS.map((s) => (
            <TabsTrigger key={s} value={s}>{t(`shop.categories.${s}`)}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2" role="group" aria-label={t("shop.filterLabel")}>
          {(["all", "tobuy", "mine"] as const).map((f) => (
            <Button key={f} size="sm" variant="chip" data-active={filter === f} onClick={() => setFilter(f)}>{t(`shop.filter.${f}`)}</Button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("shop.sortLabel")}
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
            <option value="default">{t("shop.sort.default")}</option>
            <option value="price">{t("shop.sort.price")}</option>
            <option value="rarity">{t("shop.sort.rarity")}</option>
          </select>
        </label>
      </div>

      {list.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("shop.empty")}</p>
      ) : tab === "avatar" && sort === "default" ? (
        <div className="space-y-6">
          {[...AVATAR_COLLECTIONS, "other"].map((c) => {
            const l = list.filter((i) => ((i.config as { collection?: string })?.collection ?? "other") === c);
            if (!l.length) return null;
            return (
              <section key={c} aria-labelledby={`col-${c}`}>
                <h3 id={`col-${c}`} className="mb-2 text-sm font-semibold text-muted-foreground">{t(`shop.collections.${c}`)}</h3>
                {grid(l)}
              </section>
            );
          })}
        </div>
      ) : (
        grid(list)
      )}

      <PreviewPanel item={preview} profile={profile} username={profile.username} action={preview ? actionFor(preview, "default") : null} onClose={() => setPreview(null)} />

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shop.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm &&
                (short > 0
                  ? t("shop.confirmShort", { name: t(`shop.items.${confirm.id}.name`), price: num(confirm.preco), n: num(short) })
                  : t("shop.confirmText", { name: t(`shop.items.${confirm.id}.name`), price: num(confirm.preco), after: num(profile.moedas - confirm.preco) }))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={buy.isPending || short > 0} onClick={(e) => { e.preventDefault(); if (confirm) void onBuy(confirm); }}>
              {t("shop.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!equipAsk} onOpenChange={(o) => !o && setEquipAsk(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shop.equipNowTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{equipAsk && t("shop.equipNowText", { name: t(`shop.items.${equipAsk.id}.name`) })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("shop.later")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => equipAsk && void onEquip(equipAsk)}>{t("shop.equip")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
