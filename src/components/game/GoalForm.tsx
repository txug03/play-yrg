import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Category, GoalInput, MilestoneDraft, Task } from "@/hooks/use-game";
import { GOAL_SIZES, GOAL_XP } from "@/lib/game";

export type GoalFormValue = { goal: GoalInput; milestones: MilestoneDraft[]; removed: string[]; linkTaskIds: string[] };

export const emptyGoal = (): GoalInput => ({
  titulo: "",
  descricao: null,
  category_id: null,
  prazo: null,
  tamanho: "medio",
  modo_progresso: "marcos",
  valor_alvo: null,
  unidade: null,
});

type Props = {
  initial: GoalFormValue;
  categories: Category[];
  tasks: Task[];
  pending?: boolean;
  submitLabel: string;
  onSubmit: (v: GoalFormValue) => void | Promise<void>;
};

export function GoalForm({ initial, categories, tasks, pending, submitLabel, onSubmit }: Props) {
  const { t } = useTranslation();
  const [g, setG] = useState<GoalInput>(initial.goal);
  const [ms, setMs] = useState<MilestoneDraft[]>(initial.milestones);
  const [removed, setRemoved] = useState<string[]>([]);
  const [links, setLinks] = useState<string[]>(initial.linkTaskIds);
  const [draft, setDraft] = useState("");
  const set = <K extends keyof GoalInput>(k: K, v: GoalInput[K]) => setG((p) => ({ ...p, [k]: v }));

  const cleanMs = ms.filter((m) => m.titulo.trim());
  const needMs = g.modo_progresso === "marcos" && cleanMs.length === 0;
  const needTarget = g.modo_progresso === "numerico" && !(Number(g.valor_alvo) > 0);

  function addMs() {
    if (!draft.trim()) return;
    setMs((p) => [...p, { titulo: draft.trim() }]);
    setDraft("");
  }
  function removeMs(i: number) {
    const m = ms[i];
    if (m?.id) setRemoved((r) => [...r, m.id!]);
    setMs((p) => p.filter((_, j) => j !== i));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!g.titulo.trim() || needMs || needTarget) return;
    void onSubmit({
      goal: {
        ...g,
        titulo: g.titulo.trim(),
        descricao: g.descricao?.trim() || null,
        unidade: g.unidade?.trim() || null,
        valor_alvo: g.modo_progresso === "numerico" ? Number(g.valor_alvo) : g.valor_alvo,
      },
      milestones: cleanMs.map((m) => ({ ...m, titulo: m.titulo.trim() })),
      removed,
      linkTaskIds: links,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="goal-title">{t("goals.form.title")}</Label>
        <Input id="goal-title" autoFocus required maxLength={120} value={g.titulo} onChange={(e) => set("titulo", e.target.value)}
          placeholder={t("goals.form.titlePlaceholder")} className="h-12 rounded-xl text-base" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="goal-desc">{t("goals.form.description")}</Label>
        <Textarea id="goal-desc" rows={2} maxLength={500} value={g.descricao ?? ""} onChange={(e) => set("descricao", e.target.value)} className="rounded-xl" />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("taskForm.category")}</legend>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="chip" data-active={g.category_id === null} onClick={() => set("category_id", null)}>
            {t("taskForm.noCategory")}
          </Button>
          {categories.map((c) => (
            <Button key={c.id} type="button" size="sm" variant="chip" data-active={g.category_id === c.id} onClick={() => set("category_id", c.id)}>
              {c.emoji} {c.nome}
            </Button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("goals.form.size")}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GOAL_SIZES.map((s) => (
            <Button key={s} type="button" variant="chip" data-active={g.tamanho === s} onClick={() => set("tamanho", s)} className="h-auto flex-col gap-0 py-2">
              <span>{t(`goals.sizes.${s}`)}</span>
              <span className="font-display text-xs text-accent">{GOAL_XP[s]} XP</span>
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="goal-deadline">{t("goals.form.deadline")}</Label>
        <div className="flex gap-2">
          <Input id="goal-deadline" type="date" value={g.prazo ?? ""} onChange={(e) => set("prazo", e.target.value || null)} className="h-11 w-48 rounded-xl" />
          {g.prazo && <Button type="button" variant="ghost" onClick={() => set("prazo", null)}>{t("common.clear")}</Button>}
        </div>
      </div>

      <fieldset className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <legend className="px-1 text-sm font-medium">{t("goals.form.mode")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["marcos", "numerico"] as const).map((m) => (
            <Button key={m} type="button" size="sm" variant="chip" data-active={g.modo_progresso === m} onClick={() => set("modo_progresso", m)}>
              {t(`goals.modes.${m}`)}
            </Button>
          ))}
        </div>
        {g.modo_progresso === "numerico" && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="goal-target">{t("goals.form.target")}</Label>
              <Input id="goal-target" type="number" min={0} step="any" value={g.valor_alvo ?? ""}
                onChange={(e) => set("valor_alvo", e.target.value === "" ? null : Number(e.target.value))} className="h-11 rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="goal-unit">{t("goals.form.unit")}</Label>
              <Input id="goal-unit" maxLength={12} value={g.unidade ?? ""} placeholder={t("goals.form.unitPlaceholder")}
                onChange={(e) => set("unidade", e.target.value)} className="h-11 rounded-xl" />
            </div>
          </div>
        )}
        {needTarget && <p className="text-xs text-destructive">{t("goals.form.needTarget")}</p>}

        <div className="space-y-2">
          <Label>{t("goals.form.milestones")}</Label>
          <ul className="space-y-1.5">
            {ms.map((m, i) => (
              <li key={m.id ?? i} className="flex items-center gap-2">
                <span className="w-5 text-right font-display text-xs text-muted-foreground">{i + 1}</span>
                <Input value={m.titulo} disabled={m.concluido} maxLength={120} className="h-10 rounded-lg"
                  onChange={(e) => setMs((p) => p.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))} />
                {!m.concluido && (
                  <Button type="button" size="icon" variant="ghost" aria-label={t("goals.form.removeMilestone")} onClick={() => removeMs(i)}>
                    <X />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input value={draft} maxLength={120} placeholder={t("goals.form.milestonePlaceholder")} className="h-10 rounded-lg"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMs(); } }} />
            <Button type="button" variant="outline" onClick={addMs}><Plus /> {t("goals.form.addMilestone")}</Button>
          </div>
          {needMs && <p className="text-xs text-destructive">{t("goals.form.needMilestone")}</p>}
        </div>
      </fieldset>

      {tasks.length > 0 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t("goals.form.linkTasks")}</legend>
          <div className="flex flex-wrap gap-2">
            {tasks.map((task) => (
              <Button key={task.id} type="button" size="sm" variant="chip" data-active={links.includes(task.id)}
                onClick={() => setLinks((l) => (l.includes(task.id) ? l.filter((x) => x !== task.id) : [...l, task.id]))}>
                {task.titulo}
              </Button>
            ))}
          </div>
        </fieldset>
      )}

      <Button type="submit" variant="neon" size="lg" disabled={pending}>{submitLabel}</Button>
    </form>
  );
}
