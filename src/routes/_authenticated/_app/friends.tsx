import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageHead } from "@/lib/head";
import { useFriends, usePartner } from "@/hooks/use-social";
import { FriendsTab } from "@/components/social/FriendsTab";
import { RankingTab } from "@/components/social/RankingTab";
import { FeedTab } from "@/components/social/FeedTab";
import { PartnerTab } from "@/components/social/PartnerTab";

type Tab = "friends" | "ranking" | "feed" | "partner";
const TABS: Tab[] = ["friends", "ranking", "feed", "partner"];

export const Route = createFileRoute("/_authenticated/_app/friends")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
  head: () => pageHead("meta.friendsTitle", "meta.friendsDescription"),
  component: FriendsPage,
});

function FriendsPage() {
  const { t } = useTranslation();
  const { tab = "friends" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useFriends();
  const { data: partner } = usePartner();
  const pending = (data?.incoming.length ?? 0);
  const partnerPending = partner?.incoming.length ?? 0;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[22px] sm:text-[32px] font-semibold sm:text-4xl">{t("nav.friends")}</h1>
        <p className="text-muted-foreground">{t("social.subtitle")}</p>
      </header>
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab }, replace: true })}>
        <TabsList className="grid h-auto w-full grid-cols-4 rounded-lg bg-surface p-1">
          {TABS.map((k) => (
            <TabsTrigger key={k} value={k} className="relative h-10 rounded-xl text-xs font-semibold sm:text-sm">
              {t(`social.tabs.${k}`)}
              {((k === "friends" && pending > 0) || (k === "partner" && partnerPending > 0)) && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" aria-label={t("social.pendingBadge")} />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="friends" className="mt-6"><FriendsTab /></TabsContent>
        <TabsContent value="ranking" className="mt-6"><RankingTab /></TabsContent>
        <TabsContent value="feed" className="mt-6"><FeedTab /></TabsContent>
        <TabsContent value="partner" className="mt-6"><PartnerTab /></TabsContent>
      </Tabs>
    </div>
  );
}
