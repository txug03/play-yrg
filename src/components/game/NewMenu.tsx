import { useTranslation } from "react-i18next";
import { ListPlus, Plus, Target } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTaskDialog } from "./TaskDialog";

/** "+" button offering New task / New goal. */
export function NewMenu({ fab, className, ...rest }: { fab?: boolean } & ButtonProps) {
  const { t } = useTranslation();
  const { openNew, openNewGoal } = useTaskDialog();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="neon" size={fab ? "icon" : "default"} aria-label={t("tasks.newMenu")} className={className} {...rest}>
          <Plus className={fab ? "!size-7" : undefined} />
          {!fab && t("tasks.newMenu")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52 rounded-xl">
        <DropdownMenuItem onSelect={() => openNew()} className="h-11 gap-2">
          <ListPlus className="size-4" /> {t("tasks.new")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={openNewGoal} className="h-11 gap-2">
          <Target className="size-4" /> {t("goals.new")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
