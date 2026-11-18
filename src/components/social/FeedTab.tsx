import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useFormat } from "@/hooks/use-format";
import { REACTIONS, useFeed, useReact, type FeedEvent } from "@/hooks/use-social";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./Bits";

function eventText(e: FeedEvent, t: TFunction) {
  if (e.tipo === "nivel") return t("social.feed.level", { level: e.dados.nivel ?? 0 });
  if (e.tipo === "streak") return t("social.feed.streak", { days: e.dados.dias ?? 0 });
  if (e.tipo === "objetivo") return t("social.feed.goal", { size: t(`goals.sizes.${e.dados.tamanho ?? "medio"}`).toLowerCase() });
  return t("social.feed.duo");
}
const ICON: Record<FeedEvent["tipo"], string> = { nivel: "⬆️", streak: "🔥", objetivo: "🎯", duo: "🤝" };

export function FeedTab() {
  const { t, i18n } = useTranslation();
  const { num } = useFormat();
  const { data: events = [], isLoading } = useFeed();
  const react = useReact();
  const fmt = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
  const ago = (iso: string) => {
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 60) return fmt.format(-mins, "minute");
    if (mins < 1440) return fmt.format(-Math.round(mins / 60), "hour");
    return fmt.format(-Math.round(mins / 1440), "day");
  };
  if (isLoading) return <div className="h-48 animate-pulse rounded-xl bg-card" />;
  if (!events.length)
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center">
        <p className="text-4xl" aria-hidden>📣</p>
        <p className="mt-2 font-semibold">{t("social.feed.emptyTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("social.feed.emptyBody")}</p>
      </div>
    );
  return (
    <ul className="mx-auto max-w-2xl space-y-3">
      {events.map((e) => (
        <li key={e.id} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            <UserAvatar avatar={e.user.avatar} frame={e.user.moldura} />
            <div className="min-w-0 flex-1">
              <p>
                <span className="font-semibold">{e.me ? t("social.feed.you") : `@${e.user.username}`}</span>{" "}
                {eventText(e, t)} <span aria-hidden>{ICON[e.tipo]}</span>
              </p>
              <p className="text-xs text-muted-foreground">{ago(e.at)}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("social.feed.react")}>
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-pressed={e.mine === emoji}
                disabled={react.isPending}
                onClick={() => react.mutate({ event: e.id, emoji, current: e.mine })}
                className={cn("flex h-10 items-center gap-1 rounded-full border px-3 text-sm transition-all active:scale-95",
                  e.mine === emoji ? "border-accent bg-accent/15 " : "border-border bg-surface hover:bg-surface-raised")}
              >
                <span aria-hidden>{emoji}</span>
                {!!e.reactions[emoji] && <span className="font-semibold">{num(e.reactions[emoji] ?? 0)}</span>}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
