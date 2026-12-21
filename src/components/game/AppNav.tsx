import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BarChart3, Bot, CalendarDays, Menu, Plus, Settings, ShoppingBag, Sun, Target, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isPathEnabled } from "@/config/features";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeControls";

const ALL_ITEMS = [
  { to: "/today", icon: Sun, key: "nav.today" },
  { to: "/agenda", icon: CalendarDays, key: "nav.agenda" },
  { to: "/goals", icon: Target, key: "nav.goals" },
  { to: "/friends", icon: Users, key: "nav.friends" },
  { to: "/coach", icon: Bot, key: "nav.coach" },
  { to: "/shop", icon: ShoppingBag, key: "nav.shop" },
  { to: "/profile", icon: User, key: "nav.profile" },
  { to: "/statistics", icon: BarChart3, key: "nav.statistics" },
  { to: "/settings", icon: Settings, key: "nav.settings" },
] as const;
export const ITEMS = ALL_ITEMS.filter((i) => isPathEnabled(i.to));

// Mobile keeps at most 5 items; Coach, Profile, Shop, Statistics and Settings live under "More".
export const MOBILE_ITEMS = [
  { to: "/today", icon: Sun, key: "nav.today" },
  { to: "/agenda", icon: CalendarDays, key: "nav.agenda" },
  { to: "/goals", icon: Target, key: "nav.goals" },
  { to: "/friends", icon: Users, key: "nav.friends" },
  { to: "/more", icon: Menu, key: "nav.more" },
] as const;

export function SideNav({ onNewTask }: { onNewTask: () => void }) {
  const { t } = useTranslation();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-sidebar-border bg-sidebar p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] md:flex lg:w-[232px] lg:p-4 lg:pt-[calc(env(safe-area-inset-top)+1rem)]">
      <Logo className="mb-8 justify-center lg:justify-start" compact />
      <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-0.5">
        {ITEMS.map(({ to, icon: Icon, key }) => (
          <Link
            key={to}
            to={to}
            className="flex h-11 items-center justify-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-foreground lg:justify-start"
            activeProps={{ className: "bg-sidebar-accent !text-sidebar-foreground" }}
            aria-label={t(key)}
          >
            <Icon className="size-[18px]" strokeWidth={1.5} />
            <span className="hidden lg:inline">{t(key)}</span>
          </Link>
        ))}
      </nav>
      <ThemeToggle className="mb-2 self-center lg:self-start" />
      <Button variant="neon" onClick={onNewTask} className="w-full" aria-label={t("tasks.new")}>
        <Plus />
        <span className="hidden lg:inline">{t("tasks.new")}</span>
        <kbd className="ml-auto hidden rounded border border-primary-foreground/20 px-1.5 text-xs font-normal opacity-70 lg:inline">N</kbd>
      </Button>
    </aside>
  );
}

export function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {MOBILE_ITEMS.map(({ to, icon: Icon, key }) => (
        <Link
          key={to}
          to={to}
          className="group relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 text-[11px] text-tertiary transition-colors duration-150"
          activeProps={{ className: "!text-foreground is-active" }}
        >
          <span aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-foreground opacity-0 group-[.is-active]:opacity-100" />
          <Icon className="size-[22px]" strokeWidth={1.5} />
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}
