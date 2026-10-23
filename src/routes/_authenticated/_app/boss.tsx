import { createFileRoute } from "@tanstack/react-router";
import i18n from "@/i18n";
import { BossPage } from "@/components/progression/Boss";
export const Route = createFileRoute("/_authenticated/_app/boss")({
  head: () => ({
    meta: [
      { title: i18n.t("meta.bossTitle") },
      { name: "description", content: i18n.t("meta.bossDescription") },
      { property: "og:title", content: i18n.t("meta.bossTitle") },
      { property: "og:description", content: i18n.t("meta.bossDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BossPage,
});
