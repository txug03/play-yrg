import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Volume2, VolumeX } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { equippedOf, useEquipCosmetic, useOwnedItems, useShopItems, type Profile } from "@/hooks/use-game";
import { economyError } from "@/components/game/Economy";
import { getVolume, isMuted, playSound, setMuted, setVolume } from "@/lib/sounds";

const SLOTS = ["tema", "efeito", "som", "avatar", "moldura", "titulo"] as const;

export function SoundControls() {
  const { t } = useTranslation();
  const [vol, setVol] = useState(0.5);
  const [muted, setM] = useState(false);
  useEffect(() => {
    setVol(getVolume());
    setM(isMuted());
  }, []);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="snd-mute" className="flex items-center gap-2">
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />} {t("settings.sound.mute")}
        </Label>
        <Switch id="snd-mute" checked={muted} onCheckedChange={(v) => { setM(v); setMuted(v); }} />
      </div>
      <div className="flex items-center gap-3">
        <Label className="w-20 shrink-0 text-[13px] text-muted-foreground">{t("settings.sound.volume")}</Label>
        <Slider
          aria-label={t("settings.sound.volume")}
          disabled={muted}
          value={[Math.round(vol * 100)]}
          min={0}
          max={100}
          step={5}
          onValueChange={([v]) => { const x = (v ?? 50) / 100; setVol(x); setVolume(x); }}
          onValueCommit={() => playSound("check")}
        />
        <span className="w-10 text-right font-display text-sm">{Math.round(vol * 100)}%</span>
      </div>
    </div>
  );
}

/** What's equipped per slot, with quick switching between owned items. */
export function EquippedSummary({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { data: items = [] } = useShopItems();
  const { data: owned = new Set<string>() } = useOwnedItems();
  const equip = useEquipCosmetic();
  const eq = equippedOf(profile) as Record<string, string | undefined>;

  async function change(slot: string, v: string) {
    try {
      await equip.mutateAsync(v === "" ? { tipo: slot } : { slug: v });
      toast.success(t("shop.equippedToast"));
    } catch (e) {
      toast.error(economyError(t, e));
    }
  }

  return (
    <div className="space-y-3">
      <ul className="grid gap-2 sm:grid-cols-2">
        {SLOTS.map((slot) => {
          const mine = items.filter((i) => i.categoria === slot && owned.has(i.id));
          const current = slot === "avatar" ? mine.find((i) => i.preview === profile.avatar)?.id ?? "" : eq[slot] ?? "";
          return (
            <li key={slot} className="flex items-center gap-2">
              <Label htmlFor={`eq-${slot}`} className="w-20 shrink-0 text-[13px] text-muted-foreground">{t(`shop.categories.${slot}`)}</Label>
              <select
                id={`eq-${slot}`}
                value={current}
                disabled={equip.isPending || (slot === "avatar" && mine.length === 0)}
                onChange={(e) => void change(slot, e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm text-foreground"
              >
                {slot === "avatar" ? (
                  <option value="">{profile.avatar} {t("settings.equipped.current")}</option>
                ) : (
                  <option value="">{t(`settings.equipped.default.${slot}`)}</option>
                )}
                {mine.map((i) => (
                  <option key={i.id} value={i.id}>{slot === "avatar" ? `${i.preview} ` : ""}{t(`shop.items.${i.id}.name`)}</option>
                ))}
              </select>
            </li>
          );
        })}
      </ul>
      <Link to="/shop" search={{ tab: "shop" }} className="inline-block text-sm font-semibold text-accent hover:underline">
        {t("settings.equipped.toShop")}
      </Link>
    </div>
  );
}
