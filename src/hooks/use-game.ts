import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Difficulty, GoalSize, PeriodType, RecurrenceMode } from "@/lib/game";

export type Profile = Tables<"profiles">;
export type Task = Tables<"tasks">;
export type Category = Tables<"categories">;
export type Goal = Tables<"goals">;
export type Milestone = Tables<"goal_milestones">;

export type TaskInput = {
  titulo: string;
  descricao: string | null;
  category_id: string | null;
  dificuldade: Difficulty;
  dias_da_semana: number[];
  hora_lembrete: string | null;
  tipo_periodo: PeriodType;
  modo_recorrencia: RecurrenceMode;
  meta_vezes: number;
  dias_do_mes: number[];
  goal_id: string | null;
};

export type ToggleResult = {
  completed: boolean;
  xp_gained: number;
  bonus: number;
  leveled_up: boolean;
  nivel: number;
  xp_total: number;
  streak: number;
  done: number;
  due: number;
  period_bonus: number;
  period_count: number;
  meta: number;
};

export type MilestoneResult = {
  completed?: boolean;
  xp_gained?: number;
  goal_completed: boolean;
  goal_xp: number;
  leveled_up: boolean;
  nivel: number;
};

export function useUserId() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  return user.id;
}

export function useProfile() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["profile", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", uid).single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const uid = useUserId();
  return useMutation({
    mutationFn: async (
      patch: Partial<Pick<Profile, "nome" | "avatar" | "idioma" | "minimo_streak" | "onboarded" | "ultima_semana_vista">>,
    ) => {
      const { error } = await supabase.from("profiles").update(patch).eq("id", uid);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("criado_em");
      if (error) throw error;
      return data;
    },
  });
}

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*").order("criado_em");
      if (error) throw error;
      return data;
    },
  });
}

export function useCompletionsOn(date: string | undefined) {
  return useQuery({
    queryKey: ["completions", date],
    enabled: !!date,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("task_completions")
        .select("task_id, xp_ganho")
        .eq("data", date!);
      if (error) throw error;
      return data;
    },
  });
}

export function useCompletionCount() {
  return useQuery({
    queryKey: ["completions", "count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("task_completions")
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export function useToggleTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: string) => {
      const { data, error } = await supabase.rpc("toggle_task", { _task_id: taskId });
      if (error) throw error;
      return data as unknown as ToggleResult;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["completions"] });
      qc.invalidateQueries({ queryKey: ["period"] });
    },
  });
}

export function useSaveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...values }: TaskInput & { id?: string | undefined }) => {
      const { error } = id
        ? await supabase.from("tasks").update(values).eq("id", id)
        : await supabase.from("tasks").insert(values as never);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useSetTaskActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ativa }: { id: string; ativa: boolean }) => {
      const { error } = await supabase.from("tasks").update({ ativa }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["completions"] });
    },
  });
}

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...v }: { id?: string | undefined; nome: string; emoji: string; cor: string }) => {
      const { error } = id
        ? await supabase.from("categories").update(v).eq("id", id)
        : await supabase.from("categories").insert(v as never);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useCompletionsRange(from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ["completions", "range", from, to],
    enabled: !!from && !!to,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("task_completions")
        .select("task_id, data, xp_ganho, bonus_xp")
        .gte("data", from!)
        .lte("data", to!);
      if (error) throw error;
      return data;
    },
  });
}

export type DayStat = { dia: string; due: number; done: number; cumprido: boolean; xp: number };
export function usePeriodDays(from: string | undefined, to: string | undefined) {
  return useQuery({
    queryKey: ["period", from, to],
    enabled: !!from && !!to,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("period_days", { _from: from!, _to: to! });
      if (error) throw error;
      return (data ?? []) as DayStat[];
    },
  });
}

export function useBonusTotal() {
  return useQuery({
    queryKey: ["completions", "bonus"],
    queryFn: async () => {
      const { data, error } = await supabase.from("task_completions").select("bonus_xp").gt("bonus_xp", 0);
      if (error) throw error;
      return data.reduce((a, r) => a + r.bonus_xp, 0);
    },
  });
}

export function useGoals() {
  return useQuery({
    queryKey: ["goals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("goals").select("*").order("criado_em");
      if (error) throw error;
      return data;
    },
  });
}

export function useMilestones() {
  return useQuery({
    queryKey: ["milestones"],
    queryFn: async () => {
      const { data, error } = await supabase.from("goal_milestones").select("*").order("ordem").order("criado_em");
      if (error) throw error;
      return data;
    },
  });
}

export type GoalInput = {
  titulo: string;
  descricao: string | null;
  category_id: string | null;
  prazo: string | null;
  tamanho: GoalSize;
  modo_progresso: "marcos" | "numerico";
  valor_alvo: number | null;
  unidade: string | null;
};
export type MilestoneDraft = { id?: string | undefined; titulo: string; concluido?: boolean };

export function useSaveGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      goal,
      milestones,
      removed,
      linkTaskIds,
    }: {
      id?: string | undefined;
      goal: GoalInput;
      milestones: MilestoneDraft[];
      removed: string[];
      linkTaskIds: string[];
    }) => {
      let goalId = id;
      if (goalId) {
        const { error } = await supabase.from("goals").update(goal).eq("id", goalId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("goals").insert(goal as never).select("id").single();
        if (error) throw error;
        goalId = data.id;
      }
      if (removed.length) {
        const { error } = await supabase.from("goal_milestones").delete().in("id", removed);
        if (error) throw error;
      }
      for (const [i, m] of milestones.entries()) {
        const { error } = m.id
          ? await supabase.from("goal_milestones").update({ titulo: m.titulo, ordem: i }).eq("id", m.id)
          : await supabase.from("goal_milestones").insert({ goal_id: goalId, titulo: m.titulo, ordem: i } as never);
        if (error) throw error;
      }
      const { error: e1 } = await supabase
        .from("tasks")
        .update({ goal_id: null })
        .eq("goal_id", goalId)
        .not("id", "in", `(${linkTaskIds.join(",") || "00000000-0000-0000-0000-000000000000"})`);
      if (e1) throw e1;
      if (linkTaskIds.length) {
        const { error } = await supabase.from("tasks").update({ goal_id: goalId }).in("id", linkTaskIds);
        if (error) throw error;
      }
      return goalId!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["milestones"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

function useGameInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["goals"] });
    qc.invalidateQueries({ queryKey: ["milestones"] });
    qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["period"] });
  };
}

export function useToggleMilestone() {
  const inv = useGameInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("toggle_milestone", { _id: id });
      if (error) throw error;
      return data as unknown as MilestoneResult;
    },
    onSuccess: inv,
  });
}

export function useSetGoalValue() {
  const inv = useGameInvalidate();
  return useMutation({
    mutationFn: async ({ id, valor }: { id: string; valor: number }) => {
      const { data, error } = await supabase.rpc("set_goal_value", { _goal: id, _valor: valor });
      if (error) throw error;
      return data as unknown as MilestoneResult;
    },
    onSuccess: inv,
  });
}

export function useSetGoalArchived() {
  const inv = useGameInvalidate();
  return useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) => {
      const { error } = await supabase.rpc("set_goal_archived", { _goal: id, _archived: archived });
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useGoalsCompletedCount() {
  const { data: goals = [] } = useGoals();
  return goals.filter((g) => g.concluido_em !== null).length;
}
