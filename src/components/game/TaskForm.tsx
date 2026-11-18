import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Category, Goal, TaskInput } from "@/hooks/use-game";
import { useRecurrenceText } from "@/hooks/use-recurrence";
import { DIFFICULTIES, DIFFICULTY_XP, PERIOD_TYPES, weekdayNames } from "@/lib/game";
import { cn } from "@/lib/utils";
import { QuickCategoryForm } from "@/components/game/QuickCategoryForm";

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];
const same = (a: number[], b: number[]) => a.length === b.length && b.every((x) => a.includes(x));
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export const emptyTask = (categoryId: string | null = null): TaskInput => ({
  titulo: "",
  descricao: null,
  category_id: categoryId,
  dificuldade: "facil",
  dias_da_semana: ALL,
  hora_lembrete: null,
  tipo_periodo: "diaria",
  modo_recorrencia: "dias_fixos",
  meta_vezes: 1,
  dias_do_mes: [],
  goal_id: null,
});

type Props = {
  initial: TaskInput;
  categories: Category[];
  goals?: Goal[];
  submitLabel: string;
  pending?: boolean;
  onSubmit: (v: TaskInput) => void | Promise<void>;
  extraActions?: React.ReactNode;
};

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="button" variant="outline" size="icon" aria-label="-" onClick={() => onChange(Math.max(min, value - 1))}>−</Button>
      <span className="w-10 text-center font-display text-2xl font-semibold" aria-label={label}>{value}</span>
      <Button type="button" variant="outline" size="icon" aria-label="+" onClick={() => onChange(Math.min(max, value + 1))}>+</Button>
    </div>
  );
}

export function TaskForm({ initial, categories, goals = [], submitLabel, pending, onSubmit, extraActions }: Props) {
  const [newCat, setNewCat] = useState(false);
  const { t, i18n } = useTranslation();
  const [v, setV] = useState<TaskInput>(initial);
  const [restrict, setRestrict] = useState(initial.tipo_periodo === "semanal" && initial.dias_da_semana.length < 7);
  const days = weekdayNames(i18n.language, "short");
  const recurrence = useRecurrenceText();
  const set = <K extends keyof TaskInput>(k: K, val: TaskInput[K]) => setV((p) => ({ ...p, [k]: val }));

  function toggleDay(d: number) {
    const next = v.dias_da_semana.includes(d) ? v.dias_da_semana.filter((x) => x !== d) : [...v.dias_da_semana, d];
    set("dias_da_semana", next.sort());
  }
  function toggleMonthDay(d: number) {
    const next = v.dias_do_mes.includes(d) ? v.dias_do_mes.filter((x) => x !== d) : [...v.dias_do_mes, d];
    set("dias_do_mes", next.sort((a, b) => a - b));
  }
  function setType(tp: TaskInput["tipo_periodo"]) {
    setV((p) => ({
      ...p,
      tipo_periodo: tp,
      modo_recorrencia: tp === "diaria" ? "dias_fixos" : tp === "semanal" ? "x_por_periodo" : p.modo_recorrencia === "dia_do_mes" ? "dia_do_mes" : "x_por_periodo",
      meta_vezes: tp === "diaria" ? 1 : tp === "semanal" ? Math.min(Math.max(p.meta_vezes, 3), 7) : Math.max(p.meta_vezes, 2),
      dias_da_semana: ALL,
    }));
    setRestrict(false);
  }

  const daysInvalid = v.tipo_periodo !== "mensal" && v.dias_da_semana.length === 0;
  const monthInvalid = v.tipo_periodo === "mensal" && v.modo_recorrencia === "dia_do_mes" && v.dias_do_mes.length === 0;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.titulo.trim() || daysInvalid || monthInvalid) return;
    void onSubmit({
      ...v,
      titulo: v.titulo.trim(),
      descricao: v.descricao?.trim() || null,
      dias_da_semana: v.tipo_periodo === "semanal" && !restrict ? ALL : v.dias_da_semana,
    });
  }

  const effective = { ...v, dias_da_semana: v.tipo_periodo === "semanal" && !restrict ? ALL : v.dias_da_semana };
  const dayGrid = (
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
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.type")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {PERIOD_TYPES.map((tp) => (
            <Button key={tp} type="button" variant="chip" data-active={v.tipo_periodo === tp} onClick={() => setType(tp)}>
              {t(`taskForm.types.${tp}`)}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="task-title">{t("taskForm.title")}</Label>
        <Input id="task-title" autoFocus required maxLength={120} value={v.titulo}
          onChange={(e) => set("titulo", e.target.value)} placeholder={t("taskForm.titlePlaceholder")} className="h-12 rounded-xl text-base" />
      </div>

      <fieldset className="space-y-3 rounded-lg border border-border bg-surface p-4">
        <legend className="px-1 text-sm font-medium">{t("taskForm.repeat")}</legend>
        {v.tipo_periodo === "diaria" && (
          <>
            <div className="flex flex-wrap gap-2">
              {([["everyday", ALL], ["weekdays", WEEKDAYS], ["weekend", WEEKEND]] as const).map(([k, arr]) => (
                <Button key={k} type="button" size="sm" variant="chip" data-active={same(v.dias_da_semana, [...arr])}
                  onClick={() => set("dias_da_semana", [...arr])}>
                  {t(`taskForm.${k}`)}
                </Button>
              ))}
            </div>
            {dayGrid}
          </>
        )}
        {v.tipo_periodo === "semanal" && (
          <>
            <Label>{t("taskForm.timesPerWeek")}</Label>
            <Stepper value={v.meta_vezes} min={1} max={7} onChange={(n) => set("meta_vezes", n)} label={t("taskForm.timesPerWeek")} />
            <label className="flex items-center justify-between gap-3 text-sm">
              {t("taskForm.restrictDays")}
              <Switch checked={restrict} onCheckedChange={setRestrict} />
            </label>
            {restrict && dayGrid}
          </>
        )}
        {v.tipo_periodo === "mensal" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {(["x_por_periodo", "dia_do_mes"] as const).map((m) => (
                <Button key={m} type="button" size="sm" variant="chip" data-active={v.modo_recorrencia === m}
                  onClick={() => set("modo_recorrencia", m)}>
                  {t(`taskForm.monthModes.${m}`)}
                </Button>
              ))}
            </div>
            {v.modo_recorrencia === "x_por_periodo" ? (
              <>
                <Label>{t("taskForm.timesPerMonth")}</Label>
                <Stepper value={v.meta_vezes} min={1} max={31} onChange={(n) => set("meta_vezes", n)} label={t("taskForm.timesPerMonth")} />
              </>
            ) : (
              <>
                <div className="grid grid-cols-7 gap-1.5">
                  {MONTH_DAYS.map((d) => (
                    <button key={d} type="button" aria-pressed={v.dias_do_mes.includes(d)} onClick={() => toggleMonthDay(d)}
                      className={cn("h-10 rounded-lg border border-input bg-card text-xs font-semibold text-muted-foreground",
                        v.dias_do_mes.includes(d) && "border-accent bg-surface-raised text-foreground")}>
                      {d}
                    </button>
                  ))}
                </div>
                <Button type="button" size="sm" variant="chip" data-active={v.dias_do_mes.includes(0)} onClick={() => toggleMonthDay(0)}>
                  {t("recurrence.lastDay")}
                </Button>
                {monthInvalid && <p className="text-xs text-destructive">{t("taskForm.pickDay")}</p>}
              </>
            )}
          </>
        )}
        {daysInvalid ? (
          <p className="text-xs text-destructive">{t("taskForm.pickDay")}</p>
        ) : (
          !monthInvalid && (
            <p className="rounded-lg bg-card px-3 py-2 text-sm font-semibold text-accent">🔁 {recurrence(effective)}</p>
          )
        )}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="task-desc">{t("taskForm.description")}</Label>
        <Textarea id="task-desc" maxLength={500} value={v.descricao ?? ""} onChange={(e) => set("descricao", e.target.value)}
          placeholder={t("taskForm.descriptionPlaceholder")} className="rounded-xl" rows={2} />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.category")}</legend>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="chip" data-active={v.category_id === null} onClick={() => set("category_id", null)}>
            {t("taskForm.noCategory")}
          </Button>
          {categories.map((c) => (
            <Button key={c.id} type="button" size="sm" variant="chip" data-active={v.category_id === c.id} onClick={() => set("category_id", c.id)}>
              {c.emoji} {c.nome}
            </Button>
          ))}
          {!newCat && (
            <Button type="button" size="sm" variant="chip" onClick={() => setNewCat(true)}>
              {t("taskForm.newCategory")}
            </Button>
          )}
        </div>
        {newCat && (
          <QuickCategoryForm categories={categories} onCancel={() => setNewCat(false)}
            onCreated={(id) => { set("category_id", id); setNewCat(false); }} />
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.difficulty")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DIFFICULTIES.map((d) => (
            <Button key={d} type="button" variant="chip" data-active={v.dificuldade === d} onClick={() => set("dificuldade", d)}
              className="h-auto flex-col gap-0 py-2">
              <span>{t(`difficulty.${d}`)}</span>
              <span className="font-display text-xs text-accent">{DIFFICULTY_XP[d]} XP</span>
            </Button>
          ))}
        </div>
      </fieldset>

      {goals.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="task-goal">{t("taskForm.goal")}</Label>
          <select id="task-goal" value={v.goal_id ?? ""} onChange={(e) => set("goal_id", e.target.value || null)}
            className="h-11 w-full rounded-xl border border-input bg-surface px-3 text-sm">
            <option value="">{t("taskForm.noGoal")}</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>{g.titulo}</option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="task-time">{t("taskForm.reminder")}</Label>
        <div className="flex gap-2">
          <Input id="task-time" type="time" value={v.hora_lembrete?.slice(0, 5) ?? ""}
            onChange={(e) => set("hora_lembrete", e.target.value || null)} className="h-11 w-40 rounded-xl" />
          {v.hora_lembrete && (
            <Button type="button" variant="ghost" onClick={() => set("hora_lembrete", null)}>{t("common.clear")}</Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" variant="neon" size="lg" disabled={pending} className="flex-1 sm:flex-none">{submitLabel}</Button>
        {extraActions}
      </div>
    </form>
  );
}
