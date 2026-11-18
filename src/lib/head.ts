import i18n from "@/i18n";

/** Shared head() meta for signed-in pages, using translated title/description keys. */
export function pageHead(titleKey: string, descKey = "meta.appDescription") {
  const title = i18n.t(titleKey);
  const description = i18n.t(descKey);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
