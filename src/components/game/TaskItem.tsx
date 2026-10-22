import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, Pencil } from "lucide-react";
import type { Category, Task, ToggleResult } from "@/hooks/use-game";
import { cn } from "@/lib/utils";
import { equippedOf, useProfile } from "@/hooks/use-game";
import { EFFECT_EMOJI, playCheckSound } from "./Economy";

type Props = {
  task: Task;
  category?: Category | undefined;
  done: boolean;
  onToggle: () => Promise<ToggleResult | undefined>;
  onEdit: () => void;
  /** Extra info line (e.g. "2/3 this week"). */
  extra?: ReactNode;
  /** Can't be checked right now (period reached / not due). */
  locked?: boolean;
  xp?: number;
};

export function TaskItem({ task, category, done, onToggle, onEdit, extra, locked, xp }: Props) {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [float, setFloat] = useState<{ id: number; xp: number; coins: number } | null>(null);
  const { data: profile } = useProfile();
  const eq = equippedOf(profile);

  async function handle() {
    if (pending || locked) return;
    setPending(true);
    try {
      const res = await onToggle();
      if (res?.completed) {
        setFloat({ id: Date.now(), xp: res.xp_gained, coins: (res.coins ?? 0) + (res.bonus_coins ?? 0) });
        playCheckSound(eq.som);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 rounded-2xl border border-border bg-card p-3 pl-4 transition-all sm:p-4",
        done && "border-success/40 bg-surface",
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-3 left-0 w-1 rounded-r-full"
        style={{ backgroundColor: category?.cor ?? "currentColor" }}
      />
      <button
        type="button"
        onClick={handle}
        disabled={pending || locked}
        aria-pressed={done}
        aria-label={done ? t("today.uncheck", { title: task.titulo }) : t("today.check", { title: task.titulo })}
        className={cn(
          "relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-input transition-all hover:border-accent sm:h-14 sm:w-14",
          done && "border-transparent bg-gradient-xp shadow-glow animate-pop",
          pending && "opacity-60",
          locked && !done && "cursor-not-allowed opacity-40",
        )}
      >
        {done && <Check className="!size-7 text-primary-foreground" strokeWidth={3} />}
        {float && (
          <span
            key={float.id}
            onAnimationEnd={() => setFloat(null)}
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-lg font-bold text-cyan animate-float-up"
          >
            {eq.efeito && <span aria-hidden>{EFFECT_EMOJI[eq.efeito]} </span>}
            {t("today.xpGain", { xp: float.xp })}
            {float.coins > 0 && <span className="ml-1 text-gold">{t("coins.gain", { n: float.coins })}</span>}
          </span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold", done && "text-muted-foreground line-through")}>{task.titulo}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {category && (
            <span>
              {category.emoji} {category.nome}
            </span>
          )}
          <span className="font-display font-semibold text-accent">+{xp ?? task.xp} XP</span>
          {extra}
          {task.hora_lembrete && <span>⏰ {task.hora_lembrete.slice(0, 5)}</span>}
        </div>
      </div>

      <button
        type="button"
        onClick={onEdit}
        aria-label={t("tasks.edit")}
        className="grid h-10 w-10 place-items-center rounded-lg text-muted-foreground opacity-70 hover:bg-secondary hover:text-foreground group-hover:opacity-100"
      >
        <Pencil className="size-4" />
      </button>
    </li>
  );
}
