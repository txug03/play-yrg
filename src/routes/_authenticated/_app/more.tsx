import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BarChart3, Bell, ChevronRight, Lock, Settings, ShoppingBag, Skull, User } from "lucide-react";
import { pageHead } from "@/lib/head";

const LINKS = [
  { to: "/profile", icon: User, key: "nav.profile" },
  { to: "/shop", icon: ShoppingBag, key: "nav.shop" },
  { to: "/statistics", icon: BarChart3, key: "nav.statistics" },
  { to: "/boss", icon: Skull, key: "boss.title" },
  { to: "/settings", icon: Settings, key: "nav.settings" },
  { to: "/notifications", icon: Bell, key: "notif.title" },
  { to: "/privacy", icon: Lock, key: "social.privacy.title" },
] as const;

export const Route = createFileRoute("/_authenticated/_app/more")({
  head: () => pageHead("meta.moreTitle"),
  component: MorePage,
});

function MorePage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">{t("nav.more")}</h1>
      <nav className="space-y-2" aria-label={t("nav.more")}>
        {LINKS.map(({ to, icon: Icon, key }) => (
          <Link key={to} to={to} className="flex h-16 items-center gap-4 rounded-2xl border border-border bg-card px-4 transition-colors hover:bg-surface-raised">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-accent"><Icon className="size-5" /></span>
            <span className="flex-1 font-semibold">{t(key)}</span>
            <ChevronRight className="text-muted-foreground" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
