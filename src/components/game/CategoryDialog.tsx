import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveCategory, type Category } from "@/hooks/use-game";
import { CATEGORY_COLORS } from "@/lib/game";
import { cn } from "@/lib/utils";

export function CategoryDialog({
  open,
  category,
  onClose,
}: {
  open: boolean;
  category: Category | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveCategory();
  const [nome, setNome] = useState(category?.nome ?? "");
  const [emoji, setEmoji] = useState(category?.emoji ?? "⭐");
  const [cor, setCor] = useState<string>(category?.cor ?? CATEGORY_COLORS[0]!);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    try {
      await save.mutateAsync({ id: category?.id, nome: nome.trim(), emoji: emoji.trim() || "⭐", cor });
      onClose();
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl border-border bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {category ? t("categories.edit") : t("categories.new")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex gap-3">
            <div className="w-20 space-y-2">
              <Label htmlFor="cat-emoji">{t("categories.emoji")}</Label>
              <Input
                id="cat-emoji"
                value={emoji}
                maxLength={4}
                onChange={(e) => setEmoji(e.target.value)}
                className="h-12 rounded-xl text-center text-2xl"
              />
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="cat-name">{t("categories.name")}</Label>
              <Input
                id="cat-name"
                required
                autoFocus
                maxLength={40}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="h-12 rounded-xl"
              />
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">{t("categories.color")}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={cor === c}
                  onClick={() => setCor(c)}
                  className={cn("h-9 w-9 rounded-full border-2 border-transparent", cor === c && "border-foreground")}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                aria-label={t("categories.custom")}
                value={cor}
                onChange={(e) => setCor(e.target.value)}
                className="h-9 w-9 cursor-pointer rounded-full border border-input bg-transparent"
              />
            </div>
          </fieldset>
          <Button type="submit" variant="neon" className="w-full" disabled={save.isPending}>
            {t("common.save")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
