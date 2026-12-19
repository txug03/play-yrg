import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check } from "lucide-react";
import i18n, { applyLanguage, type Lang } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCategories, useProfile, useSaveTask, useTasks, useUpdateProfile, type TaskInput } from "@/hooks/use-game";
import { useQueryClient } from "@tanstack/react-query";
import { DEFAULT_CATEGORIES, SUGGESTIONS, type DefaultCategoryKey } from "@/lib/game";
import { Logo } from "@/components/game/Logo";
import { LanguageSelect } from "@/components/game/LanguageSelect";
import { AvatarPicker } from "@/components/game/AvatarPicker";
import { TaskForm, emptyTask } from "@/components/game/TaskForm";
import { ProgressBar } from "@/components/game/XpBar";
import { cn } from "@/lib/utils";
import { BellRing } from "lucide-react";
import { usePush } from "@/hooks/use-push";
import { PushStateInfo, pushResultToast } from "@/components/pwa/Notifications";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.onboardingTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.onboardingTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

const TARGET = 3;
const STEPS = 5;

function Onboarding() {
  const { t, i18n: i } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const { data: categories = [] } = useCategories();
  const { data: tasks = [] } = useTasks();
  const update = useUpdateProfile();
  const saveTask = useSaveTask();
  const [step, setStep] = useState(0);
  const [nome, setNome] = useState("");
  const [avatar, setAvatar] = useState("🧙");
  const [areas, setAreas] = useState<DefaultCategoryKey[]>([]);
  const [draft, setDraft] = useState<{ v: TaskInput; key: number }>({ v: emptyTask(), key: 0 });
  const [busy, setBusy] = useState(false);
  const push = usePush();

  useEffect(() => {
    if (profile?.onboarded) navigate({ to: "/today", replace: true });
    if (profile?.nome) setNome(profile.nome);
  }, [profile, navigate]);

  function changeLang(l: Lang) {
    applyLanguage(l);
    void update.mutateAsync({ idioma: l });
  }

  async function saveHero() {
    setBusy(true);
    try {
      await update.mutateAsync({ nome: nome.trim(), avatar });
      setStep(2);
    } catch {
      toast.error(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function saveAreas() {
    setBusy(true);
    try {
      if (categories.length === 0) {
        const chosen = areas.length ? DEFAULT_CATEGORIES.filter((c) => areas.includes(c.key)) : DEFAULT_CATEGORIES;
        const rows = chosen.map((c) => ({ nome: t(`categories.defaults.${c.key}`), emoji: c.emoji, cor: c.cor }));
        const { error } = await supabase.from("categories").insert(rows as never);
        if (error) throw error;
        await qc.invalidateQueries({ queryKey: ["categories"] });
      }
      setStep(3);
    } catch {
      toast.error(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function addTask(v: TaskInput) {
    try {
      await saveTask.mutateAsync(v);
      toast.success(t("tasks.created"));
      setDraft((d) => ({ v: emptyTask(categories[0]?.id ?? null), key: d.key + 1 }));
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  function applySuggestion(area: DefaultCategoryKey, key: string, dificuldade: TaskInput["dificuldade"]) {
    const catName = t(`categories.defaults.${area}`);
    const cat = categories.find((c) => c.nome === catName);
    setDraft((d) => ({
      v: { ...emptyTask(cat?.id ?? null), titulo: t(`suggestions.${key}`), dificuldade },
      key: d.key + 1,
    }));
  }

  async function enableReminders() {
    setBusy(true);
    try {
      const r = await push.enable();
      pushResultToast(t, r);
      if (r === "ios-install") { setBusy(false); return; }
    } catch {
      toast.error(t("errors.generic"));
    }
    await finish();
  }

  async function finish() {
    setBusy(true);
    try {
      await update.mutateAsync({ onboarded: true });
      navigate({ to: "/today", replace: true });
    } catch {
      toast.error(t("errors.generic"));
      setBusy(false);
    }
  }

  const suggestionAreas = (areas.length ? areas : DEFAULT_CATEGORIES.map((c) => c.key)).slice(0, 4);

  return (
    <main className="min-h-dvh px-4 py-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] sm:py-10 sm:pt-[calc(env(safe-area-inset-top)+2.5rem)]">
      <div className="mx-auto w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          <span className="text-sm text-muted-foreground">{t("onboarding.step", { n: step + 1, total: STEPS })}</span>
        </div>
        <ProgressBar value={((step + 1) / STEPS) * 100} label={t("onboarding.progress")} className="mb-8 h-2" />

        <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
          {step === 0 && (
            <div className="space-y-6 text-center">
              <p className="text-6xl" aria-hidden>⚔️</p>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{t("app.vs")}</p>
              <h1 className="text-[22px] sm:text-[32px] font-semibold"><span className="text-foreground">{t("app.slogan")}</span></h1>
              <p className="text-muted-foreground">{t("onboarding.welcomeText")}</p>
              <div className="flex flex-col items-center gap-2">
                <Label>{t("onboarding.chooseLanguage")}</Label>
                <LanguageSelect value={i.language} onChange={changeLang} />
              </div>
              <Button variant="neon" size="lg" className="w-full" onClick={() => setStep(1)}>
                {t("onboarding.start")}
              </Button>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <h1 className="text-[22px] sm:text-[32px] font-semibold">{t("onboarding.heroTitle")}</h1>
              <div className="space-y-2">
                <Label htmlFor="ob-name">{t("profile.name")}</Label>
                <Input id="ob-name" autoFocus maxLength={40} value={nome} onChange={(e) => setNome(e.target.value)}
                  placeholder={t("onboarding.namePlaceholder")} className="h-12 rounded-xl text-base" />
              </div>
              <div className="space-y-2">
                <Label>{t("profile.avatar")}</Label>
                <AvatarPicker value={avatar} onChange={setAvatar} />
              </div>
              <Nav onBack={() => setStep(0)} onNext={saveHero} disabled={!nome.trim() || busy} />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h1 className="text-[22px] sm:text-[32px] font-semibold">{t("onboarding.areasTitle")}</h1>
              <p className="text-muted-foreground">{t("onboarding.areasText")}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {DEFAULT_CATEGORIES.map((c) => {
                  const on = areas.includes(c.key);
                  return (
                    <button key={c.key} type="button" aria-pressed={on}
                      onClick={() => setAreas((a) => (on ? a.filter((x) => x !== c.key) : [...a, c.key]))}
                      className={cn(
                        "relative flex flex-col items-center gap-2 rounded-lg border-2 border-input bg-surface p-4 font-semibold transition-all hover:bg-surface-raised",
                        on && "border-accent bg-surface-raised ",
                      )}>
                      {on && <Check className="absolute right-2 top-2 size-4 text-accent" />}
                      <span className="text-3xl" aria-hidden>{c.emoji}</span>
                      {t(`categories.defaults.${c.key}`)}
                    </button>
                  );
                })}
              </div>
              <Nav onBack={() => setStep(1)} onNext={saveAreas} disabled={busy} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-[22px] sm:text-[32px] font-semibold">{t("onboarding.tasksTitle")}</h1>
                <p className="mt-1 text-muted-foreground">
                  {t("onboarding.tasksCount", { n: Math.min(tasks.length, TARGET), total: TARGET })}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">{t("onboarding.suggestions")}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestionAreas.flatMap((area) =>
                    SUGGESTIONS[area].map((s) => (
                      <Button key={s.key} type="button" size="sm" variant="chip"
                        onClick={() => applySuggestion(area, s.key, s.dificuldade)}>
                        {t(`suggestions.${s.key}`)}
                      </Button>
                    )),
                  )}
                </div>
              </div>
              {tasks.length > 0 && (
                <ul className="space-y-1 rounded-lg bg-surface p-3 text-sm">
                  {tasks.map((x) => (
                    <li key={x.id} className="flex items-center gap-2">
                      <Check className="size-4 text-success" /> {x.titulo}
                    </li>
                  ))}
                </ul>
              )}
              <TaskForm key={draft.key} initial={draft.v} categories={categories} pending={saveTask.isPending}
                submitLabel={t("tasks.create")} onSubmit={addTask} />
              <div className="flex flex-col gap-2 border-t border-border pt-5">
                <Button variant="neon" size="lg" disabled={tasks.length < TARGET || busy} onClick={() => setStep(4)}>
                  {t("onboarding.finish")}
                </Button>
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setStep(4)}>
                  {t("onboarding.skip")}
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-xl bg-accent text-primary-foreground"><BellRing className="size-8" /></span>
              <h1 className="text-[22px] sm:text-[32px] font-semibold">{t("onboarding.remindTitle")}</h1>
              <p className="text-muted-foreground">{t("onboarding.remindText")}</p>
              <ul className="space-y-2 text-left text-sm">
                {[1, 2, 3].map((n) => <li key={n} className="rounded-lg bg-surface p-3">{t(`onboarding.remind${n}`)}</li>)}
              </ul>
              <div className="text-left"><PushStateInfo state={push.state} /></div>
              <div className="flex flex-col gap-2">
                <Button variant="neon" size="lg" disabled={busy} onClick={enableReminders}>{t("onboarding.remindEnable")}</Button>
                <Button variant="ghost" size="sm" disabled={busy} onClick={finish}>{t("pwa.notNow")}</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function Nav({ onBack, onNext, disabled }: { onBack: () => void; onNext: () => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-3 pt-2">
      <Button variant="outline" size="lg" onClick={onBack}>{t("common.back")}</Button>
      <Button variant="neon" size="lg" className="flex-1" disabled={disabled} onClick={onNext}>
        {t("common.next")}
      </Button>
    </div>
  );
}
