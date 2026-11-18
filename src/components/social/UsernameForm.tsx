import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { call, USERNAME_RE } from "@/hooks/use-social";

type Availability = "idle" | "checking" | "free" | "taken" | "invalid";

/** Username picker with live availability check (server validates again on save). */
export function UsernameForm({ initial, onSaved, submitLabel }: { initial: string; onSaved: (u: string) => void; submitLabel: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<Availability>("idle");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const v = value.trim();
    if (!v) return setState("idle");
    if (!USERNAME_RE.test(v)) return setState("invalid");
    setState("checking");
    const id = setTimeout(async () => {
      try {
        const ok = await call<boolean>("username_available", { _u: v });
        setState(ok ? "free" : "taken");
      } catch {
        setState("idle");
      }
    }, 350);
    return () => clearTimeout(id);
  }, [value]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state !== "free") return;
    setSaving(true);
    try {
      await call("set_username", { _u: value.trim() });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      onSaved(value.trim());
    } catch (err) {
      setState((err as Error).message === "username_taken" ? "taken" : "invalid");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Label htmlFor="username">{t("social.username.label")}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
        <Input
          id="username"
          value={value}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => setValue(e.target.value.replace(/\s/g, ""))}
          className="h-12 pl-8 pr-10 text-lg"
          aria-describedby="username-hint"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2" aria-hidden>
          {state === "checking" && <Loader2 className="size-5 animate-spin text-muted-foreground" />}
          {state === "free" && <Check className="size-5 text-success" />}
          {(state === "taken" || state === "invalid") && <X className="size-5 text-destructive" />}
        </span>
      </div>
      <p id="username-hint" role="status" className={state === "taken" || state === "invalid" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {state === "taken" ? t("social.username.taken") : state === "invalid" ? t("social.username.rules") : state === "free" ? t("social.username.free") : t("social.username.rules")}
      </p>
      <Button type="submit" variant="neon" size="lg" className="w-full" disabled={state !== "free" || saving}>
        {submitLabel}
      </Button>
    </form>
  );
}
