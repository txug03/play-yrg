import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { FEATURES } from "@/config/features";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bot, RotateCcw, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/use-game";
import { call, useAiStatus } from "@/hooks/use-social";
import { pageHead } from "@/lib/head";
import { AI_LIMITS, CHAT_MAX_INPUT } from "@/lib/coach-limits";
import { coachChat, coachSuggest } from "@/lib/coach.functions";
import { coachErrorKey as errKey } from "@/components/coach/errors";
import { SuggestionCards, type Suggested } from "@/components/coach/Suggestions";
import { CoachReviewCard } from "@/components/coach/ReviewCard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/coach")({
  validateSearch: (s: Record<string, unknown>): { goal?: string; plan?: "comeback" } => ({
    ...(typeof s["goal"] === "string" ? { goal: (s["goal"] as string).slice(0, 300) } : {}),
    ...(s["plan"] === "comeback" ? { plan: "comeback" as const } : {}),
  }),
  beforeLoad: () => {
    if (!FEATURES.coachIA) throw redirect({ to: "/today", replace: true });
  },
  head: () => pageHead("meta.coachTitle", "meta.coachDescription"),
  component: CoachPage,
});

const SHORTCUTS = ["priority", "whyFail", "goalTasks", "comeback"] as const;

function Consent() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const accept = useMutation({
    mutationFn: () => call("set_ai_consent", { _on: true, _delete_history: false }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["ai-status"] });
    },
    onError: () => toast.error(t("errors.generic")),
  });
  return (
    <section className="mx-auto max-w-xl rounded-xl border border-border bg-card p-6 sm:p-8">
      <span className="grid h-14 w-14 place-items-center rounded-lg bg-surface text-accent"><Bot className="size-7" /></span>
      <h1 className="mt-4 font-display text-[22px] sm:text-[32px] font-semibold">{t("coach.consentTitle")}</h1>
      <p className="mt-3 text-muted-foreground">{t("coach.consentBody")}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {(["p1", "p2", "p3"] as const).map((k) => <li key={k} className="flex gap-2"><span aria-hidden>✓</span>{t(`coach.consentPoints.${k}`)}</li>)}
      </ul>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="neon" size="lg" disabled={accept.isPending} onClick={() => accept.mutate()}>{t("coach.accept")}</Button>
        <Button variant="ghost" size="lg" onClick={() => navigate({ to: "/today" })}>{t("coach.notNow")}</Button>
      </div>
    </section>
  );
}

type Msg = { id: string; role: "user" | "assistant"; conteudo: string };

function Chat() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const chatFn = useServerFn(coachChat);
  const { data: status } = useAiStatus();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ msg: string; key: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const { data: messages = [] } = useQuery({
    queryKey: ["coach", "messages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ai_messages").select("id, role, conteudo").order("criado_em", { ascending: true }).limit(40);
      if (error) throw error;
      return data as Msg[];
    },
  });
  const left = Math.max((status?.limits["chat"] ?? AI_LIMITS.chat) - (status?.used["chat"] ?? 0), 0);
  const limit = status?.limits["chat"] ?? AI_LIMITS.chat;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, pending]);

  async function send(msg: string) {
    const m = msg.trim().slice(0, CHAT_MAX_INPUT);
    if (!m || pending) return;
    setPending(m);
    setFailed(null);
    setText("");
    try {
      await chatFn({ data: { message: m } });
      await qc.invalidateQueries({ queryKey: ["coach", "messages"] });
    } catch (e) {
      setFailed({ msg: m, key: errKey(e) });
    } finally {
      setPending(null);
      qc.invalidateQueries({ queryKey: ["ai-status"] });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void send(text);
  }

  async function clear() {
    if (!window.confirm(t("coach.confirmDelete"))) return;
    await supabase.from("ai_conversations").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    qc.invalidateQueries({ queryKey: ["coach", "messages"] });
    toast.success(t("coach.historyDeleted"));
  }

  return (
    <section className="flex min-h-[60vh] flex-col rounded-xl border border-border bg-card">
      <header className="flex items-center gap-3 border-b border-border p-4">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-accent"><Bot className="size-5" /></span>
        <div className="flex-1">
          <h2 className="font-display text-lg font-semibold">{t("coach.chatTitle")}</h2>
          <p className="text-xs text-muted-foreground">{t("coach.left", { left, total: limit })}</p>
        </div>
        {messages.length > 0 && (
          <Button size="icon" variant="ghost" aria-label={t("coach.deleteHistory")} onClick={clear}><Trash2 /></Button>
        )}
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && !pending && <p className="text-sm text-muted-foreground">{t("coach.welcome")}</p>}
        {messages.map((m) => (
          <p key={m.id} className={cn("max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 text-sm", m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-surface")}>
            {m.conteudo}
          </p>
        ))}
        {pending && (
          <>
            <p className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground">{pending}</p>
            <p className="w-24 animate-pulse rounded-lg bg-surface px-4 py-3 text-sm" aria-label={t("coach.thinking")}>•••</p>
          </>
        )}
        {failed && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
            <p>{t(failed.key)}</p>
            {failed.key !== "coach.errors.ai_limit" && (
              <Button size="sm" variant="outline" className="mt-2" onClick={() => send(failed.msg)}><RotateCcw /> {t("common.retry")}</Button>
            )}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 pb-2">
        {SHORTCUTS.map((k) => (
          <button key={k} type="button" disabled={!!pending || left === 0} onClick={() => send(t(`coach.shortcuts.${k}`))}
            className="shrink-0 rounded-full border border-border bg-surface px-3 py-2 text-xs font-semibold hover:bg-surface-raised disabled:opacity-50">
            {t(`coach.shortcuts.${k}`)}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-border p-3">
        <Input value={text} maxLength={CHAT_MAX_INPUT} onChange={(e) => setText(e.target.value)} placeholder={left === 0 ? t("coach.errors.ai_limit") : t("coach.placeholder")}
          aria-label={t("coach.placeholder")} disabled={left === 0} className="h-12" />
        <Button type="submit" variant="neon" size="icon" className="h-12 w-12" disabled={!text.trim() || !!pending || left === 0} aria-label={t("coach.send")}><Send /></Button>
      </form>
    </section>
  );
}

function SuggestPanel({ initialGoal, comeback }: { initialGoal: string; comeback: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const suggestFn = useServerFn(coachSuggest);
  const { data: status } = useAiStatus();
  const [goal, setGoal] = useState(initialGoal);
  const [result, setResult] = useState<{ tarefas: Suggested[]; marcos: string[] } | null>(null);
  const run = useMutation({
    mutationFn: (mode: "goal" | "comeback") => suggestFn({ data: mode === "goal" ? { mode, goal } : { mode } }),
    onSuccess: (r) => setResult({ tarefas: r.tarefas as Suggested[], marcos: r.marcos }),
    onError: (e) => toast.error(t(errKey(e))),
    onSettled: () => qc.invalidateQueries({ queryKey: ["ai-status"] }),
  });
  const limit = status?.limits["suggest"] ?? AI_LIMITS.suggest;
  const left = Math.max(limit - (status?.used["suggest"] ?? 0), 0);
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Sparkles className="size-5 text-accent" /> {t("coach.suggestTitle")}</h2>
      <p className="text-xs text-muted-foreground">{t("coach.left", { left, total: limit })}</p>
      {comeback && (
        <div className="mt-3 rounded-lg border border-primary/40 bg-surface p-3">
          <p className="text-sm">{t("coach.comebackHint")}</p>
          <Button size="sm" variant="neon" className="mt-2" disabled={run.isPending || left === 0} onClick={() => run.mutate("comeback")}>{t("coach.comebackCta")}</Button>
        </div>
      )}
      <Textarea value={goal} maxLength={300} onChange={(e) => setGoal(e.target.value)} placeholder={t("coach.goalPlaceholder")} aria-label={t("coach.goalPlaceholder")} className="mt-3" />
      <Button className="mt-2" variant="neon" disabled={run.isPending || !goal.trim() || left === 0} onClick={() => run.mutate("goal")}>
        {run.isPending ? t("coach.thinking") : t("coach.suggestCta")}
      </Button>
      {run.isError && <Button size="sm" variant="ghost" className="ml-2" onClick={() => run.mutate(run.variables ?? "goal")}><RotateCcw /> {t("common.retry")}</Button>}
      {result && <div className="mt-4"><SuggestionCards tasks={result.tarefas} milestones={result.marcos} /></div>}
    </section>
  );
}

function CoachPage() {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const { goal, plan } = Route.useSearch();
  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-card" />;
  if (!profile.ia_consentimento) return <Consent />;
  const broken = plan === "comeback" || (profile.streak_atual === 0 && profile.streak_recorde > 0);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("nav.coach")}</h1>
        <p className="text-muted-foreground">{t("coach.subtitle")}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Chat />
        <div className="space-y-6">
          <SuggestPanel initialGoal={goal ?? ""} comeback={broken} />
          <CoachReviewCard />
          <p className="text-xs text-muted-foreground">{t("coach.disclaimer")}</p>
        </div>
      </div>
    </div>
  );
}
