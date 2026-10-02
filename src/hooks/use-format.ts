import { useTranslation } from "react-i18next";

export function useFormat() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  return {
    lang,
    num: (n: number) => new Intl.NumberFormat(lang).format(n),
    longDate: (tz: string) =>
      new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(
        new Date(),
      ),
  };
}
