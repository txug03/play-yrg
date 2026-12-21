import { FEATURES, isAchievementVisible } from "@/config/features";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserId } from "./use-game";

export type ActivityDay = {
  day: string;
  done: number;
  due: number;
  xp: number;
  observed: boolean;
  met: boolean;
};
export type Achievement = {
  id: string;
  category: string;
  icon: string;
  target: number;
  progress: number;
  unlocked_at: string | null;
};
export type BossRun = {
  week: string;
  boss_id: string;
  target: number;
  done: number;
  defeated_at: string | null;
  state: "active" | "defeated" | "expired";
  xp: number;
  coins: number;
};
export type Stats = {
  from: string;
  to: string;
  days: ActivityDay[];
  categories: { name: string; done: number }[];
  done: number;
  due: number;
  rate: number;
  xp: number;
  coins: number;
  active_days: number;
  goals: number;
  streak: number;
  record: number;
  has_history: boolean;
  schedule_estimated: boolean;
  active_goals: {
    id: string;
    title: string;
    value: number;
    target: number | null;
    mode: string;
    milestones_done: number;
    milestones_total: number;
  }[];
};
export type Notices = { achievements: { id: string; at: string }[]; boss: string[] };
// Narrow contract while Cloud regenerates types; all functions validate auth.uid() in the database.
const call = supabase.rpc.bind(supabase) as unknown as (
  name: string,
  args?: Record<string, unknown>,
) => Promise<{ data: unknown; error: { message: string } | null }>;
export async function progressionRpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await call(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export function useAchievements() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["progression", "achievements", uid],
    queryFn: () => progressionRpc<Achievement[]>("phase4_achievements"),
    select: (list) => list.filter((a) => isAchievementVisible(a.id)),
  });
}
export function useBossHistory() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["progression", "boss", uid],
    queryFn: () => progressionRpc<BossRun[]>("phase4_boss_history"),
    enabled: FEATURES.bossSemanal,
  });
}
export function useStats(from: string, to: string) {
  const uid = useUserId();
  return useQuery({
    queryKey: ["progression", "stats", uid, from, to],
    queryFn: () => progressionRpc<Stats>("phase4_stats", { _from: from, _to: to }),
  });
}
export type Review = { week: string; victory: string; obstacle: string; priority: string };
// This table deliberately exposes only owner-scoped reflection fields, never reward/progress writes.
const reviewTable = () => supabase.from("weekly_reviews" as never);
export function useReviews() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["progression", "reviews", uid],
    queryFn: async () => {
      const { data, error } = await reviewTable().select("*").order("week", { ascending: false });
      if (error) throw error;
      return data as unknown as Review[];
    },
  });
}
export function useSaveReview() {
  const uid = useUserId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (review: Review) => {
      const { error } = await reviewTable().upsert(
        { ...review, user_id: uid, updated_at: new Date().toISOString() } as never,
        { onConflict: "user_id,week" },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["progression", "reviews"] }),
  });
}
