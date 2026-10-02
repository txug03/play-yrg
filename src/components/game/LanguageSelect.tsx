import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { LANGS, type Lang } from "@/i18n";

const FLAGS: Record<Lang, string> = { "pt-PT": "🇵🇹", en: "🇬🇧" };

export function LanguageSelect({ value, onChange }: { value: string; onChange: (l: Lang) => void }) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t("settings.language")} className="flex flex-wrap gap-2">
      {LANGS.map((l) => (
        <Button
          key={l}
          type="button"
          role="radio"
          aria-checked={value === l}
          variant="chip"
          data-active={value === l}
          onClick={() => onChange(l)}
        >
          <span aria-hidden>{FLAGS[l]}</span>
          {t(`languages.${l === "pt-PT" ? "pt" : "en"}`)}
        </Button>
      ))}
    </div>
  );
}
