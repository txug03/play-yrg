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
  /** One-off missions only. */
  data_agendada?: string | null;
  hora_agendada?: string | null;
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
  coins?: number;
  bonus_coins?: number;
  cumprido?: boolean;
  /** One-off mission completed after its date (50% XP and coins). */
  late?: boolean;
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
      qc.invalidateQueries({ queryKey: ["coins"] });
      qc.invalidateQueries({ queryKey: ["chest"] });
      qc.invalidateQueries({ queryKey: ["comeback"] });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["period"] });
    },
  });
}

/** Moves a one-off mission to another date. Gives and removes no XP. */
export function usePostponeTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, date }: { id: string; date: string }) => {
      const { error } = await supabase.from("tasks").update({ data_agendada: date }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["period"] });
    },
  });
}

/** Every completion of a one-off mission (one per mission at most), whatever the day. */
export function useOneOffCompletions() {
  return useQuery({
    queryKey: ["completions", "one-off"],
    queryFn: async () => {
      const out: { task_id: string; data: string }[] = [];
      const page = 1000;
      for (let from = 0; ; from += page) {
        const { data, error } = await supabase
          .from("task_completions")
          .select("id, task_id, data, tasks!inner(tipo_periodo)")
          .eq("tasks.tipo_periodo", "unica")
          .order("id")
          .range(from, from + page - 1);
        if (error) throw error;
        for (const r of data) out.push({ task_id: r.task_id, data: r.data });
        if (data.length < page) break;
      }
      return out;
    },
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
      if (id) {
        const { error } = await supabase.from("categories").update(v).eq("id", id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await supabase.from("categories").insert(v as never).select("id").single();
      if (error) throw error;
      return (data as { id: string }).id;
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

// ---------- Phase 3: economy ----------
export type ShopItem = Tables<"shop_items">;
export type LifeReward = Tables<"life_rewards">;
export type ComebackMission = Tables<"comeback_missions">;
export type Equipped = Partial<Record<"moldura" | "tema" | "efeito" | "som" | "titulo", string>>;
export const equippedOf = (p: Profile | undefined): Equipped => (p?.equipados ?? {}) as Equipped;

function useEconomyInvalidate() {
  const qc = useQueryClient();
  return () => {
    for (const k of ["profile", "coins", "user_items", "life_rewards", "comeback", "chest", "freezes"]) {
      qc.invalidateQueries({ queryKey: [k] });
    }
  };
}

export function useShopItems() {
  return useQuery({
    queryKey: ["shop_items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("shop_items").select("*").eq("ativo", true).order("ordem");
      if (error) throw error;
      return data;
    },
  });
}

export function useOwnedItems() {
  return useQuery({
    queryKey: ["user_items"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_items").select("item_id");
      if (error) throw error;
      return new Set(data.map((r) => r.item_id));
    },
  });
}

export function useCoinHistory(limit = 30) {
  return useQuery({
    queryKey: ["coins", "history", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("coin_transactions")
        .select("*")
        .order("criado_em", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });
}

export function useBuyItem() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async (item: string) => {
      const { error } = await supabase.rpc("buy_item", { _item: item });
      if (error) throw error;
    },
    onSettled: inv,
  });
}

export function useEquipItem() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async ({ item, on }: { item: string; on: boolean }) => {
      const { error } = await supabase.rpc("equip_item", { _item: item, _on: on });
      if (error) throw error;
    },
    onSettled: inv,
  });
}

export function usePurchaseCosmetic() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async (slug: string) => {
      const { error } = await supabase.rpc("purchase_cosmetic", { _slug: slug });
      if (error) throw error;
    },
    onSettled: inv,
  });
}

export function useEquipCosmetic() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async (v: { slug: string } | { tipo: string }) => {
      const { error } =
        "slug" in v
          ? await supabase.rpc("equip_cosmetic", { _slug: v.slug })
          : await supabase.rpc("unequip_cosmetic", { _tipo: v.tipo });
      if (error) throw error;
    },
    onSettled: inv,
  });
}

export function useLifeRewards() {
  return useQuery({
    queryKey: ["life_rewards"],
    queryFn: async () => {
      const { data, error } = await supabase.from("life_rewards").select("*").order("nivel_necessario");
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveLifeReward() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async ({ id, ...v }: { id?: string | undefined; titulo: string; descricao: string | null; nivel_necessario: number }) => {
      const { error } = id
        ? await supabase.from("life_rewards").update(v).eq("id", id)
        : await supabase.from("life_rewards").insert(v as never);
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useDeleteLifeReward() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("life_rewards").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useRedeemLifeReward() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async ({ id, redeemed }: { id: string; redeemed: boolean }) => {
      const { error } = await supabase.rpc("redeem_life_reward", { _id: id, _redeemed: redeemed });
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useUseFreeze() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("use_streak_freeze");
      if (error) throw error;
      return data as unknown as { streak: number; freezes: number };
    },
    onSettled: inv,
  });
}

export function useComeback() {
  return useQuery({
    queryKey: ["comeback"],
    queryFn: async () => {
      const { data: cycle, error } = await supabase
        .from("comeback_cycles")
        .select("*")
        .is("concluido_em", null)
        .maybeSingle();
      if (error) throw error;
      if (!cycle) return null;
      const { data: missions, error: e2 } = await supabase
        .from("comeback_missions")
        .select("*")
        .eq("cycle_id", cycle.id)
        .order("ordem");
      if (e2) throw e2;
      return { cycle, missions };
    },
  });
}

export function useStartComeback() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("start_comeback");
      if (error) throw error;
    },
    onSettled: inv,
  });
}

export type ComebackResult = { cycle_done: boolean; left: number; xp: number; coins: number; leveled_up?: boolean; nivel?: number };
export function useCompleteComebackMission() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("complete_comeback_mission", { _id: id });
      if (error) throw error;
      return data as unknown as ComebackResult;
    },
    onSettled: inv,
  });
}

export function useRenameComebackMission() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async ({ id, titulo }: { id: string; titulo: string }) => {
      const { error } = await supabase.from("comeback_missions").update({ titulo }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useChest(date: string | undefined) {
  return useQuery({
    queryKey: ["chest", date],
    enabled: !!date,
    queryFn: async () => {
      const { data, error } = await supabase.from("daily_chests").select("*").eq("data", date!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useTodaySummary(date: string | undefined) {
  return useQuery({
    queryKey: ["chest", "summary", date],
    enabled: !!date,
    queryFn: async () => {
      const { data, error } = await supabase.from("daily_summaries").select("cumprido").eq("data", date!).maybeSingle();
      if (error) throw error;
      return data?.cumprido ?? false;
    },
  });
}

export function useOpenChest() {
  const inv = useEconomyInvalidate();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("open_daily_chest");
      if (error) throw error;
      return data as unknown as { already: boolean; moedas: number; xp: number; saldo: number };
    },
    onSettled: inv,
  });
}
