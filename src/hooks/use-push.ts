import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useUserId } from "./use-game";
import { getVapidPublicKey, sendTestNotification } from "@/lib/push.functions";
import { b64uToBytes } from "@/lib/b64";
import { isIOS, isStandalone, swBlockedReason } from "@/lib/pwa";

export type NotifSettings = {
  ativo: boolean;
  lembrete_tarefas: boolean;
  alerta_noite: boolean;
  hora_alerta_noite: string;
  resumo_manha: boolean;
  hora_resumo_manha: string;
  silencio_inicio: string;
  silencio_fim: string;
  amizades: boolean;
  empurroes: boolean;
  revisao_semanal: boolean;
  streak_congelamentos: boolean;
  metas_objetivos: boolean;
  regresso: boolean;
  resumo_semana: boolean;
};
export const DEFAULT_NOTIF: NotifSettings = {
  ativo: false, lembrete_tarefas: true, alerta_noite: true, hora_alerta_noite: "21:00",
  resumo_manha: true, hora_resumo_manha: "08:00", silencio_inicio: "22:30", silencio_fim: "07:30",
  amizades: true, empurroes: true, revisao_semanal: true,
  streak_congelamentos: true, metas_objetivos: true, regresso: true, resumo_semana: true,
};
export type Device = { id: string; endpoint: string; user_agent: string | null; criado_em: string; ultimo_sucesso: string | null };
export type PushState = "unsupported" | "ios-install" | "preview" | "denied" | "active" | "inactive";

const settingsTable = () => supabase.from("notification_settings" as never);
const subsTable = () => supabase.from("push_subscriptions" as never);
const hhmm = (s: string) => s.slice(0, 5);

export function useNotifSettings() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["notif", "settings", uid],
    queryFn: async () => {
      const { data, error } = await settingsTable().select("*").eq("user_id", uid).maybeSingle();
      if (error) throw error;
      const r = (data ?? {}) as Partial<NotifSettings>;
      const m = { ...DEFAULT_NOTIF, ...r };
      return { ...m, hora_alerta_noite: hhmm(m.hora_alerta_noite), hora_resumo_manha: hhmm(m.hora_resumo_manha), silencio_inicio: hhmm(m.silencio_inicio), silencio_fim: hhmm(m.silencio_fim) };
    },
  });
}

export function useSaveNotifSettings() {
  const uid = useUserId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<NotifSettings>) => {
      const { error } = await settingsTable().upsert({ user_id: uid, ...patch, atualizado_em: new Date().toISOString() } as never, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notif"] }),
  });
}

export function useDevices() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["notif", "devices", uid],
    queryFn: async () => {
      const { data, error } = await subsTable().select("id, endpoint, user_agent, criado_em, ultimo_sucesso").order("criado_em");
      if (error) throw error;
      return data as unknown as Device[];
    },
  });
}

export function useRemoveDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (d: Device) => {
      const reg = await currentRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub?.endpoint === d.endpoint) await sub.unsubscribe().catch(() => {});
      const { error } = await subsTable().delete().eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notif"] }),
  });
}

async function currentRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return undefined;
  return navigator.serviceWorker.getRegistration("/");
}

function baseState(): PushState {
  if (typeof window === "undefined") return "unsupported";
  if (isIOS() && !isStandalone()) return "ios-install";
  if (!("Notification" in window) || !("PushManager" in window) || !("serviceWorker" in navigator)) return "unsupported";
  const blocked = swBlockedReason();
  if (blocked === "dev" || blocked === "preview" || blocked === "iframe") return "preview";
  if (Notification.permission === "denied") return "denied";
  return "inactive";
}

/** State of this device plus enable/disable actions. */
export function usePush() {
  const uid = useUserId();
  const qc = useQueryClient();
  const getKey = useServerFn(getVapidPublicKey);
  const sendTest = useServerFn(sendTestNotification);
  const save = useSaveNotifSettings();
  const [state, setState] = useState<PushState>("unsupported");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  /** False until this device's state has been checked once. */
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const s = baseState();
    if (s !== "inactive") { setState(s); setReady(true); return; }
    try {
      const sub = await (await currentRegistration())?.pushManager.getSubscription();
      setEndpoint(sub?.endpoint ?? null);
      setState(sub && Notification.permission === "granted" ? "active" : "inactive");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const enable = useCallback(async (): Promise<PushState | "error" | "nokey"> => {
    const s = baseState();
    if (s !== "inactive") { setState(s); return s; }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { await refresh(); return perm === "denied" ? "denied" : "inactive"; }
    const { key } = await getKey();
    if (!key) return "nokey";
    const reg = (await currentRegistration()) ?? (await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>((r) => setTimeout(() => r(undefined), 8000))]));
    if (!reg) return "error";
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(key) as BufferSource }));
    const j = sub.toJSON();
    const { error } = await subsTable().upsert(
      { user_id: uid, endpoint: sub.endpoint, p256dh: j.keys?.["p256dh"], auth: j.keys?.["auth"], user_agent: navigator.userAgent.slice(0, 200) } as never,
      { onConflict: "endpoint", ignoreDuplicates: true },
    );
    if (error) return "error";
    await save.mutateAsync({ ativo: true });
    await qc.invalidateQueries({ queryKey: ["notif"] });
    await refresh();
    return "active";
  }, [getKey, qc, refresh, save, uid]);

  return { state, endpoint, ready, refresh, enable, sendTest: () => sendTest() };
}

const ACCESS_KEY = "yrg-last-access";
const HOUR = 60 * 60 * 1000;

/** Records that the app was opened (at most once per hour), so comeback invites know how long the user has been away. */
export function useTouchLastAccess() {
  const uid = useUserId();
  useEffect(() => {
    if (!uid) return;
    const touch = () => {
      if (document.visibilityState !== "visible") return;
      const key = `${ACCESS_KEY}:${uid}`;
      if (Date.now() - Number(localStorage.getItem(key) ?? 0) < HOUR) return;
      localStorage.setItem(key, String(Date.now()));
      void supabase.rpc("touch_last_access").then(({ error }) => {
        if (error) localStorage.removeItem(key);
      });
    };
    touch();
    document.addEventListener("visibilitychange", touch);
    return () => {
      document.removeEventListener("visibilitychange", touch);
    };
  }, [uid]);
}
