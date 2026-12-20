import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useCategories,
  useDeleteTask,
  useGoals,
  useMilestones,
  useSaveGoal,
  useSaveTask,
  useTasks,
  type Goal,
  type Task,
  type TaskInput,
} from "@/hooks/use-game";
import { TaskForm, emptyTask } from "./TaskForm";
import { GoalForm, emptyGoal, type GoalFormValue } from "./GoalForm";

type Ctx = {
  openNew: (prefill?: Partial<TaskInput>) => void;
  openEdit: (task: Task) => void;
  openNewGoal: () => void;
  openEditGoal: (goal: Goal) => void;
};
const TaskDialogContext = createContext<Ctx | null>(null);

export function useTaskDialog() {
  const ctx = useContext(TaskDialogContext);
  if (!ctx) throw new Error("useTaskDialog must be used inside TaskDialogProvider");
  return ctx;
}

export function TaskDialogProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [prefill, setPrefill] = useState<Partial<TaskInput> | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { data: categories = [] } = useCategories();
  const { data: goals = [] } = useGoals();
  const { data: milestones = [] } = useMilestones();
  const { data: tasks = [] } = useTasks();
  const save = useSaveTask();
  const del = useDeleteTask();
  const saveGoal = useSaveGoal();

  const openNew = useCallback((p?: Partial<TaskInput>) => {
    setEditing(null);
    setPrefill(p && typeof p === "object" && "titulo" in p ? p : null);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);
  const openEdit = useCallback((task: Task) => {
    setEditing(task);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);
  const openNewGoal = useCallback(() => {
    setEditingGoal(null);
    setFormKey((k) => k + 1);
    setGoalOpen(true);
  }, []);
  const openEditGoal = useCallback((goal: Goal) => {
    setEditingGoal(goal);
    setFormKey((k) => k + 1);
    setGoalOpen(true);
  }, []);

  const initial: TaskInput = editing
    ? {
        titulo: editing.titulo,
        descricao: editing.descricao,
        category_id: editing.category_id,
        dificuldade: editing.dificuldade,
        dias_da_semana: editing.dias_da_semana,
        hora_lembrete: editing.hora_lembrete,
        tipo_periodo: editing.tipo_periodo,
        modo_recorrencia: editing.modo_recorrencia,
        meta_vezes: editing.meta_vezes,
        dias_do_mes: editing.dias_do_mes,
        goal_id: editing.goal_id,
        data_agendada: editing.data_agendada,
        hora_agendada: editing.hora_agendada,
      }
    : { ...emptyTask(categories[0]?.id ?? null), ...(prefill ?? {}) };

  const goalInitial: GoalFormValue = editingGoal
    ? {
        goal: {
          titulo: editingGoal.titulo,
          descricao: editingGoal.descricao,
          category_id: editingGoal.category_id,
          prazo: editingGoal.prazo,
          tamanho: editingGoal.tamanho,
          modo_progresso: editingGoal.modo_progresso,
          valor_alvo: editingGoal.valor_alvo,
          unidade: editingGoal.unidade,
        },
        milestones: milestones
          .filter((m) => m.goal_id === editingGoal.id)
          .map((m) => ({ id: m.id, titulo: m.titulo, concluido: m.concluido })),
        removed: [],
        linkTaskIds: tasks.filter((x) => x.goal_id === editingGoal.id).map((x) => x.id),
      }
    : { goal: emptyGoal(), milestones: [], removed: [], linkTaskIds: [] };

  async function submit(v: TaskInput) {
    try {
      await save.mutateAsync({ ...v, id: editing?.id });
      toast.success(editing ? t("tasks.updated") : t("tasks.created"));
      setOpen(false);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  async function submitGoal(v: GoalFormValue) {
    try {
      await saveGoal.mutateAsync({ id: editingGoal?.id, ...v });
      toast.success(editingGoal ? t("goals.form.updated") : t("goals.form.created"));
      setGoalOpen(false);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  async function remove() {
    if (!editing || !window.confirm(t("tasks.confirmDelete"))) return;
    try {
      await del.mutateAsync(editing.id);
      toast.success(t("tasks.deleted"));
      setOpen(false);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  const activeGoals = goals.filter((g) => g.estado === "ativo" || g.id === editing?.goal_id);

  return (
    <TaskDialogContext.Provider value={{ openNew, openEdit, openNewGoal, openEditGoal }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-xl border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? t("tasks.editTitle") : t("tasks.newTitle")}
            </DialogTitle>
            <DialogDescription>{t("tasks.dialogHint")}</DialogDescription>
          </DialogHeader>
          <TaskForm
            key={formKey}
            initial={initial}
            categories={categories}
            goals={activeGoals}
            pending={save.isPending}
            submitLabel={editing ? t("common.save") : t("tasks.create")}
            onSubmit={submit}
            extraActions={
              editing && (
                <Button type="button" variant="ghost" className="text-destructive" onClick={remove}>
                  {t("common.delete")}
                </Button>
              )
            }
          />
        </DialogContent>
      </Dialog>
      <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-xl border-border bg-card sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editingGoal ? t("goals.form.editTitle") : t("goals.form.newTitle")}
            </DialogTitle>
            <DialogDescription>{t("goals.form.hint")}</DialogDescription>
          </DialogHeader>
          <GoalForm
            key={formKey}
            initial={goalInitial}
            categories={categories}
            tasks={tasks.filter((x) => x.ativa)}
            pending={saveGoal.isPending}
            submitLabel={editingGoal ? t("common.save") : t("goals.form.create")}
            onSubmit={submitGoal}
          />
        </DialogContent>
      </Dialog>
    </TaskDialogContext.Provider>
  );
}
