import { useTranslation } from "react-i18next";
import { enGB, pt } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";

const toLocal = (iso: string) => {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Single-date calendar that speaks ISO dates (yyyy-mm-dd), Monday first, in the app language. */
export function DateCalendar({ value, onChange, min }: { value: string | null; onChange: (iso: string) => void; min?: string }) {
  const { i18n } = useTranslation();
  const selected = value ? toLocal(value) : undefined;
  return (
    <Calendar
      mode="single"
      weekStartsOn={1}
      locale={i18n.language.startsWith("pt") ? pt : enGB}
      {...(selected ? { selected, defaultMonth: selected } : {})}
      {...(min ? { disabled: { before: toLocal(min) } } : {})}
      onSelect={(d) => { if (d) onChange(toIso(d)); }}
    />
  );
}
