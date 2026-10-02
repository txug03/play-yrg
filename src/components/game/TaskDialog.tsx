import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCategories, useDeleteTask, useSaveTask, type Task, type TaskInput } from "@/hooks/use-game";
import { TaskForm, emptyTask } from "./TaskForm";

type Ctx = { openNew: () => void; openEdit: (task: Task) => void };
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
  const [formKey, setFormKey] = useState(0);
  const { data: categories = [] } = useCategories();
  const save = useSaveTask();
  const del = useDeleteTask();

  const openNew = useCallback(() => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);
  const openEdit = useCallback((task: Task) => {
    setEditing(task);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);

  const initial: TaskInput = editing
    ? {
        titulo: editing.titulo,
        descricao: editing.descricao,
        category_id: editing.category_id,
        dificuldade: editing.dificuldade,
        dias_da_semana: editing.dias_da_semana,
        hora_lembrete: editing.hora_lembrete,
      }
    : emptyTask(categories[0]?.id ?? null);

  async function submit(v: TaskInput) {
    try {
      await save.mutateAsync({ ...v, id: editing?.id });
      toast.success(editing ? t("tasks.updated") : t("tasks.created"));
      setOpen(false);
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

  return (
    <TaskDialogContext.Provider value={{ openNew, openEdit }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl border-border bg-card sm:max-w-lg">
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
    </TaskDialogContext.Provider>
  );
}
