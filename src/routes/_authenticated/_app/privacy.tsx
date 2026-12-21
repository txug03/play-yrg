import { FEATURES } from "@/config/features";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useProfile, useUserId } from "@/hooks/use-game";
import { call, useFriends, useSocialAction } from "@/hooks/use-social";
import { pageHead } from "@/lib/head";
import { UsernameForm } from "@/components/social/UsernameForm";
import { UserAvatar } from "@/components/social/Bits";

export const Route = createFileRoute("/_authenticated/_app/privacy")({
  head: () => pageHead("meta.privacyTitle", FEATURES.coachIA ? "meta.privacyDescription" : "meta.privacyDescriptionBasic"),
  component: PrivacyPage,
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function PrivacyPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const uid = useUserId();
  const { data: profile } = useProfile();
  const { data: friends } = useFriends();
  const unblock = useSocialAction<{ _user: string }>("unblock_user");
  const [editing, setEditing] = useState(false);
  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-card" />;

  async function patch(p: { visibilidade_perfil?: string; mostrar_nos_rankings?: boolean }) {
    const { error } = await supabase.from("profiles").update(p).eq("id", uid);
    if (error) {
      toast.error(t("errors.generic"));
      return;
    }
    await qc.invalidateQueries({ queryKey: ["profile"] });
    qc.invalidateQueries({ queryKey: ["leaderboard"] });
  }

  async function consent(on: boolean, del = false) {
    try {
      await call("set_ai_consent", { _on: on, _delete_history: del });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["ai-status"] });
      qc.invalidateQueries({ queryKey: ["coach"] });
      toast.success(t(del ? "coach.historyDeleted" : on ? "coach.consentOn" : "coach.consentOff"));
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("social.privacy.title")}</h1>

      <Section title={t("social.username.label")}>
        {editing ? (
          <UsernameForm initial={profile.username ?? ""} submitLabel={t("common.save")} onSaved={() => { setEditing(false); toast.success(t("social.username.saved")); }} />
        ) : (
          <div className="flex items-center gap-3">
            <p className="flex-1 font-display text-2xl font-semibold">@{profile.username}</p>
            <Button variant="outline" onClick={() => setEditing(true)}>{t("social.username.change")}</Button>
          </div>
        )}
      </Section>

      <Section title={t("social.privacy.visibility")}>
        <div role="radiogroup" aria-label={t("social.privacy.visibility")} className="grid gap-2 sm:grid-cols-2">
          {(["amigos", "privado"] as const).map((v) => (
            <button key={v} role="radio" aria-checked={profile.visibilidade_perfil === v} onClick={() => patch({ visibilidade_perfil: v })}
              className={`rounded-lg border p-4 text-left transition-colors ${profile.visibilidade_perfil === v ? "border-accent bg-accent/10" : "border-border bg-surface hover:bg-surface-raised"}`}>
              <p className="font-semibold">{t(`social.privacy.${v}`)}</p>
              <p className="text-xs text-muted-foreground">{t(`social.privacy.${v}Hint`)}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold">{t("social.privacy.rankings")}</p>
            <p className="text-xs text-muted-foreground">{t("social.privacy.rankingsHint")}</p>
          </div>
          <Switch checked={profile.mostrar_nos_rankings} aria-label={t("social.privacy.rankings")} onCheckedChange={(v) => patch({ mostrar_nos_rankings: v })} />
        </div>
        <p className="mt-4 rounded-lg bg-surface p-3 text-xs text-muted-foreground">🔒 {t("social.privacy.never")}</p>
      </Section>

      <Section title={t("social.privacy.blocked")}>
        {friends?.blocked.length ? (
          <ul className="space-y-2">
            {friends.blocked.map((u) => (
              <li key={u.id} className="flex items-center gap-3">
                <UserAvatar avatar={u.avatar} frame={u.moldura} />
                <span className="flex-1 font-semibold">@{u.username}</span>
                <Button size="sm" variant="outline" onClick={() => unblock.mutate({ _user: u.id })}>{t("social.privacy.unblock")}</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("social.privacy.noBlocked")}</p>
        )}
      </Section>

      {FEATURES.coachIA && (
        <Section title={t("coach.privacyTitle")}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{t("coach.consentLabel")}</p>
              <p className="text-xs text-muted-foreground">{t("coach.consentHint")}</p>
            </div>
            <Switch checked={profile.ia_consentimento} aria-label={t("coach.consentLabel")} onCheckedChange={(v) => consent(v)} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" className="text-destructive" onClick={() => window.confirm(t("coach.confirmDelete")) && consent(profile.ia_consentimento, true)}>
              {t("coach.deleteHistory")}
            </Button>
            <Button asChild variant="ghost"><Link to="/coach">{t("nav.coach")}</Link></Button>
          </div>
        </Section>
      )}
    </div>
  );
}
