import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, getThemePref, type ThemePref } from "@/lib/theme";
import { cn } from "@/lib/utils";

function useThemePref() {
  const [pref, setPref] = useState<ThemePref>("dark");
  useEffect(() => {
    setPref(getThemePref());
    const sync = () => setPref(getThemePref());
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onSys = () => getThemePref() === "system" && applyTheme("system");
    window.addEventListener("yrg-theme", sync);
    mq.addEventListener("change", onSys);
    return () => {
      window.removeEventListener("yrg-theme", sync);
      mq.removeEventListener("change", onSys);
    };
  }, []);
  return [pref, (p: ThemePref) => { applyTheme(p); setPref(p); }] as const;
}

const OPTIONS = [
  { v: "dark", icon: Moon, key: "settings.themeDark" },
  { v: "light", icon: Sun, key: "settings.themeLight" },
  { v: "system", icon: Monitor, key: "settings.themeSystem" },
] as const;

/** Segmented Dark / Light / System selector. */
export function ThemeSelect() {
  const { t } = useTranslation();
  const [pref, set] = useThemePref();
  return (
    <div role="radiogroup" aria-label={t("settings.theme")} className="inline-flex rounded-md border border-border p-1">
      {OPTIONS.map(({ v, icon: Icon, key }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={pref === v}
          onClick={() => set(v)}
          className={cn(
            "flex h-10 items-center gap-2 rounded-[8px] px-3 text-sm text-muted-foreground transition-colors hover:text-foreground",
            pref === v && "bg-secondary text-foreground",
          )}
        >
          <Icon className="size-4" strokeWidth={1.5} />
          {t(key)}
        </button>
      ))}
    </div>
  );
}

/** Discreet sun/moon icon button toggling dark ↔ light. */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [pref, set] = useThemePref();
  const isDark = pref === "dark" || (pref === "system" && typeof window !== "undefined" && document.documentElement.classList.contains("dark"));
  return (
    <button
      type="button"
      onClick={() => set(isDark ? "light" : "dark")}
      aria-label={t("settings.toggleTheme")}
      className={cn("grid h-11 w-11 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", className)}
    >
      {isDark ? <Sun className="size-[18px]" strokeWidth={1.5} /> : <Moon className="size-[18px]" strokeWidth={1.5} />}
    </button>
  );
}
