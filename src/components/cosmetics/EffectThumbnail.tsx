import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bolt, Circle, Coins, Flower2, PartyPopper, Snowflake, Sparkles, Star, type LucideIcon } from "lucide-react";
import { effectKeyOf } from "@/lib/effects";
import { cn } from "@/lib/utils";

type Ctx = CanvasRenderingContext2D;
/** Draws one frame of a thumbnail at phase t (0..1 of the loop). Max ~20 particles. */
type Painter = (c: Ctx, w: number, h: number, t: number, accent: string) => void;

const N = 16;
const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const frac = (x: number) => x - Math.floor(x);
const fade = (k: number) => Math.max(0, Math.min(1, k < 0.2 ? k / 0.2 : (1 - k) / 0.8));

const CONFETTI = ["#B58BFF", "#7FD4C1", "#FFD66B", "#F29BB8", "#9FC7FF"];

const PAINTERS: Record<string, Painter> = {
  confetti: (c, w, h, t) => {
    for (let i = 0; i < 18; i++) {
      const k = frac(t + rnd(i));
      const x = rnd(i, 2) * w + Math.sin(k * 6 + i) * 6;
      const y = -6 + k * (h + 12);
      c.save(); c.translate(x, y); c.rotate(k * 8 + i);
      c.fillStyle = CONFETTI[i % CONFETTI.length]!; c.fillRect(-3, -1.8, 6, 3.6); c.restore();
    }
  },
  sparks: (c, w, h, t) => {
    for (let i = 0; i < N; i++) {
      const k = frac(t + rnd(i) * 0.5);
      const a = (i / N) * Math.PI * 2 + rnd(i, 3);
      const r = k * Math.min(w, h) * 0.48;
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r + k * k * 10;
      c.globalAlpha = 1 - k; c.strokeStyle = "#FFC94A"; c.lineWidth = 2; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6); c.stroke();
    }
    c.globalAlpha = 1; dot(c, w / 2, h / 2, 4, "#FFE08A");
  },
  coins: (c, w, h, t) => {
    for (let i = 0; i < 10; i++) {
      const k = frac(t + rnd(i));
      const x = (0.08 + 0.84 * rnd(i, 4)) * w + Math.sin(k * 8 + i) * 5;
      const y = -10 + k * (h + 20);
      const sx = Math.abs(Math.cos(k * 6 + i)) * 0.6 + 0.4;
      c.save(); c.translate(x, y); c.scale(sx, 1);
      c.fillStyle = "#E8B84B"; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
      c.strokeStyle = "#A87A1E"; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = "#FFF1B8"; c.beginPath(); c.arc(-2, -2, 1.8, 0, 7); c.fill(); c.restore();
    }
  },
  snow: (c, w, h, t) => {
    for (let i = 0; i < 18; i++) {
      const k = frac(t * 0.6 + rnd(i));
      const x = rnd(i, 5) * w + Math.sin(k * 5 + i) * 6;
      dot(c, x, -4 + k * (h + 8), 1.5 + rnd(i, 6) * 2.2, "#FFFFFF", "#8AA4BF");
    }
  },
  petals: (c, w, h, t) => {
    for (let i = 0; i < 12; i++) {
      const k = frac(t * 0.8 + rnd(i));
      const x = rnd(i, 7) * w + Math.sin(k * 6 + i) * 10;
      c.save(); c.translate(x, -6 + k * (h + 12)); c.rotate(k * 6 + i);
      c.fillStyle = "#F29BB8"; c.beginPath(); c.ellipse(0, 0, 5, 2.6, 0, 0, 7); c.fill(); c.restore();
    }
  },
  fireworks: (c, w, h, t) => {
    const bursts = [[0.3, 0.4, "#B58BFF", 0], [0.7, 0.35, "#7FD4C1", 0.5]] as const;
    for (const [bx, by, col, off] of bursts) {
      const k = frac(t + off);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = k * Math.min(w, h) * 0.32;
        c.globalAlpha = 1 - k; dot(c, bx * w + Math.cos(a) * r, by * h + Math.sin(a) * r + k * 6, 2.2, col);
      }
    }
    c.globalAlpha = 1;
  },
  shooting_stars: (c, w, h, t) => {
    for (let i = 0; i < 4; i++) {
      const k = frac(t + i / 4);
      const sx = rnd(i, 8) * w * 0.6, sy = rnd(i, 9) * h * 0.4;
      const x = sx + k * w * 0.7, y = sy + k * h * 0.7;
      const g = c.createLinearGradient(x - 26, y - 26, x, y);
      g.addColorStop(0, "rgba(159,199,255,0)"); g.addColorStop(1, "#E8F1FF");
      c.globalAlpha = fade(k); c.strokeStyle = g; c.lineWidth = 2.4; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - 26, y - 26); c.lineTo(x, y); c.stroke();
      dot(c, x, y, 2.2, "#FFFFFF");
    }
    c.globalAlpha = 1;
  },
  lightning: (c, w, h, t) => {
    const flash = [0.05, 0.12, 0.55].some((p) => t > p && t < p + 0.05);
    c.fillStyle = "rgba(120,180,255,0.18)"; if (flash) c.fillRect(0, 0, w, h);
    for (const side of [0, 1]) {
      c.globalAlpha = flash ? 1 : 0.35;
      c.strokeStyle = "#5FB2FF"; c.lineWidth = 2.2; c.lineJoin = "round";
      c.beginPath();
      let x = side ? w - 10 : 10, y = 2;
      c.moveTo(x, y);
      for (let s = 1; s <= 5; s++) { x += (s % 2 ? 8 : -8) * (side ? -1 : 1); y = (s / 5) * (h - 4); c.lineTo(x, y); }
      c.stroke();
    }
    c.globalAlpha = 1;
  },
  bubbles: (c, w, h, t) => {
    for (let i = 0; i < 12; i++) {
      const k = frac(t * 0.7 + rnd(i));
      const r = 3 + rnd(i, 10) * 5;
      const x = rnd(i, 11) * w + Math.sin(k * 6 + i) * 4, y = h + r - k * (h + 2 * r);
      c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
      const rr = k > 0.85 ? r * (1 + (k - 0.85) * 4) : r;
      c.strokeStyle = "#5FC8E8"; c.lineWidth = 1.4; c.fillStyle = "rgba(159,231,255,0.25)";
      c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.stroke();
      dot(c, x - rr / 3, y - rr / 3, 1, "#FFFFFF");
    }
    c.globalAlpha = 1;
  },
  shockwave: (c, w, h, t, accent) => {
    for (let i = 0; i < 3; i++) {
      const k = frac(t + i / 3);
      c.globalAlpha = 1 - k; c.strokeStyle = accent; c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath(); c.arc(w / 2, h / 2, 4 + k * Math.max(w, h) * 0.5, 0, 7); c.stroke();
    }
    c.globalAlpha = 1; dot(c, w / 2, h / 2, 5, accent);
  },
  stars: (c, w, h, t) => emojiBurst(c, w, h, t, "✨"),
  hearts: (c, w, h, t) => emojiRise(c, w, h, t, "💖"),
  fire: (c, w, h, t) => emojiRise(c, w, h, t, "🔥"),
};

function dot(c: Ctx, x: number, y: number, r: number, fill: string, stroke?: string) {
  c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 0.6; c.stroke(); }
}
function emojiBurst(c: Ctx, w: number, h: number, t: number, e: string) {
  c.font = "14px serif"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 10; i++) {
    const k = frac(t + rnd(i) * 0.4), a = (i / 10) * Math.PI * 2, r = k * Math.min(w, h) * 0.45;
    c.globalAlpha = 1 - k; c.fillText(e, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
  }
  c.globalAlpha = 1;
}
function emojiRise(c: Ctx, w: number, h: number, t: number, e: string) {
  c.font = "14px serif"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i < 10; i++) {
    const k = frac(t + rnd(i));
    c.globalAlpha = fade(k); c.fillText(e, rnd(i, 12) * w * 0.9 + w * 0.05, h + 8 - k * (h + 16));
  }
  c.globalAlpha = 1;
}

const ICONS: Record<string, LucideIcon> = {
  confetti: PartyPopper, sparks: Sparkles, coins: Coins, snow: Snowflake, petals: Flower2, fireworks: Sparkles,
  shooting_stars: Star, lightning: Bolt, bubbles: Circle, shockwave: Circle, stars: Star,
};

const LOOP_MS = 2400;

/** Small, contained, looping preview of a shop effect. Runs only while visible. */
export function EffectThumbnail({ effect, className }: { effect: string; className?: string }) {
  const { t } = useTranslation();
  const key = effectKeyOf(effect) ?? effect;
  const painter = PAINTERS[key];
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(0);
  const [failed, setFailed] = useState(!painter);

  useEffect(() => {
    if (!painter) console.warn(`[EffectThumbnail] no thumbnail painter for effect "${effect}"`);
  }, [painter, effect]);

  useEffect(() => {
    const cv = canvas.current, el = wrap.current;
    if (!painter || !cv || !el) return;
    const ctx = cv.getContext("2d");
    if (!ctx) { setFailed(true); console.warn("[EffectThumbnail] canvas unavailable"); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = false;
    const accent = getComputedStyle(el).getPropertyValue("--accent").trim() || "#B58BFF";
    const paint = (phase: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth, h = el.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      try { painter(ctx, w, h, phase, accent); } catch (e) { setFailed(true); console.warn("[EffectThumbnail]", e); }
    };
    const loop = (now: number) => {
      if (!visible) return;
      paint(((now - start.current) % LOOP_MS) / LOOP_MS);
      raf = requestAnimationFrame(loop);
    };
    if (reduce) { paint(0.45); return; }
    start.current = performance.now();
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [painter]);

  const replay = () => { start.current = performance.now(); };
  const Icon = ICONS[key] ?? Sparkles;
  const label = t("shop.effectThumb", { name: t(`shop.items.${effect.startsWith("effect_") ? effect : `effect_${effect}`}.name`) });

  return (
    <div
      ref={wrap}
      role="img"
      aria-label={label}
      onPointerEnter={replay}
      onPointerDown={replay}
      className={cn("relative aspect-video w-full overflow-hidden rounded-lg bg-surface", className)}
    >
      {failed ? (
        <div className="grid h-full place-items-center text-accent"><Icon className="size-10" strokeWidth={1.5} /></div>
      ) : (
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}
