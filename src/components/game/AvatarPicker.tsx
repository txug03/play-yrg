import { useTranslation } from "react-i18next";
import { AVATARS } from "@/lib/game";
import { cn } from "@/lib/utils";

export function AvatarPicker({ value, onChange }: { value: string; onChange: (a: string) => void }) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t("profile.avatar")} className="grid grid-cols-8 gap-2">
      {AVATARS.map((a) => (
        <button
          key={a}
          type="button"
          role="radio"
          aria-checked={value === a}
          onClick={() => onChange(a)}
          className={cn(
            "grid aspect-square place-items-center rounded-xl border border-input bg-surface text-2xl transition-all hover:bg-surface-raised",
            value === a && "border-accent bg-surface-raised shadow-glow-cyan animate-pop",
          )}
        >
          {a}
        </button>
      ))}
    </div>
  );
}
