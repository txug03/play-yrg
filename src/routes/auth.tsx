import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import i18n, { applyLanguage } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/game/Logo";
import { LanguageSelect } from "@/components/game/LanguageSelect";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.authTitle") },
      { name: "description", content: i18n.t("meta.authDescription") },
      { property: "og:title", content: i18n.t("meta.authTitle") },
      { property: "og:description", content: i18n.t("meta.authDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t, i18n: i } = useTranslation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/today" });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { idioma: i.language } },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/today" });
        else setSent(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      toast.error(/invalid login/i.test(msg) ? t("auth.invalid") : t("auth.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-5 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
        <Logo />
        {sent ? (
          <div className="space-y-3 text-center">
            <p className="text-5xl" aria-hidden>📬</p>
            <h1 className="text-2xl font-semibold">{t("auth.checkEmailTitle")}</h1>
            <p className="text-muted-foreground">{t("auth.checkEmailText", { email })}</p>
            <Button variant="outline" onClick={() => { setSent(false); setMode("signin"); }}>
              {t("auth.backToSignIn")}
            </Button>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-[22px] sm:text-[32px] font-semibold">{mode === "signin" ? t("auth.signInTitle") : t("auth.signUpTitle")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{t("app.slogan")}</p>
            </div>
            <LanguageSelect value={i.language} onChange={applyLanguage} />
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t("auth.email")}</Label>
                <Input id="email" type="email" autoComplete="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <Input id="password" type="password" required minLength={6}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl" />
              </div>
              <Button type="submit" variant="neon" size="lg" className="w-full" disabled={loading}>
                {mode === "signin" ? t("auth.signIn") : t("auth.signUp")}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              {mode === "signin" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
              <button type="button" className="font-semibold text-accent hover:underline"
                onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
                {mode === "signin" ? t("auth.signUp") : t("auth.signIn")}
              </button>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
