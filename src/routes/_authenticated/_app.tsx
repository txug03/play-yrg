import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { equippedOf, useProfile } from "@/hooks/use-game";
import { applyLanguage, isLang } from "@/i18n";
import { BottomNav, SideNav } from "@/components/game/AppNav";
import { TaskDialogProvider, useTaskDialog } from "@/components/game/TaskDialog";
import { StreakBrokenDialog } from "@/components/game/StreakBrokenDialog";
import { CelebrationProvider } from "@/components/game/Celebrations";
import { WeeklySummary } from "@/components/game/WeeklySummary";
import { ProgressionSync } from "@/components/progression/ProgressionSync";
import { AppBadge } from "@/components/pwa/AppBadge";

export const Route = createFileRoute("/_authenticated/_app")({
  component: AppLayout,
});

function AppLayout() {
  return (
    <CelebrationProvider>
      <TaskDialogProvider>
        <Shell />
      </TaskDialogProvider>
    </CelebrationProvider>
  );
}

function Shell() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const { openNew } = useTaskDialog();
  const synced = useRef(false);
  const [broken, setBroken] = useState<{ lost: number } | null>(null);

  useEffect(() => {
    if (!profile) return;
    if (!profile.onboarded) navigate({ to: "/onboarding", replace: true });
    if (isLang(profile.idioma)) applyLanguage(profile.idioma);
  }, [profile, navigate]);

  const theme = equippedOf(profile).tema?.replace("theme_", "");
  useEffect(() => {
    const root = document.documentElement;
    if (theme) root.dataset["theme"] = theme;
    else delete root.dataset["theme"];
    return () => {
      delete root.dataset["theme"];
    };
  }, [theme]);

  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    void supabase.rpc("sync_streak").then(({ data }) => {
      const r = data as { broken?: boolean; lost?: number } | null;
      if (r?.broken) setBroken({ lost: r.lost ?? 0 });
      qc.invalidateQueries({ queryKey: ["profile"] });
    });
  }, [qc]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (el.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        openNew();
      }
    };
    window.addEventListener("keydown", onKey);
    // Manifest shortcut "Nova tarefa" opens /today?new=1
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") {
      params.delete("new");
      window.history.replaceState(null, "", window.location.pathname + (params.size ? `?${params}` : ""));
      openNew();
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [openNew]);

  return (
    <div className="min-h-screen">
      <ProgressionSync />
      <AppBadge />
      <SideNav onNewTask={openNew} />
      <main className="pb-28 md:pb-10 md:pl-20 lg:pl-64">
        <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 md:pt-8">
          <Outlet />
        </div>
      </main>
      <BottomNav />
      <StreakBrokenDialog
        open={!!broken}
        lost={broken?.lost ?? 0}
        record={profile?.streak_recorde ?? 0}
        onClose={() => setBroken(null)}
      />
      {profile && !broken && <WeeklySummary profile={profile} />}
    </div>
  );
}
