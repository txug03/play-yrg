import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/hooks/use-game";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { useRecurrenceText } from "@/hooks/use-recurrence";
import { DIFFICULTY_XP, type Difficulty, type PeriodType, type RecurrenceMode } from "@/lib/game";

export type Suggested = {
  titulo: string;
  descricao: string;
  tipo_periodo: PeriodType;
  modo_recorrencia: RecurrenceMode;
  dias_da_semana: number[];
  meta_vezes: number;
  dias_do_mes: number[];
  dificuldade: Difficulty;
  categoria: string;
};

/** Suggestion cards: nothing is created until the user reviews and saves the prefilled form. */
export function SuggestionCards({ tasks, milestones }: { tasks: Suggested[]; milestones: string[] }) {
  const { t } = useTranslation();
  const { openNew } = useTaskDialog();
  const { data: categories = [] } = useCategories();
  const recurrence = useRecurrenceText();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {tasks.map((s, i) => {
          const cat = categories.find((c) => c.nome.toLowerCase() === s.categoria.toLowerCase());
          return (
            <article key={i} className="flex flex-col rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs text-accent">{cat ? `${cat.emoji} ${cat.nome}` : t(`taskForm.types.${s.tipo_periodo}`)}</p>
              <h3 className="mt-1 font-semibold">{s.titulo}</h3>
              {s.descricao && <p className="mt-1 text-sm text-muted-foreground">{s.descricao}</p>}
              <p className="mt-2 text-xs text-muted-foreground">
                {recurrence(s)} · {t(`difficulty.${s.dificuldade}`)} · {DIFFICULTY_XP[s.dificuldade]} XP
              </p>
              <Button
                size="sm"
                variant="neon"
                className="mt-3 self-start"
                onClick={() =>
                  openNew({
                    titulo: s.titulo.slice(0, 120),
                    descricao: s.descricao || null,
                    category_id: cat?.id ?? categories[0]?.id ?? null,
                    dificuldade: s.dificuldade,
                    dias_da_semana: s.dias_da_semana,
                    tipo_periodo: s.tipo_periodo,
                    modo_recorrencia: s.modo_recorrencia,
                    meta_vezes: s.meta_vezes,
                    dias_do_mes: s.dias_do_mes,
                  })
                }
              >
                {t("coach.createTask")}
              </Button>
            </article>
          );
        })}
      </div>
      {milestones.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs uppercase tracking-widest text-accent">{t("coach.milestones")}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{milestones.map((m, i) => <li key={i}>{m}</li>)}</ol>
          <p className="mt-2 text-xs text-muted-foreground">{t("coach.milestonesHint")}</p>
        </div>
      )}
    </div>
  );
}
