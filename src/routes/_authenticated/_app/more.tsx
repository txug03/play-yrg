import { createFileRoute, Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/game/ThemeControls";
import { useTranslation } from "react-i18next";
import { BarChart3, Bell, Bot, ChevronRight, Lock, Settings, ShoppingBag, Skull, User } from "lucide-react";
import { pageHead } from "@/lib/head";
import { isPathEnabled } from "@/config/features";

const ALL_LINKS = [
  { to: "/coach", icon: Bot, key: "nav.coach" },
  { to: "/profile", icon: User, key: "nav.profile" },
  { to: "/shop", icon: ShoppingBag, key: "nav.shop" },
  { to: "/statistics", icon: BarChart3, key: "nav.statistics" },
  { to: "/boss", icon: Skull, key: "boss.title" },
  { to: "/settings", icon: Settings, key: "nav.settings" },
  { to: "/notifications", icon: Bell, key: "notif.title" },
  { to: "/privacy", icon: Lock, key: "social.privacy.title" },
] as const;
const LINKS = ALL_LINKS.filter((l) => isPathEnabled(l.to));

export const Route = createFileRoute("/_authenticated/_app/more")({
  head: () => pageHead("meta.moreTitle"),
  component: MorePage,
});

function MorePage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold">{t("nav.more")}</h1>
        <ThemeToggle />
      </div>
      <nav className="space-y-2" aria-label={t("nav.more")}>
        {LINKS.map(({ to, icon: Icon, key }) => (
          <Link key={to} to={to} className="flex h-16 items-center gap-4 rounded-lg border border-border bg-card px-4 transition-colors hover:bg-surface-raised">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-accent"><Icon className="size-5" /></span>
            <span className="flex-1 font-semibold">{t(key)}</span>
            <ChevronRight className="text-muted-foreground" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
