import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Category, TaskInput } from "@/hooks/use-game";
import { DIFFICULTIES, DIFFICULTY_XP, weekdayNames } from "@/lib/game";
import { cn } from "@/lib/utils";

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];
const same = (a: number[], b: number[]) => a.length === b.length && b.every((x) => a.includes(x));
// Display Monday first
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export const emptyTask = (categoryId: string | null = null): TaskInput => ({
  titulo: "",
  descricao: null,
  category_id: categoryId,
  dificuldade: "facil",
  dias_da_semana: ALL,
  hora_lembrete: null,
});

type Props = {
  initial: TaskInput;
  categories: Category[];
  submitLabel: string;
  pending?: boolean;
  onSubmit: (v: TaskInput) => void | Promise<void>;
  extraActions?: React.ReactNode;
};

export function TaskForm({ initial, categories, submitLabel, pending, onSubmit, extraActions }: Props) {
  const { t, i18n } = useTranslation();
  const [v, setV] = useState<TaskInput>(initial);
  const days = weekdayNames(i18n.language, "short");
  const set = <K extends keyof TaskInput>(k: K, val: TaskInput[K]) => setV((p) => ({ ...p, [k]: val }));

  function toggleDay(d: number) {
    const next = v.dias_da_semana.includes(d) ? v.dias_da_semana.filter((x) => x !== d) : [...v.dias_da_semana, d];
    set("dias_da_semana", next.sort());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.titulo.trim() || v.dias_da_semana.length === 0) return;
    void onSubmit({ ...v, titulo: v.titulo.trim(), descricao: v.descricao?.trim() || null });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="task-title">{t("taskForm.title")}</Label>
        <Input
          id="task-title"
          autoFocus
          required
          maxLength={120}
          value={v.titulo}
          onChange={(e) => set("titulo", e.target.value)}
          placeholder={t("taskForm.titlePlaceholder")}
          className="h-12 rounded-xl text-base"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="task-desc">{t("taskForm.description")}</Label>
        <Textarea
          id="task-desc"
          maxLength={500}
          value={v.descricao ?? ""}
          onChange={(e) => set("descricao", e.target.value)}
          placeholder={t("taskForm.descriptionPlaceholder")}
          className="rounded-xl"
          rows={2}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.category")}</legend>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="chip"
            data-active={v.category_id === null}
            onClick={() => set("category_id", null)}
          >
            {t("taskForm.noCategory")}
          </Button>
          {categories.map((c) => (
            <Button
              key={c.id}
              type="button"
              size="sm"
              variant="chip"
              data-active={v.category_id === c.id}
              onClick={() => set("category_id", c.id)}
            >
              {c.emoji} {c.nome}
            </Button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.difficulty")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DIFFICULTIES.map((d) => (
            <Button
              key={d}
              type="button"
              variant="chip"
              data-active={v.dificuldade === d}
              onClick={() => set("dificuldade", d)}
              className="h-auto flex-col gap-0 py-2"
            >
              <span>{t(`difficulty.${d}`)}</span>
              <span className="font-display text-xs text-accent">{DIFFICULTY_XP[d]} XP</span>
            </Button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.repeat")}</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["everyday", ALL],
              ["weekdays", WEEKDAYS],
              ["weekend", WEEKEND],
            ] as const
          ).map(([k, arr]) => (
            <Button
              key={k}
              type="button"
              size="sm"
              variant="chip"
              data-active={same(v.dias_da_semana, [...arr])}
              onClick={() => set("dias_da_semana", [...arr])}
            >
              {t(`taskForm.${k}`)}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {ORDER.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={v.dias_da_semana.includes(d)}
              onClick={() => toggleDay(d)}
              className={cn(
                "h-11 rounded-lg border border-input bg-surface text-xs font-semibold capitalize text-muted-foreground transition-all",
                v.dias_da_semana.includes(d) && "border-accent bg-surface-raised text-foreground",
              )}
            >
              {days[d]}
            </button>
          ))}
        </div>
        {v.dias_da_semana.length === 0 && <p className="text-xs text-destructive">{t("taskForm.pickDay")}</p>}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="task-time">{t("taskForm.reminder")}</Label>
        <div className="flex gap-2">
          <Input
            id="task-time"
            type="time"
            value={v.hora_lembrete?.slice(0, 5) ?? ""}
            onChange={(e) => set("hora_lembrete", e.target.value || null)}
            className="h-11 w-40 rounded-xl"
          />
          {v.hora_lembrete && (
            <Button type="button" variant="ghost" onClick={() => set("hora_lembrete", null)}>
              {t("common.clear")}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" variant="neon" size="lg" disabled={pending} className="flex-1 sm:flex-none">
          {submitLabel}
        </Button>
        {extraActions}
      </div>
    </form>
  );
}
