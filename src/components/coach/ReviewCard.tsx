import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAiStatus } from "@/hooks/use-social";
import { coachWeeklyReview } from "@/lib/coach.functions";
import { cn } from "@/lib/utils";
import { coachErrorKey as errKey } from "./errors";

export function CoachReviewCard({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const reviewFn = useServerFn(coachWeeklyReview);
  const { data: status } = useAiStatus();
  const week = status?.review_week;
  const { data: review } = useQuery({
    queryKey: ["coach", "review", week],
    enabled: !!week,
    queryFn: async () => {
      const { data } = await supabase.from("ai_weekly_reviews").select("conteudo").eq("semana_inicio", week ?? "").maybeSingle();
      return (data?.conteudo ?? null) as { bem: string; falhas: string; ajuste: string } | null;
    },
  });
  const gen = useMutation({
    mutationFn: () => reviewFn(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach", "review"] }),
    onError: (e) => toast.error(t(errKey(e))),
    onSettled: () => qc.invalidateQueries({ queryKey: ["ai-status"] }),
  });
  if (!status?.consent) return null;
  return (
    <section className={cn("rounded-3xl border border-border bg-card p-5", compact && "bg-surface")}>
      <h2 className="font-display text-lg font-semibold">🧭 {t("coach.reviewTitle")}</h2>
      {review ? (
        <dl className="mt-3 space-y-3 text-sm">
          {(["bem", "falhas", "ajuste"] as const).map((k) => (
            <div key={k}>
              <dt className="text-xs uppercase tracking-widest text-accent">{t(`coach.review.${k}`)}</dt>
              <dd className="mt-1 whitespace-pre-wrap">{review[k]}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">{t("coach.reviewHint")}</p>
          <Button className="mt-3" variant="neon" size="sm" disabled={gen.isPending} onClick={() => gen.mutate()}>
            {gen.isPending ? t("coach.thinking") : t("coach.reviewCta")}
          </Button>
        </>
      )}
    </section>
  );
}

