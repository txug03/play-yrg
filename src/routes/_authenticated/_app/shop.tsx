import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Pencil, Trash2, Plus } from "lucide-react";
import i18n from "@/i18n";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  equippedOf,
  useBuyItem,
  useDeleteLifeReward,
  useEquipItem,
  useLifeRewards,
  useOwnedItems,
  useProfile,
  useRedeemLifeReward,
  useSaveLifeReward,
  useShopItems,
  type LifeReward,
  type Profile,
  type ShopItem,
} from "@/hooks/use-game";
import { useFormat } from "@/hooks/use-format";
import { FRAME_CLASS, SHOP_CATEGORIES, type ShopCategory } from "@/lib/game";
import { CoinBadge, economyError } from "@/components/game/Economy";
import { fireConfetti } from "@/components/game/Celebrations";
import { cn } from "@/lib/utils";

type Search = { tab?: "shop" | "rewards" | undefined };

export const Route = createFileRoute("/_authenticated/_app/shop")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    tab: s["tab"] === "rewards" ? "rewards" : s["tab"] === "shop" ? "shop" : undefined,
  }),
  head: () => ({
    meta: [
      { title: i18n.t("meta.shopTitle") },
      { name: "description", content: i18n.t("shop.subtitle") },
      { property: "og:title", content: i18n.t("meta.shopTitle") },
      { property: "og:description", content: i18n.t("shop.subtitle") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { t } = useTranslation();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: profile } = useProfile();
  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("shop.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("shop.subtitle")}</p>
        </div>
        <CoinBadge amount={profile.moedas} className="text-xl" />
      </header>
      <Tabs value={tab ?? "shop"} onValueChange={(v) => navigate({ search: { tab: v as "shop" | "rewards" }, replace: true })}>
        <TabsList className="grid w-full grid-cols-2 sm:w-auto">
          <TabsTrigger value="shop">{t("shop.tabShop")}</TabsTrigger>
          <TabsTrigger value="rewards">{t("shop.tabRewards")}</TabsTrigger>
        </TabsList>
        <TabsContent value="shop" className="mt-6">
          <ShopGrid profile={profile} />
        </TabsContent>
        <TabsContent value="rewards" className="mt-6">
          <LifeRewards profile={profile} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Preview({ item }: { item: ShopItem }) {
  const base = "grid h-16 w-16 place-items-center rounded-lg bg-surface-raised text-4xl";
  switch (item.categoria as ShopCategory) {
    case "avatar":
    case "efeito":
      return <div className={base} aria-hidden>{item.preview}</div>;
    case "moldura":
      return <div className={cn(base, FRAME_CLASS[item.preview])} aria-hidden>🧙</div>;
    case "tema":
      return (
        <div data-theme={item.preview} className={cn(base, "bg-accent ")} aria-hidden>
          🎨
        </div>
      );
    case "som":
      return <div className={base} aria-hidden>{item.preview === "arcade" ? "👾" : "🔔"}</div>;
    default:
      return <div className={cn(base, "text-2xl")} aria-hidden>🏷️</div>;
  }
}

function ShopGrid({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: items = [], isLoading, isError } = useShopItems();
  const { data: owned = new Set<string>() } = useOwnedItems();
  const buy = useBuyItem();
  const equip = useEquipItem();
  const [confirm, setConfirm] = useState<ShopItem | null>(null);
  const eq = equippedOf(profile);

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  if (isError) return <p className="text-destructive">{t("errors.generic")}</p>;

  const isEquipped = (it: ShopItem) =>
    it.categoria === "avatar" ? profile.avatar === it.preview : (eq as Record<string, string>)[it.categoria] === it.id;

  async function onBuy(it: ShopItem) {
    try {
      await buy.mutateAsync(it.id);
      fireConfetti();
      toast.success(t("shop.bought", { name: t(`shop.items.${it.id}.name`) }));
    } catch (e) {
      toast.error(economyError(t, e));
    } finally {
      setConfirm(null);
    }
  }

  async function onEquip(it: ShopItem, on: boolean) {
    try {
      await equip.mutateAsync({ item: it.id, on });
      toast.success(on ? t("shop.equippedToast") : t("shop.unequippedToast"));
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }

  return (
    <div className="space-y-8">
      {SHOP_CATEGORIES.map((cat) => {
        const list = items.filter((i) => i.categoria === cat);
        if (!list.length) return null;
        return (
          <section key={cat} aria-labelledby={`cat-${cat}`}>
            <h2 id={`cat-${cat}`} className="mb-3 font-display text-lg font-semibold">{t(`shop.categories.${cat}`)}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((it) => {
                const has = owned.has(it.id);
                const on = has && isEquipped(it);
                const short = it.preco - profile.moedas;
                return (
                  <li key={it.id} className={cn("flex gap-3 rounded-lg border bg-card p-3", on ? "border-accent" : "border-border")}>
                    <Preview item={it} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="font-semibold">{t(`shop.items.${it.id}.name`)}</p>
                      <p className="text-xs text-muted-foreground">{t(`shop.items.${it.id}.desc`)}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <span className="text-xs font-semibold">
                          {on ? (
                            <span className="text-accent">{t("shop.equipped")}</span>
                          ) : has ? (
                            <span className="text-success">{t("shop.owned")}</span>
                          ) : (
                            <span className="font-display text-foreground">{num(it.preco)} 🪙</span>
                          )}
                        </span>
                        {has ? (
                          it.categoria === "avatar" && on ? null : (
                            <Button size="sm" variant={on ? "outline" : "neon"} disabled={equip.isPending} onClick={() => onEquip(it, !on)}>
                              {on ? t("shop.unequip") : it.categoria === "avatar" ? t("shop.use") : t("shop.equip")}
                            </Button>
                          )
                        ) : short > 0 ? (
                          <span className="text-xs text-muted-foreground">{t("shop.missing", { n: num(short) })}</span>
                        ) : (
                          <Button size="sm" variant="neon" onClick={() => setConfirm(it)}>
                            {t("shop.buy")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shop.confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm &&
                t("shop.confirmText", {
                  name: t(`shop.items.${confirm.id}.name`),
                  price: num(confirm.preco),
                  after: num(profile.moedas - confirm.preco),
                })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction disabled={buy.isPending} onClick={() => confirm && onBuy(confirm)}>
              {t("shop.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function LifeRewards({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { num } = useFormat();
  const { data: rewards = [], isLoading } = useLifeRewards();
  const redeem = useRedeemLifeReward();
  const del = useDeleteLifeReward();
  const [form, setForm] = useState<Partial<LifeReward> | null>(null);
  const [toDelete, setToDelete] = useState<LifeReward | null>(null);

  if (isLoading) return <div className="h-48 animate-pulse rounded-xl bg-card" />;
  const upcoming = rewards.filter((r) => !r.desbloqueada_em);
  const unlocked = rewards.filter((r) => r.desbloqueada_em && !r.resgatada_em);
  const redeemed = rewards.filter((r) => r.resgatada_em);

  const card = (r: LifeReward) => (
    <li key={r.id} className={cn("rounded-lg border bg-card p-4", r.desbloqueada_em && !r.resgatada_em ? "border-border" : "border-border")}>
      <div className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden>{r.resgatada_em ? "✅" : r.desbloqueada_em ? "🎁" : "🔒"}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("font-semibold", r.resgatada_em && "text-muted-foreground line-through")}>{r.titulo}</p>
          {r.descricao && <p className="text-sm text-muted-foreground">{r.descricao}</p>}
          <p className="mt-1 text-xs font-semibold text-accent">
            {t("lifeRewards.levelReq", { level: num(r.nivel_necessario) })}
            {!r.desbloqueada_em && ` · ${t("lifeRewards.levelsLeft", { count: r.nivel_necessario - profile.nivel })}`}
            {r.desbloqueada_em && !r.resgatada_em && ` · ${t("lifeRewards.unlockedBadge")}`}
          </p>
        </div>
        <Button size="icon" variant="ghost" aria-label={t("lifeRewards.edit")} onClick={() => setForm(r)}>
          <Pencil />
        </Button>
        <Button size="icon" variant="ghost" aria-label={t("lifeRewards.delete")} onClick={() => setToDelete(r)}>
          <Trash2 />
        </Button>
      </div>
      {r.desbloqueada_em && (
        <Button
          size="sm"
          variant={r.resgatada_em ? "outline" : "neon"}
          className="mt-3 w-full"
          disabled={redeem.isPending}
          onClick={() =>
            redeem.mutate(
              { id: r.id, redeemed: !r.resgatada_em },
              {
                onSuccess: () => {
                  if (!r.resgatada_em) {
                    fireConfetti();
                    toast.success(t("lifeRewards.redeemedToast"));
                  }
                },
                onError: (e) => toast.error(economyError(t, e)),
              },
            )
          }
        >
          {r.resgatada_em ? t("lifeRewards.unredeem") : t("lifeRewards.redeem")}
        </Button>
      )}
    </li>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">{t("lifeRewards.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("lifeRewards.subtitle")}</p>
        </div>
        <Button variant="neon" onClick={() => setForm({ nivel_necessario: profile.nivel + 1 })}>
          <Plus /> {t("lifeRewards.new")}
        </Button>
      </div>
      {rewards.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="text-5xl" aria-hidden>🎁</p>
          <h3 className="mt-3 text-xl font-semibold">{t("lifeRewards.emptyTitle")}</h3>
          <p className="mt-1 text-muted-foreground">{t("lifeRewards.emptyText")}</p>
        </div>
      ) : (
        [
          ["unlocked", unlocked],
          ["upcoming", upcoming],
          ["redeemed", redeemed],
        ].map(([k, list]) =>
          (list as LifeReward[]).length ? (
            <section key={k as string}>
              <h3 className="mb-2 font-display font-semibold">{t(`lifeRewards.${k}`)}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">{(list as LifeReward[]).map(card)}</ul>
            </section>
          ) : null,
        )
      )}
      {form && <RewardForm initial={form} onClose={() => setForm(null)} />}
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("lifeRewards.deleteConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>{toDelete?.titulo}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && del.mutate(toDelete.id)}>{t("lifeRewards.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RewardForm({ initial, onClose }: { initial: Partial<LifeReward>; onClose: () => void }) {
  const { t } = useTranslation();
  const save = useSaveLifeReward();
  const [titulo, setTitulo] = useState(initial.titulo ?? "");
  const [descricao, setDescricao] = useState(initial.descricao ?? "");
  const [nivel, setNivel] = useState(String(initial.nivel_necessario ?? 5));
  const lvl = Math.max(1, Math.min(999, parseInt(nivel, 10) || 1));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-xl">
        <DialogHeader>
          <DialogTitle>{initial.id ? t("lifeRewards.edit") : t("lifeRewards.new")}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!titulo.trim()) return;
            try {
              await save.mutateAsync({ id: initial.id, titulo: titulo.trim(), descricao: descricao.trim() || null, nivel_necessario: lvl });
              toast.success(t("lifeRewards.saved"));
              onClose();
            } catch {
              toast.error(t("errors.generic"));
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="lr-name">{t("lifeRewards.name")}</Label>
            <Input id="lr-name" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} placeholder={t("lifeRewards.namePh")} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lr-desc">{t("lifeRewards.description")}</Label>
            <Textarea id="lr-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lr-level">{t("lifeRewards.level")}</Label>
            <Input id="lr-level" type="number" min={1} max={999} value={nivel} onChange={(e) => setNivel(e.target.value)} />
          </div>
          <Button type="submit" variant="neon" className="w-full" disabled={save.isPending}>
            {t("lifeRewards.save")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
