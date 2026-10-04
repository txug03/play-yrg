import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Difficulty } from "@/lib/game";

export type Profile = Tables<"profiles">;
export type Task = Tables<"tasks">;
export type Category = Tables<"categories">;

export type TaskInput = {
  titulo: string;
  descricao: string | null;
  category_id: string | null;
  dificuldade: Difficulty;
  dias_da_semana: number[];
  hora_lembrete: string | null;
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
      patch: Partial<Pick<Profile, "nome" | "avatar" | "idioma" | "minimo_streak" | "onboarded">>,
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
