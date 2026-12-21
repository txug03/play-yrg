import { FEATURES } from "@/config/features";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import i18n, { applyLanguage, type Lang } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  useCategories,
  useDeleteCategory,
  useProfile,
  useSetTaskActive,
  useTasks,
  useUpdateProfile,
  type Category,
} from "@/hooks/use-game";
import { AvatarPicker } from "@/components/game/AvatarPicker";
import { ThemeSelect } from "@/components/game/ThemeControls";
import { EquippedSummary, SoundControls } from "@/components/cosmetics/AppearanceSummary";
import { LanguageSelect } from "@/components/game/LanguageSelect";
import { CategoryDialog } from "@/components/game/CategoryDialog";
import { useTaskDialog } from "@/components/game/TaskDialog";
import { useRecurrenceText } from "@/hooks/use-recurrence";
import { weekdayNames } from "@/lib/game";

export const Route = createFileRoute("/_authenticated/_app/settings")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.settingsTitle") },
      { name: "description", content: i18n.t("meta.appDescription") },
      { property: "og:title", content: i18n.t("meta.settingsTitle") },
      { property: "og:description", content: i18n.t("meta.appDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-display text-[17px] font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function SettingsPage() {
  const { t, i18n: i } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const { data: tasks = [] } = useTasks();
  const { data: categories = [] } = useCategories();
  const update = useUpdateProfile();
  const setActive = useSetTaskActive();
  const delCat = useDeleteCategory();
  const { openNew, openEdit } = useTaskDialog();
  const recurrence = useRecurrenceText();
  const [nome, setNome] = useState("");
  const [avatar, setAvatar] = useState("");
  const [minimo, setMinimo] = useState(70);
  const [catDialog, setCatDialog] = useState<{ open: boolean; cat: Category | null; key: number }>({
    open: false, cat: null, key: 0,
  });
  const days = weekdayNames(i.language, "short");

  useEffect(() => {
    if (!profile) return;
    setNome(profile.nome);
    setAvatar(profile.avatar);
    setMinimo(profile.minimo_streak);
  }, [profile]);

  const catById = new Map(categories.map((c) => [c.id, c]));

  async function run(p: Promise<unknown>, ok?: string) {
    try {
      await p;
      if (ok) toast.success(ok);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  function changeLang(l: Lang) {
    applyLanguage(l);
    void run(update.mutateAsync({ idioma: l }));
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  function daysLabel(d: number[]) {
    if (d.length === 7) return t("taskForm.everyday");
    if (d.length === 5 && [1, 2, 3, 4, 5].every((x) => d.includes(x))) return t("taskForm.weekdays");
    if (d.length === 2 && d.includes(0) && d.includes(6)) return t("taskForm.weekend");
    return [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => days[x]).join(" · ");
  }

  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("nav.settings")}</h1>

      <Section title={t("settings.hero")}>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t("profile.name")}</Label>
            <Input id="name" value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} className="h-12 rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label>{t("profile.avatar")}</Label>
            <AvatarPicker value={avatar} onChange={setAvatar} />
          </div>
          <Button variant="neon" disabled={!nome.trim() || update.isPending}
            onClick={() => run(update.mutateAsync({ nome: nome.trim(), avatar }), t("settings.saved"))}>
            {t("common.save")}
          </Button>
        </div>
      </Section>

      <Section title={t("settings.appearance")}>
        <Label className="mb-2 block text-[13px] text-muted-foreground">{t("settings.theme")}</Label>
        <ThemeSelect />
        <div className="mt-5 border-t border-border pt-4">
          <Label className="mb-3 block text-[13px] text-muted-foreground">{t("settings.sound.title")}</Label>
          <SoundControls />
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <Label className="mb-3 block text-[13px] text-muted-foreground">{t("settings.equipped.title")}</Label>
          <EquippedSummary profile={profile} />
        </div>
      </Section>

      <Section title={t("settings.language")}>
        <LanguageSelect value={i.language} onChange={changeLang} />
      </Section>

      <Link to="/notifications" className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:bg-surface-raised sm:p-6">
        <span className="grid h-11 w-11 place-items-center rounded-lg bg-surface text-accent"><Bell /></span>
        <span className="flex-1">
          <span className="block font-display text-xl font-semibold">{t("notif.title")}</span>
          <span className="block text-sm text-muted-foreground">{t("notif.settingsHint")}</span>
        </span>
        <ChevronRight className="text-muted-foreground" />
      </Link>

      <Link to="/privacy" className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:bg-surface-raised sm:p-6">
        <span className="grid h-11 w-11 place-items-center rounded-lg bg-surface text-accent"><Lock /></span>
        <span className="flex-1">
          <span className="block font-display text-xl font-semibold">{t("social.privacy.title")}</span>
          <span className="block text-sm text-muted-foreground">{t(FEATURES.coachIA ? "social.privacy.settingsHint" : "social.privacy.settingsHintBasic")}</span>
        </span>
        <ChevronRight className="text-muted-foreground" />
      </Link>

      <Section title={t("settings.streakMin")}>
        <p className="mb-4 text-sm text-muted-foreground">{t("settings.streakMinHint")}</p>
        <div className="flex items-center gap-4">
          <Slider min={50} max={100} step={5} value={[minimo]} onValueChange={([v]) => setMinimo(v ?? 70)}
            onValueCommit={([v]) => run(update.mutateAsync({ minimo_streak: v ?? 70 }), t("settings.saved"))}
            aria-label={t("settings.streakMin")} className="flex-1" />
          <span className="w-16 text-right font-display text-2xl font-semibold text-accent">{minimo}%</span>
        </div>
      </Section>

      <Section title={t("settings.tasks")} action={
        <Button size="sm" variant="outline" onClick={() => openNew()}><Plus /> {t("tasks.new")}</Button>
      }>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("settings.noTasks")}</p>
        ) : (
          <div className="space-y-5">
          {(["diaria", "semanal", "mensal", "unica"] as const).map((tp) => {
            const group = tasks.filter((x) => x.tipo_periodo === tp);
            if (group.length === 0) return null;
            return (
          <div key={tp}>
          <h3 className="text-[13px] text-tertiary">{t(`settings.groups.${tp}`)}</h3>
          <ul className="divide-y divide-border">
            {group.map((task) => {
              const cat = task.category_id ? catById.get(task.category_id) : undefined;
              return (
                <li key={task.id} className="flex items-center gap-3 py-3">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: cat?.cor ?? "currentColor" }} />
                  <div className="min-w-0 flex-1">
                    <p className={task.ativa ? "truncate font-semibold" : "truncate font-semibold text-muted-foreground line-through"}>
                      {task.titulo}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {cat ? `${cat.emoji} ${cat.nome} · ` : ""}{t(`difficulty.${task.dificuldade}`)} · {recurrence(task)}
                    </p>
                  </div>
                  <Switch checked={task.ativa} aria-label={task.ativa ? t("tasks.pause") : t("tasks.resume")}
                    onCheckedChange={(v) => run(setActive.mutateAsync({ id: task.id, ativa: v }))} />
                  <Button size="icon" variant="ghost" aria-label={t("tasks.edit")} onClick={() => openEdit(task)}>
                    <Pencil />
                  </Button>
                </li>
              );
            })}
          </ul>
          </div>
            );
          })}
          </div>
        )}
      </Section>

      <Section title={t("settings.categories")} action={
        <Button size="sm" variant="outline" onClick={() => setCatDialog((s) => ({ open: true, cat: null, key: s.key + 1 }))}>
          <Plus /> {t("categories.new")}
        </Button>
      }>
        <ul className="grid gap-2 sm:grid-cols-2">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-lg bg-surface p-3">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: c.cor }} />
              <span className="text-xl">{c.emoji}</span>
              <span className="flex-1 truncate font-semibold">{c.nome}</span>
              <Button size="icon" variant="ghost" aria-label={t("categories.edit")}
                onClick={() => setCatDialog((s) => ({ open: true, cat: c, key: s.key + 1 }))}>
                <Pencil />
              </Button>
              <Button size="icon" variant="ghost" className="text-destructive" aria-label={t("common.delete")}
                onClick={() => window.confirm(t("categories.confirmDelete")) && run(delCat.mutateAsync(c.id))}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </Section>

      <Button variant="outline" size="lg" className="w-full text-destructive" onClick={signOut}>
        {t("settings.signOut")}
      </Button>

      <CategoryDialog key={catDialog.key} open={catDialog.open} category={catDialog.cat}
        onClose={() => setCatDialog((s) => ({ ...s, open: false }))} />
    </div>
  );
}
