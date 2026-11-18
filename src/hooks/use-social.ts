import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type MiniUser = { id: string; username: string | null; avatar: string; moldura?: string | null; titulo?: string | null };
export type SocialCard = MiniUser & {
  nivel?: number;
  streak?: number;
  recorde?: number;
  xp_semana?: number;
  dias_semana?: number;
  hoje_feitas?: number;
  hoje_total?: number;
  cumprido_hoje?: boolean;
  livre_hoje?: boolean;
  privado?: boolean;
  badges?: { id: string; icon: string }[];
};
export type Relation = "friend" | "outgoing" | "incoming" | "none";
export type SearchUser = MiniUser & { relation: Relation };
export type FriendsData = {
  friends: SocialCard[];
  incoming: { id: string; user: MiniUser; at: string }[];
  outgoing: { id: string; user: MiniUser; at: string }[];
  blocked: MiniUser[];
  sent_today: number;
};
export type LeaderRow = MiniUser & { nivel: number; streak: number; xp: number; dias: number; pos: number; me: boolean };
export type Leaderboard = { week: string; rows: LeaderRow[]; me_hidden: boolean; reward: { lugar: number; moedas: number } | null };
export type FeedEvent = {
  id: string;
  tipo: "nivel" | "streak" | "objetivo" | "duo";
  dados: { nivel?: number; dias?: number; tamanho?: string };
  at: string;
  user: MiniUser;
  me: boolean;
  reactions: Record<string, number>;
  mine: string | null;
};
export type PartnerStatus = {
  me: SocialCard;
  partnership: { id: string; desde: string } | null;
  partner: SocialCard | null;
  week: string;
  nudges_left: number;
  incoming: { id: string; user: MiniUser }[];
  outgoing: { id: string; user: MiniUser }[];
  last_duo: { week: string; ok: boolean } | null;
};

export const REACTIONS = ["👏", "🔥", "💪", "🎉"] as const;
export const FRIEND_REQUEST_DAILY_LIMIT = 20;
export const NUDGE_DAILY_LIMIT = 3;
export const DUO_TARGET_DAYS = 5;
export const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

type AnyRpc = (fn: string, args?: object) => Promise<{ data: unknown; error: { message: string } | null }>;
const rpc = supabase.rpc.bind(supabase) as unknown as AnyRpc;

/** Calls an RPC and turns server error codes (e.g. daily_limit) into Error.message. */
export async function call<T>(fn: string, args?: object): Promise<T> {
  const { data, error } = await rpc(fn, args);
  if (error) {
    const code = error.message.match(/[a-z_]+$/)?.[0] ?? "generic";
    throw new Error(code);
  }
  return data as T;
}

/** Suggests a valid username from a display name. */
export function suggestUsername(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
    .slice(0, 16);
  const core = base.length >= 3 ? base : `${base}player`.slice(0, 16);
  return core;
}

const KEYS = ["friends", "leaderboard", "feed", "partner"] as const;
export function useInvalidateSocial() {
  const qc = useQueryClient();
  return () => KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
}

export function useFriends() {
  return useQuery({ queryKey: ["friends"], queryFn: () => call<FriendsData>("my_friends") });
}
export function useLeaderboard(metric: "xp" | "dias" | "streak", offset: 0 | 1) {
  return useQuery({ queryKey: ["leaderboard", metric, offset], queryFn: () => call<Leaderboard>("leaderboard", { _metric: metric, _offset: offset }) });
}
export function useFeed() {
  return useQuery({ queryKey: ["feed"], queryFn: () => call<FeedEvent[]>("get_feed") });
}
export function usePartner() {
  return useQuery({ queryKey: ["partner"], queryFn: () => call<PartnerStatus>("partner_status") });
}
export function useFriendProfile(id: string | null) {
  return useQuery({ queryKey: ["friend", id], enabled: !!id, queryFn: () => call<SocialCard>("friend_profile", { _user: id }) });
}
export function useSearchUsers(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["user-search", term.toLowerCase()],
    enabled: term.length >= 2,
    queryFn: () => call<SearchUser[]>("search_users", { _q: term }),
  });
}

export function useSocialAction<A extends object | void>(fn: string) {
  const invalidate = useInvalidateSocial();
  return useMutation({
    mutationFn: (args: A) => call<Record<string, unknown> | null>(fn, (args ?? undefined) as object | undefined),
    onSuccess: invalidate,
  });
}

export function useReact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ event, emoji, current }: { event: string; emoji: string; current: string | null }) => {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("not authenticated");
      if (current === emoji) {
        const { error } = await supabase.from("feed_reactions").delete().eq("event_id", event).eq("user_id", uid);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("feed_reactions").upsert({ event_id: event, user_id: uid, emoji }, { onConflict: "event_id,user_id" });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feed"] }),
  });
}

export function useAiStatus() {
  return useQuery({
    queryKey: ["ai-status"],
    queryFn: () =>
      call<{ consent: boolean; limits: Record<string, number>; used: Record<string, number>; review_week: string }>("ai_status"),
  });
}

export function inviteLink(username: string) {
  return `${window.location.origin}/convite/${encodeURIComponent(username)}`;
}

export const PENDING_INVITE_KEY = "yrg.pendingInvite";
