import type { ReactNode } from "react";

/**
 * SVG frame artwork. viewBox 0..100, avatar disc radius 39 centred at 50,50.
 * Animations use CSS classes (transform/opacity only) defined in styles.css.
 */
const C = 50;
const R = 42;
const rnd = (i: number, s = 1) => {
  const x = Math.sin(i * 12.9898 * s) * 43758.5453;
  return x - Math.floor(x);
};
const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
};
const anim = (name: string, dur: number, delay = 0, extra?: Record<string, string>) =>
  ({ animation: `${name} ${dur}s ${delay}s infinite`, ...extra }) as React.CSSProperties;

function Ring({ id, stops, width = 4, r = R, dash }: { id: string; stops: string[]; width?: number; r?: number; dash?: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {stops.map((s, i) => (
            <stop key={i} offset={`${(i / Math.max(1, stops.length - 1)) * 100}%`} stopColor={s} />
          ))}
        </linearGradient>
      </defs>
      <circle cx={C} cy={C} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
    </>
  );
}

const STATIC: Record<string, string[]> = {
  gold: ["#fde68a", "#d4a017", "#a16207", "#fcd34d"],
  silver: ["#f1f5f9", "#94a3b8", "#cbd5e1", "#64748b"],
  emerald: ["#6ee7b7", "#059669", "#065f46", "#34d399"],
  sapphire: ["#93c5fd", "#1d4ed8", "#1e3a8a", "#60a5fa"],
  ruby: ["#fda4af", "#be123c", "#881337", "#fb7185"],
  obsidian: ["#52525b", "#18181b", "#3f3f46", "#09090b"],
};

function Fire({ uid }: { uid: string }) {
  const flames = Array.from({ length: 13 }, (_, i) => {
    const angle = (360 / 13) * i + rnd(i) * 10;
    const h = 7 + rnd(i, 2) * 8;
    const w = 3 + rnd(i, 3) * 2.5;
    return { angle, h, w, dur: 0.55 + rnd(i, 4) * 0.7, delay: -rnd(i, 5) * 1.5 };
  });
  const base = C - R;
  return (
    <>
      <defs>
        <linearGradient id={`${uid}fl`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#dc2626" />
          <stop offset="55%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
        <filter id={`${uid}blur`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>
      <circle cx={C} cy={C} r={R + 1} fill="none" stroke="#f97316" strokeWidth={6} filter={`url(#${uid}blur)`} className="yrg-a" style={anim("yrg-pulse", 2.4)} />
      {flames.map((f, i) => (
        <g key={i} transform={`rotate(${f.angle} ${C} ${C})`}>
          <g className="yrg-a" style={anim("yrg-flicker", f.dur, f.delay, { transformOrigin: `${C}px ${base + 1}px` })}>
            <path d={`M${C - f.w} ${base + 2} Q${C - f.w * 0.8} ${base - f.h * 0.5} ${C} ${base - f.h} Q${C + f.w * 0.8} ${base - f.h * 0.5} ${C + f.w} ${base + 2} Z`} fill={`url(#${uid}fl)`} />
            <path d={`M${C - f.w * 0.4} ${base + 1} Q${C} ${base - f.h * 0.45} ${C} ${base - f.h * 0.6} Q${C} ${base - f.h * 0.45} ${C + f.w * 0.4} ${base + 1} Z`} fill="#fef08a" opacity={0.9} />
          </g>
        </g>
      ))}
      <Ring id={`${uid}r`} stops={["#fb923c", "#dc2626", "#f97316", "#b91c1c"]} width={4.5} />
      {Array.from({ length: 8 }, (_, i) => {
        const [x, y] = polar(i * 45 + rnd(i, 7) * 30, R + 2);
        return (
          <circle key={i} cx={x} cy={y} r={0.9 + rnd(i, 8) * 0.6} fill="#fde047" className="yrg-a"
            style={anim("yrg-rise", 1.6 + rnd(i, 9) * 1.4, -rnd(i, 10) * 3, { "--dx": `${(rnd(i, 11) - 0.5) * 8}px` } as Record<string, string>)} />
        );
      })}
    </>
  );
}

function Ice({ uid }: { uid: string }) {
  return (
    <>
      <Ring id={`${uid}r`} stops={["#e0f2fe", "#7dd3fc", "#38bdf8", "#bae6fd"]} width={3.5} />
      {Array.from({ length: 10 }, (_, i) => {
        const len = 5 + rnd(i) * 5;
        return (
          <g key={i} transform={`rotate(${i * 36} ${C} ${C})`}>
            <polygon points={`${C},${C - R - len} ${C + 2.2},${C - R} ${C},${C - R + 2} ${C - 2.2},${C - R}`} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth={0.5}
              className="yrg-a" style={anim("yrg-twinkle", 1.8 + rnd(i, 2) * 2, -rnd(i, 3) * 3)} />
          </g>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const [x, y] = polar(i * 51, R + 5);
        return <circle key={i} cx={x} cy={y} r={0.8} fill="#f0f9ff" className="yrg-a" style={anim("yrg-drift", 3 + rnd(i, 4) * 2, -rnd(i, 5) * 4)} />;
      })}
    </>
  );
}

function Electric({ uid }: { uid: string }) {
  const bolt = (a: number, b: number, seed: number) => {
    const pts: string[] = [];
    for (let k = 0; k <= 5; k++) {
      const deg = a + ((b - a) * k) / 5;
      const r = R + (k === 0 || k === 5 ? 0 : (rnd(seed + k) - 0.3) * 9);
      const [x, y] = polar(deg, r);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };
  return (
    <>
      <circle cx={C} cy={C} r={R} fill="none" stroke="#38bdf8" strokeWidth={3} className="yrg-a" style={anim("yrg-blink", 3.1)} />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#e0f2fe" strokeWidth={1} />
      {[[10, 70, 1.7], [120, 190, 2.3], [200, 260, 2.9], [280, 345, 3.7], [60, 130, 4.3], [230, 300, 1.9]].map(([a, b, d], i) => (
        <polyline key={i} points={bolt(a!, b!, i * 7)} fill="none" stroke={i % 2 ? "#a5f3fc" : "#60a5fa"} strokeWidth={1.3} strokeLinejoin="round"
          className="yrg-a" style={anim("yrg-zap", d!, -i * 0.7, { opacity: "0" })} />
      ))}
    </>
  );
}

function Spin({ children, dur, reverse }: { children: ReactNode; dur: number; reverse?: boolean }) {
  return (
    <g className="yrg-a" style={{ animation: `yrg-spin ${dur}s linear infinite${reverse ? " reverse" : ""}`, transformOrigin: `${C}px ${C}px` }}>
      {children}
    </g>
  );
}

function Aurora({ uid }: { uid: string }) {
  return (
    <>
      <Spin dur={14}><Ring id={`${uid}a`} stops={["#34d399", "#22d3ee", "#818cf8", "#a855f7", "#34d399"]} width={5} /></Spin>
      <g className="yrg-a" style={anim("yrg-pulse", 4)}>
        <Spin dur={9} reverse><Ring id={`${uid}b`} stops={["#a7f3d0", "transparent", "#c4b5fd", "transparent"]} width={2.5} r={R + 3.5} /></Spin>
      </g>
    </>
  );
}

function Ocean({ uid }: { uid: string }) {
  return (
    <>
      <Ring id={`${uid}r`} stops={["#0ea5e9", "#1e40af", "#06b6d4", "#1d4ed8"]} width={4} />
      <Spin dur={7}><circle cx={C} cy={C} r={R + 3} fill="none" stroke="#7dd3fc" strokeWidth={1.6} strokeDasharray="7 5" strokeLinecap="round" /></Spin>
      <Spin dur={11} reverse><circle cx={C} cy={C} r={R - 2.5} fill="none" stroke="#bae6fd" strokeWidth={0.8} strokeDasharray="4 7" opacity={0.7} /></Spin>
      {Array.from({ length: 7 }, (_, i) => {
        const [x, y] = polar(i * 51 + 20, R + 2);
        return <circle key={i} cx={x} cy={y} r={0.8 + rnd(i) * 0.9} fill="none" stroke="#e0f2fe" strokeWidth={0.5} className="yrg-a"
          style={anim("yrg-rise", 2.2 + rnd(i, 2) * 1.5, -rnd(i, 3) * 3, { "--dx": "0px" } as Record<string, string>)} />;
      })}
    </>
  );
}

function Neon({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <filter id={`${uid}g`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>
      <circle cx={C} cy={C} r={R} fill="none" stroke="#a855f7" strokeWidth={5} filter={`url(#${uid}g)`} className="yrg-a" style={anim("yrg-pulse", 2.8)} />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#c084fc" strokeWidth={1.8} />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#22d3ee" strokeWidth={1.8} className="yrg-a" style={anim("yrg-fade", 6)} />
    </>
  );
}

function Galaxy({ uid }: { uid: string }) {
  return (
    <>
      <circle cx={C} cy={C} r={R + 1} fill="none" stroke="#1e1b4b" strokeWidth={7} />
      <Spin dur={10}><circle cx={C} cy={C} r={R + 1} fill="none" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="40 224" strokeLinecap="round" opacity={0.85} /></Spin>
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = polar(i * 30 + rnd(i) * 20, R + 1 + (rnd(i, 2) - 0.5) * 5);
        return <circle key={i} cx={x} cy={y} r={0.5 + rnd(i, 3) * 0.7} fill="#fff" className="yrg-a" style={anim("yrg-twinkle", 1.5 + rnd(i, 4) * 2.5, -rnd(i, 5) * 3)} />;
      })}
    </>
  );
}

function Forest({ uid }: { uid: string }) {
  return (
    <>
      <circle cx={C} cy={C} r={R} fill="none" stroke="#78350f" strokeWidth={3} />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#a16207" strokeWidth={1} strokeDasharray="10 6" />
      {Array.from({ length: 11 }, (_, i) => {
        const deg = i * (360 / 11);
        return (
          <g key={i} transform={`rotate(${deg} ${C} ${C})`}>
            <ellipse cx={C + 3} cy={C - R - 2.5} rx={2.2} ry={4} fill={i % 2 ? "#16a34a" : "#4ade80"} transform={`rotate(35 ${C + 3} ${C - R - 2.5})`}
              className="yrg-a" style={anim("yrg-sway", 2.5 + rnd(i) * 1.5, -rnd(i, 2) * 3, { transformOrigin: `${C}px ${C - R}px` })} />
          </g>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => {
        const [x, y] = polar(i * 60 + 25, R + 6);
        return <circle key={i} cx={x} cy={y} r={1} fill="#fde047" className="yrg-a" style={anim("yrg-twinkle", 2 + rnd(i, 3) * 2, -rnd(i, 4) * 3)} />;
      })}
    </>
  );
}

function Sakura({ uid }: { uid: string }) {
  return (
    <>
      <circle cx={C} cy={C} r={R} fill="none" stroke="#57534e" strokeWidth={2.2} />
      {Array.from({ length: 9 }, (_, i) => {
        const [x, y] = polar(i * 40 + 10, R);
        return (
          <g key={i}>
            {[0, 72, 144, 216, 288].map((a) => {
              const [px, py] = [x + Math.cos((a * Math.PI) / 180) * 1.6, y + Math.sin((a * Math.PI) / 180) * 1.6];
              return <circle key={a} cx={px} cy={py} r={1.4} fill="#f9a8d4" />;
            })}
            <circle cx={x} cy={y} r={0.8} fill="#fde68a" />
          </g>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const [x, y] = polar(i * 51 + 30, R + 2);
        return <ellipse key={i} cx={x} cy={y} rx={1.4} ry={0.9} fill="#fbcfe8" className="yrg-a"
          style={anim("yrg-fall", 3 + rnd(i) * 2, -rnd(i, 2) * 4, { "--dx": `${(rnd(i, 3) - 0.5) * 10}px`, transformOrigin: `${x}px ${y}px` } as Record<string, string>)} />;
      })}
    </>
  );
}

function LiquidGold({ uid }: { uid: string }) {
  return (
    <>
      <Ring id={`${uid}r`} stops={["#fef3c7", "#f59e0b", "#b45309", "#fde68a", "#d97706"]} width={5} />
      <g className="yrg-a" style={anim("yrg-sweep", 4, 0, { transformOrigin: `${C}px ${C}px` })}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="#fffbeb" strokeWidth={2.4} strokeDasharray="14 250" strokeLinecap="round" />
      </g>
    </>
  );
}

export function FrameArt({ slug, uid }: { slug: string; uid: string }) {
  const key = slug.replace(/^frame_/, "");
  if (STATIC[key]) return <Ring id={`${uid}s`} stops={STATIC[key]!} width={key === "obsidian" ? 5 : 4} />;
  switch (key) {
    case "double":
      return (
        <>
          <circle cx={C} cy={C} r={R - 1} fill="none" stroke="currentColor" strokeWidth={1.4} className="text-accent" />
          <circle cx={C} cy={C} r={R + 3} fill="none" stroke="currentColor" strokeWidth={1.4} className="text-foreground/70" />
        </>
      );
    case "dotted":
      return <circle cx={C} cy={C} r={R + 1} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="0.1 6.5" strokeLinecap="round" className="text-accent" />;
    case "fire": return <Fire uid={uid} />;
    case "ice": return <Ice uid={uid} />;
    case "electric": return <Electric uid={uid} />;
    case "aurora": return <Aurora uid={uid} />;
    case "ocean": return <Ocean uid={uid} />;
    case "neon": return <Neon uid={uid} />;
    case "galaxy": return <Galaxy uid={uid} />;
    case "forest": return <Forest uid={uid} />;
    case "sakura": return <Sakura uid={uid} />;
    case "liquid_gold": return <LiquidGold uid={uid} />;
    default: return null;
  }
}
