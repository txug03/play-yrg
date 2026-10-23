import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
export function DataStatus({
  pending,
  error,
  retry,
}: {
  pending?: boolean;
  error?: unknown;
  retry?: () => void;
}) {
  const { t } = useTranslation();
  if (pending)
    return (
      <div className="grid gap-3" role="status" aria-label={t("insights.loading")}>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  if (error)
    return (
      <div role="alert" className="border border-destructive/40 rounded-lg p-5 space-y-3">
        <p>{t("insights.error")}</p>
        <Button variant="outline" onClick={retry}>
          {t("common.retry")}
        </Button>
      </div>
    );
  return null;
}
