import { useState, type ReactNode } from "react";
import type React from "react";
import { useTranslation } from "react-i18next";
import { Check, Clock, Pencil } from "lucide-react";
import type { Category, Task, ToggleResult } from "@/hooks/use-game";
import { cn } from "@/lib/utils";
import { equippedOf, useProfile } from "@/hooks/use-game";
import { EFFECT_EMOJI } from "./Economy";
import { playEffect } from "@/lib/effects";
import { playSound } from "@/lib/sounds";
import { isPreviewing } from "@/lib/cosmetic-runtime";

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
  /** Warning look (overdue one-off mission). */
  warn?: boolean;
  /** Extra controls before the edit button (e.g. Postpone). */
  actions?: ReactNode;
};

export function TaskItem({ task, category, done, onToggle, onEdit, extra, locked, xp, warn, actions }: Props) {
  const time = task.tipo_periodo === "unica" ? task.hora_agendada : task.hora_lembrete;
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [float, setFloat] = useState<{ id: number; xp: number; coins: number } | null>(null);
  const { data: profile } = useProfile();
  const eq = equippedOf(profile);

  async function handle(e: React.MouseEvent<HTMLButtonElement>) {
    if (pending || locked || isPreviewing()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    setPending(true);
    try {
      const res = await onToggle();
      if (res?.completed) {
        setFloat({ id: Date.now(), xp: res.xp_gained, coins: (res.coins ?? 0) + (res.bonus_coins ?? 0) });
        playSound(task.dificuldade === "dificil" || task.dificuldade === "epica" ? "checkEpic" : "check");
        playEffect("small", origin);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-secondary/60",
        warn && "bg-flame/5 ring-1 ring-flame/40",
      )}
    >
      <button
        type="button"
        onClick={handle}
        disabled={pending || locked}
        aria-pressed={done}
        aria-label={done ? t("today.uncheck", { title: task.titulo }) : t("today.check", { title: task.titulo })}
        className={cn(
          "relative grid h-11 w-11 shrink-0 place-items-center rounded-full",
          "before:absolute before:inset-[11px] before:rounded-full before:border-[1.5px] before:border-input before:transition-colors before:duration-150 hover:before:border-accent",
          done && "before:border-accent before:bg-accent animate-pop",
          pending && "opacity-60",
          locked && !done && "cursor-not-allowed opacity-40",
        )}
      >
        {done && <Check className="relative !size-3.5 text-accent-foreground" strokeWidth={3} />}
        {float && (
          <span
            key={float.id}
            onAnimationEnd={() => setFloat(null)}
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-[13px] font-semibold text-accent animate-float-up"
          >
            {eq.efeito && <span aria-hidden>{EFFECT_EMOJI[eq.efeito]} </span>}
            {t("today.xpGain", { xp: float.xp })}
            {float.coins > 0 && <span className="ml-1 text-foreground">{t("coins.gain", { n: float.coins })}</span>}
          </span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-[15px]", done && "text-tertiary line-through")}>{task.titulo}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {category && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: category.cor }} />
              {category.emoji} {category.nome}
            </span>
          )}
          <span className="font-display text-tertiary">+{xp ?? task.xp} XP</span>
          {extra}
          {time && <span className="inline-flex items-center gap-1"><Clock className="size-3" strokeWidth={1.5} />{time.slice(0, 5)}</span>}
        </div>
      </div>

      {actions}
      <button
        type="button"
        onClick={onEdit}
        aria-label={t("tasks.edit")}
        className="grid h-10 w-10 place-items-center rounded-md text-tertiary opacity-70 hover:bg-secondary hover:text-foreground group-hover:opacity-100"
      >
        <Pencil className="size-4" />
      </button>
    </li>
  );
}
