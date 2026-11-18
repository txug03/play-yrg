// One lightweight canvas particle system; effects are registered by slug.
import { activeSlug } from "./cosmetic-runtime";

export type EffectSize = "small" | "big";
export type Origin = { x: number; y: number }; // viewport px
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; rot: number; vr: number; color: string; seed: number };
type Ctx2 = CanvasRenderingContext2D;
type Effect = {
  count: number; // particles in big size (small uses ~40%)
  duration: number; // ms for big
  spawn: (o: Origin, W: number, H: number, big: boolean) => Omit<P, "life">;
  gravity?: number;
  drag?: number;
  draw: (c: Ctx2, p: P, k: number) => void;
  overlay?: (c: Ctx2, k: number, W: number, H: number, o: Origin) => void;
};

const R = Math.random;
const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)]!;
const base = (o: Origin, color: string, extra: Partial<P> = {}): Omit<P, "life"> => ({
  x: o.x, y: o.y, vx: 0, vy: 0, max: 1, size: 4, rot: R() * 6.28, vr: (R() - 0.5) * 0.2, color, seed: R(), ...extra,
});
const burst = (o: Origin, speed: number, colors: string[], extra: Partial<P> = {}) => {
  const a = R() * Math.PI * 2;
  const s = speed * (0.4 + R() * 0.8);
  return base(o, pick(colors), { vx: Math.cos(a) * s, vy: Math.sin(a) * s, ...extra });
};
const circle = (c: Ctx2, p: P, k: number, r = p.size) => {
  c.globalAlpha = 1 - k;
  c.fillStyle = p.color;
  c.beginPath();
  c.arc(p.x, p.y, r, 0, 6.28);
  c.fill();
};
const text = (c: Ctx2, p: P, k: number, s: string) => {
  c.globalAlpha = 1 - k;
  c.font = `${p.size * 4}px system-ui, sans-serif`;
  c.fillText(s, p.x, p.y);
};

export const EFFECTS: Record<string, Effect> = {
  sparks: {
    count: 55, duration: 1100, gravity: 0.18, drag: 0.97,
    spawn: (o) => burst(o, 7, ["#FFD66B", "#FFB84D", "#FFF1B8"], { size: 2 + R() * 2 }),
    draw: (c, p, k) => {
      c.globalAlpha = 1 - k;
      c.strokeStyle = p.color;
      c.lineWidth = p.size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      c.stroke();
    },
  },
  coins: {
    count: 40, duration: 1500, gravity: 0.12, drag: 0.995,
    spawn: (o, W, _H, big) => base(big ? { x: R() * W, y: -20 - R() * 120 } : { x: o.x + (R() - 0.5) * 60, y: o.y - 30 }, "#E8B84B", { vy: big ? 2 + R() * 2 : -4 - R() * 2, vx: (R() - 0.5) * 2, size: 6 + R() * 3, vr: 0.15 }),
    draw: (c, p, k) => {
      c.globalAlpha = 1 - k * k;
      const w = Math.abs(Math.cos(p.rot)) * p.size;
      c.fillStyle = "#E8B84B";
      c.beginPath();
      c.ellipse(p.x + Math.sin(p.rot * 0.5) * 6, p.y, Math.max(1, w), p.size, 0, 0, 6.28);
      c.fill();
      c.fillStyle = "#FFF1B8";
      c.beginPath();
      c.ellipse(p.x + Math.sin(p.rot * 0.5) * 6, p.y, Math.max(0.5, w * 0.5), p.size * 0.5, 0, 0, 6.28);
      c.fill();
    },
  },
  snow: {
    count: 50, duration: 1500, gravity: 0.01, drag: 1,
    spawn: (o, W, _H, big) => base(big ? { x: R() * W, y: -10 - R() * 200 } : { x: o.x + (R() - 0.5) * 120, y: o.y - 40 - R() * 30 }, "#FFFFFF", { vy: 1 + R() * 1.5, size: 1.5 + R() * 3 }),
    draw: (c, p, k) => {
      p.x += Math.sin(p.rot + p.y / 30) * 0.4;
      circle(c, p, k * k);
    },
  },
  petals: {
    count: 40, duration: 1500, gravity: 0.03, drag: 0.99,
    spawn: (o, W, _H, big) => base(big ? { x: R() * W, y: -20 - R() * 150 } : o, pick(["#F7B6C8", "#F29BB8", "#FCD5E0"]), big ? { vy: 1.5 + R() * 1.5, vx: 1 + R(), size: 5 + R() * 3, vr: 0.06 } : { vx: (R() - 0.5) * 5, vy: -3 - R() * 3, size: 4 + R() * 3, vr: 0.08 }),
    draw: (c, p, k) => {
      c.save();
      c.globalAlpha = 1 - k * k;
      c.translate(p.x + Math.sin(p.rot) * 8, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.color;
      c.beginPath();
      c.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, 6.28);
      c.fill();
      c.restore();
    },
  },
  fireworks: {
    count: 60, duration: 1500, gravity: 0.06, drag: 0.965,
    spawn: (o, W, H, big) => {
      const centers = big ? [{ x: W * 0.25, y: H * 0.3 }, { x: W * 0.7, y: H * 0.25 }, { x: W * 0.5, y: H * 0.45 }] : [o];
      return burst(pick(centers), 6, ["#FF6B6B", "#FFD66B", "#6BCBFF", "#B58BFF", "#6BFFB8"], { size: 2 + R() * 1.5 });
    },
    draw: (c, p, k) => circle(c, p, k),
  },
  shooting_stars: {
    count: 14, duration: 1300, gravity: 0, drag: 1,
    spawn: (_o, W, H) => base({ x: R() * W * 0.6, y: R() * H * 0.4 }, "#FFFFFF", { vx: 9 + R() * 6, vy: 4 + R() * 3, size: 1.5 + R() }),
    draw: (c, p, k) => {
      const g = c.createLinearGradient(p.x, p.y, p.x - p.vx * 8, p.y - p.vy * 8);
      g.addColorStop(0, `rgba(255,255,255,${1 - k})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.globalAlpha = 1;
      c.strokeStyle = g;
      c.lineWidth = p.size;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 8, p.y - p.vy * 8);
      c.stroke();
    },
  },
  lightning: {
    count: 0, duration: 700,
    spawn: (o) => base(o, "#fff"),
    draw: () => undefined,
    overlay: (c, k, W, H) => {
      const flash = k < 0.15 || (k > 0.35 && k < 0.45);
      if (!flash) return;
      c.globalAlpha = 0.9;
      c.strokeStyle = "#BFE3FF";
      c.lineWidth = 2;
      c.shadowColor = "#7CC4FF";
      c.shadowBlur = 12;
      for (const side of [0, 1]) {
        let x = side ? W - 10 : 10;
        let y = 0;
        c.beginPath();
        c.moveTo(x, y);
        while (y < H * 0.6) {
          y += 20 + R() * 30;
          x += (R() - 0.5) * 40 + (side ? -6 : 6);
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.shadowBlur = 0;
      c.globalAlpha = 0.08;
      c.fillStyle = "#BFE3FF";
      c.fillRect(0, 0, W, H);
    },
  },
  bubbles: {
    count: 35, duration: 1400, gravity: -0.03, drag: 0.99,
    spawn: (o, W, H, big) => base(big ? { x: R() * W, y: H + 10 + R() * 60 } : { x: o.x + (R() - 0.5) * 40, y: o.y }, "#9FE7FF", { vy: big ? -2 - R() * 2 : -1 - R() * 2, vx: (R() - 0.5), size: 4 + R() * 8 }),
    draw: (c, p, k) => {
      c.globalAlpha = k > 0.85 ? 0 : 0.8 - k * 0.5;
      c.strokeStyle = p.color;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(p.x + Math.sin(p.rot + p.y / 25) * 3, p.y, p.size * (k > 0.8 ? 1.4 : 1), 0, 6.28);
      c.stroke();
    },
  },
  shockwave: {
    count: 0, duration: 900,
    spawn: (o) => base(o, "#fff"),
    draw: () => undefined,
    overlay: (c, k, W, H, o) => {
      const max = Math.hypot(W, H) * 0.5;
      const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#8b7cf6";
      for (const d of [0, 0.15, 0.3]) {
        const kk = Math.min(1, Math.max(0, (k - d) / (1 - d)));
        if (kk <= 0) continue;
        c.globalAlpha = (1 - kk) * 0.8;
        c.strokeStyle = accent;
        c.lineWidth = 3 * (1 - kk) + 1;
        c.beginPath();
        c.arc(o.x, o.y, kk * max, 0, 6.28);
        c.stroke();
      }
    },
  },
  // Legacy shop effects (part 1 / phase 3) rendered as emoji bursts.
  stars: { count: 24, duration: 1100, gravity: 0.1, drag: 0.97, spawn: (o) => burst(o, 6, ["#fff"], { size: 4 }), draw: (c, p, k) => text(c, p, k, "✨") },
  hearts: { count: 24, duration: 1100, gravity: -0.02, drag: 0.97, spawn: (o) => burst(o, 5, ["#fff"], { size: 4 }), draw: (c, p, k) => text(c, p, k, "💖") },
  fire: { count: 24, duration: 1100, gravity: -0.08, drag: 0.96, spawn: (o) => burst(o, 4, ["#fff"], { size: 4 }), draw: (c, p, k) => text(c, p, k, "🔥") },
};

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeCanvas() {
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  Object.assign(cv.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "70" });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = window.innerWidth * dpr;
  cv.height = window.innerHeight * dpr;
  document.body.appendChild(cv);
  const c = cv.getContext("2d")!;
  c.scale(dpr, dpr);
  return { cv, c, W: window.innerWidth, H: window.innerHeight };
}

/** Simple glow pulse used for reduced motion. */
function pulse(o: Origin, big: boolean) {
  const { cv, c, W, H } = makeCanvas();
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#8b7cf6";
  const start = performance.now();
  const step = (now: number) => {
    const k = (now - start) / 450;
    c.clearRect(0, 0, W, H);
    if (k >= 1) return cv.remove();
    const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, big ? 260 : 60);
    g.addColorStop(0, accent);
    g.addColorStop(1, "transparent");
    c.globalAlpha = 0.35 * (1 - k);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function runEffect(slug: string, size: EffectSize, origin?: Origin) {
  if (typeof window === "undefined") return;
  const big = size === "big";
  const o = origin ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.55 };
  if (reduced()) return pulse(o, big);
  const fx = EFFECTS[slug];
  if (!fx) return;
  const { cv, c, W, H } = makeCanvas();
  const n = Math.min(60, Math.round(fx.count * (big ? 1 : 0.4)));
  const dur = big ? fx.duration : Math.round(fx.duration * 0.6);
  const ps: P[] = Array.from({ length: n }, () => ({ ...fx.spawn(o, W, H, big), life: 0 }));
  const start = performance.now();
  const step = (now: number) => {
    const k = (now - start) / dur;
    c.clearRect(0, 0, W, H);
    if (k >= 1) return cv.remove();
    for (const p of ps) {
      p.vy += fx.gravity ?? 0;
      p.vx *= fx.drag ?? 1;
      p.vy *= fx.drag ?? 1;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      fx.draw(c, p, k);
    }
    c.globalAlpha = 1;
    fx.overlay?.(c, k, W, H, o);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Default free effect: classic confetti in the app colours. */
function confettiFx(big: boolean, origin?: Origin) {
  void import("canvas-confetti").then(({ default: confetti }) => {
    const colors = ["#8b7cf6", "#a1a1a8", "#ededef"];
    const o = origin ? { x: origin.x / window.innerWidth, y: origin.y / window.innerHeight } : { y: 0.6 };
    confetti({ particleCount: big ? 60 : 23, spread: big ? 110 : 70, origin: o, colors, disableForReducedMotion: true });
    if (big) {
      setTimeout(() => confetti({ particleCount: 33, angle: 60, spread: 80, origin: { x: 0 }, colors, disableForReducedMotion: true }), 250);
      setTimeout(() => confetti({ particleCount: 33, angle: 120, spread: 80, origin: { x: 1 }, colors, disableForReducedMotion: true }), 450);
    }
  });
}

export const effectKeyOf = (slug?: string) => slug?.replace(/^effect_/, "");

/** Plays a specific effect slug (or the default confetti when none). */
export function playEffectSlug(slug: string | undefined, size: EffectSize, origin?: Origin) {
  const key = effectKeyOf(slug);
  if (key && EFFECTS[key]) return runEffect(key, size, origin);
  if (reduced()) return pulse(origin ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.55 }, size === "big");
  confettiFx(size === "big", origin);
}

/** Plays the equipped (or previewed) effect. */
export function playEffect(size: EffectSize, origin?: Origin) {
  playEffectSlug(activeSlug("efeito"), size, origin);
}
