import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BarChart3, Bot, Menu, Plus, Settings, ShoppingBag, Sun, Target, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

const ITEMS = [
  { to: "/today", icon: Sun, key: "nav.today" },
  { to: "/goals", icon: Target, key: "nav.goals" },
  { to: "/friends", icon: Users, key: "nav.friends" },
  { to: "/coach", icon: Bot, key: "nav.coach" },
  { to: "/shop", icon: ShoppingBag, key: "nav.shop" },
  { to: "/profile", icon: User, key: "nav.profile" },
  { to: "/statistics", icon: BarChart3, key: "nav.statistics" },
  { to: "/settings", icon: Settings, key: "nav.settings" },
] as const;

// Mobile keeps at most 5 items; Profile, Shop, Statistics and Settings live under "More".
const MOBILE_ITEMS = [
  { to: "/today", icon: Sun, key: "nav.today" },
  { to: "/goals", icon: Target, key: "nav.goals" },
  { to: "/friends", icon: Users, key: "nav.friends" },
  { to: "/coach", icon: Bot, key: "nav.coach" },
  { to: "/more", icon: Menu, key: "nav.more" },
] as const;

export function SideNav({ onNewTask }: { onNewTask: () => void }) {
  const { t } = useTranslation();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-sidebar-border bg-sidebar p-3 md:flex lg:w-64 lg:p-5">
      <Logo className="mb-8 justify-center lg:justify-start" compact />
      <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-1.5">
        {ITEMS.map(({ to, icon: Icon, key }) => (
          <Link
            key={to}
            to={to}
            className="flex h-12 items-center justify-center gap-3 rounded-xl px-3 text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground lg:justify-start"
            activeProps={{ className: "bg-sidebar-accent !text-sidebar-foreground shadow-glow" }}
            aria-label={t(key)}
          >
            <Icon className="size-5" />
            <span className="hidden font-semibold lg:inline">{t(key)}</span>
          </Link>
        ))}
      </nav>
      <Button variant="neon" onClick={onNewTask} className="w-full" aria-label={t("tasks.new")}>
        <Plus />
        <span className="hidden lg:inline">{t("tasks.new")}</span>
        <kbd className="ml-auto hidden rounded bg-background/30 px-1.5 text-xs lg:inline">N</kbd>
      </Button>
    </aside>
  );
}

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sidebar-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {MOBILE_ITEMS.map(({ to, icon: Icon, key }) => (
        <Link
          key={to}
          to={to}
          className="flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-semibold text-muted-foreground"
          activeProps={{ className: "!text-accent" }}
        >
          <Icon className="size-6" />
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}
