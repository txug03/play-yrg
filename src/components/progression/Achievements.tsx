import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Lock, Trophy } from "lucide-react";
import { useAchievements } from "@/hooks/use-progression";
import { useFormat } from "@/hooks/use-format";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgressBar } from "@/components/game/XpBar";
import { DataStatus } from "./Status";
export function Achievements() {
  const { t } = useTranslation();
  const { num, lang } = useFormat();
  const q = useAchievements();
  const [filter, setFilter] = useState("all");
  const items = q.data ?? [];
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Trophy className="text-foreground" />
          {t("achievements.title")}
        </h2>
        <span className="font-display text-accent">
          {num(items.filter((x) => x.unlocked_at).length)}/{num(items.length)}
        </span>
      </div>
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          {["all", "unlocked", "locked"].map((f) => (
            <TabsTrigger value={f} key={f}>
              {t(`achievements.filters.${f}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <DataStatus pending={q.isPending} error={q.error} retry={() => q.refetch()} />
      {[
        "first",
        "consistency",
        "productivity",
        "progression",
        "goals",
        "economy",
        "challenges",
      ].map((category) => {
        const list = items.filter(
          (x) =>
            x.category === category &&
            (filter === "all" || (filter === "unlocked" ? !!x.unlocked_at : !x.unlocked_at)),
        );
        if (!list.length) return null;
        return (
          <div key={category}>
            <h3 className="mb-3 text-sm text-muted-foreground uppercase tracking-normal">
              {t(`achievements.categories.${category}`)}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((a) => (
                <article
                  key={a.id}
                  className={`rounded-lg border p-4 ${a.unlocked_at ? "border-border bg-card" : "border-border bg-surface"}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`text-3xl ${a.unlocked_at ? "" : "grayscale opacity-50"}`}
                      aria-hidden
                    >
                      {a.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-display font-semibold">
                        {t(`achievements.items.${a.id}.name`)}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t(`achievements.items.${a.id}.desc`)}
                      </p>
                    </div>
                    {!a.unlocked_at && <Lock className="size-4 shrink-0 text-muted-foreground" />}
                  </div>
                  {a.unlocked_at ? (
                    <p className="mt-3 text-xs text-foreground">
                      {t("achievements.date", {
                        date: new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(
                          new Date(a.unlocked_at),
                        ),
                      })}
                    </p>
                  ) : (
                    <div className="mt-3">
                      <ProgressBar
                        value={(a.progress / a.target) * 100}
                        label={t("achievements.progress")}
                      />
                      <p className="mt-1 text-right text-xs text-muted-foreground">
                        {num(a.progress)}/{num(a.target)}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
