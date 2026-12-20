import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { usePostponeTask } from "@/hooks/use-game";
import { formatDay, nextMonday } from "@/lib/agenda";
import { addDays } from "@/lib/game";
import { DateCalendar } from "./DateCalendar";

/** "Postpone" for an unfinished one-off mission: only moves its date, never gives or removes XP. */
export function PostponeMenu({ task, today }: { task: { id: string; titulo: string; data_agendada: string | null }; today: string }) {
  const { t, i18n } = useTranslation();
  const [pick, setPick] = useState(false);
  const postpone = usePostponeTask();

  async function move(date: string) {
    try {
      await postpone.mutateAsync({ id: task.id, date });
      toast.success(t("postpone.done", { date: formatDay(i18n.language, date, { weekday: "long", day: "numeric", month: "long" }) }));
      setPick(false);
    } catch {
      toast.error(t("errors.generic"));
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="outline" disabled={postpone.isPending}
            aria-label={t("postpone.aria", { title: task.titulo })} className="h-10 shrink-0 gap-1.5 px-2.5">
            <CalendarClock className="size-4" /> {t("postpone.label")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-xl">
          <DropdownMenuItem className="h-11" onSelect={() => void move(addDays(today, 1))}>{t("postpone.tomorrow")}</DropdownMenuItem>
          <DropdownMenuItem className="h-11" onSelect={() => void move(nextMonday(today))}>{t("postpone.nextMonday")}</DropdownMenuItem>
          <DropdownMenuItem className="h-11" onSelect={() => setPick(true)}>{t("postpone.pick")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={pick} onOpenChange={setPick}>
        <DialogContent className="w-auto rounded-xl border-border bg-card">
          <DialogHeader>
            <DialogTitle>{t("postpone.title")}</DialogTitle>
            <DialogDescription className="truncate">{task.titulo}</DialogDescription>
          </DialogHeader>
          <DateCalendar value={task.data_agendada} min={today} onChange={(d) => void move(d)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
