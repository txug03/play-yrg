import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSaveCategory, type Category } from "@/hooks/use-game";
import { CATEGORY_COLORS } from "@/lib/game";
import { CHART_PALETTE, suggestCategoryColor } from "@/lib/chart-colors";
import { cn } from "@/lib/utils";

/** Inline category creator used inside task/goal forms; never submits the parent form. */
export function QuickCategoryForm({
  categories,
  onCreated,
  onCancel,
}: {
  categories: Category[];
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const save = useSaveCategory();
  const [nome, setNome] = useState("");
  const [emoji, setEmoji] = useState("⭐");
  const [cor, setCor] = useState(() => suggestCategoryColor(categories.map((c) => c.cor)));
  const [error, setError] = useState<string | null>(null);
  const swatches = Array.from(new Set([...CHART_PALETTE.dark, ...CATEGORY_COLORS]));

  async function create() {
    const name = nome.trim();
    if (!name || save.isPending) return;
    if (categories.some((c) => c.nome.trim().toLowerCase() === name.toLowerCase())) {
      setError(t("taskForm.duplicateCategory"));
      return;
    }
    setError(null);
    try {
      const id = await save.mutateAsync({ nome: name, emoji: emoji.trim() || "⭐", cor });
      onCreated(id);
    } catch (e) {
      setError(t((e as { code?: string })?.code === "23505" ? "taskForm.duplicateCategory" : "taskForm.categoryError"));
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); void create(); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onCancel(); }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-3" onKeyDown={onKey}>
      <div className="flex gap-2">
        <div className="w-16 space-y-1">
          <Label htmlFor="qc-emoji">{t("categories.emoji")}</Label>
          <Input id="qc-emoji" value={emoji} maxLength={4} onChange={(e) => setEmoji(e.target.value)} className="h-10 rounded-lg text-center text-xl" />
        </div>
        <div className="flex-1 space-y-1">
          <Label htmlFor="qc-name">{t("taskForm.categoryName")}</Label>
          <Input id="qc-name" autoFocus maxLength={24} value={nome} aria-invalid={!!error}
            onChange={(e) => { setNome(e.target.value); setError(null); }} className="h-10 rounded-lg" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("categories.color")}>
        {swatches.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={cor.toLowerCase() === c.toLowerCase()} onClick={() => setCor(c)}
            className={cn("h-7 w-7 rounded-full border-2 border-transparent", cor.toLowerCase() === c.toLowerCase() && "border-foreground")}
            style={{ backgroundColor: c }} />
        ))}
        <input type="color" aria-label={t("categories.custom")} value={cor} onChange={(e) => setCor(e.target.value)}
          className="h-7 w-7 cursor-pointer rounded-full border border-input bg-transparent" />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{t("common.cancel")}</Button>
        <Button type="button" size="sm" onClick={() => void create()} disabled={!nome.trim() || save.isPending}>
          {save.isPending ? t("taskForm.creatingCategory") : t("taskForm.createCategory")}
        </Button>
      </div>
    </div>
  );
}
