// Synthesised sound packs (Web Audio API only, no audio files).
import { activeSlug } from "./cosmetic-runtime";

export type SoundEvent = "check" | "checkEpic" | "perfect" | "levelUp" | "achievement" | "streak" | "purchase";
export const SOUND_EVENTS: SoundEvent[] = ["check", "checkEpic", "perfect", "levelUp", "achievement", "streak", "purchase"];
const VOL_KEY = "yrg-sound-volume";
const MUTE_KEY = "yrg-sound-muted";

export function getVolume() {
  if (typeof window === "undefined") return 0.5;
  const v = Number(localStorage.getItem(VOL_KEY));
  return localStorage.getItem(VOL_KEY) === null || Number.isNaN(v) ? 0.5 : Math.min(1, Math.max(0, v));
}
export const setVolume = (v: number) => localStorage.setItem(VOL_KEY, String(v));
export const isMuted = () => typeof window !== "undefined" && localStorage.getItem(MUTE_KEY) === "1";
export const setMuted = (m: boolean) => localStorage.setItem(MUTE_KEY, m ? "1" : "0");

type Note = { f: number; t: number; d: number; type?: OscillatorType; g?: number; to?: number; q?: number; lp?: number };
type Pack = Record<SoundEvent, Note[]>;

const seq = (fs: number[], step: number, d: number, type: OscillatorType, g = 1, extra: Partial<Note> = {}) =>
  fs.map((f, i) => ({ f, t: i * step, d, type, g, ...extra }));

export const PACKS: Record<string, Pack> = {
  minimal: {
    check: seq([660], 0, 0.12, "sine", 0.6),
    checkEpic: seq([660, 880], 0.07, 0.14, "sine", 0.6),
    perfect: seq([523, 659, 784], 0.08, 0.2, "sine", 0.6),
    levelUp: seq([523, 659, 784, 1047], 0.09, 0.25, "sine", 0.6),
    achievement: seq([784, 1047], 0.1, 0.25, "sine", 0.6),
    streak: seq([587, 880], 0.1, 0.25, "sine", 0.6),
    purchase: seq([880, 660], 0.06, 0.12, "sine", 0.5),
  },
  chime: {
    check: seq([880, 1320], 0.09, 0.25, "sine"),
    checkEpic: seq([880, 1320, 1760], 0.08, 0.3, "sine"),
    perfect: seq([880, 1109, 1320, 1760], 0.08, 0.35, "sine"),
    levelUp: seq([660, 880, 1109, 1320, 1760], 0.08, 0.4, "sine"),
    achievement: seq([1320, 1760], 0.1, 0.45, "sine"),
    streak: seq([990, 1320, 1980], 0.09, 0.4, "sine"),
    purchase: seq([1320, 990], 0.07, 0.2, "sine"),
  },
  crystal: {
    check: seq([1568, 2093], 0.06, 0.5, "sine", 0.7),
    checkEpic: seq([1568, 2093, 2637], 0.06, 0.6, "sine", 0.7),
    perfect: seq([1319, 1568, 2093, 2637], 0.07, 0.7, "sine", 0.7),
    levelUp: seq([1047, 1319, 1568, 2093, 2637, 3136], 0.07, 0.8, "sine", 0.7),
    achievement: seq([2093, 2637, 3136], 0.09, 0.9, "triangle", 0.6),
    streak: seq([1568, 2349, 3136], 0.08, 0.8, "sine", 0.7),
    purchase: seq([2637, 2093], 0.05, 0.4, "sine", 0.6),
  },
  arcade: {
    check: seq([660, 990], 0.07, 0.09, "square", 0.35),
    checkEpic: seq([523, 784, 1047, 1568], 0.05, 0.08, "square", 0.35),
    perfect: seq([523, 659, 784, 1047, 784, 1047], 0.06, 0.08, "square", 0.35),
    levelUp: seq([392, 523, 659, 784, 1047, 1319], 0.07, 0.1, "square", 0.35),
    achievement: seq([1047, 1319, 1568, 2093], 0.06, 0.1, "square", 0.35),
    streak: seq([784, 784, 1175], 0.09, 0.09, "square", 0.35),
    purchase: [{ f: 988, t: 0, d: 0.06, type: "square", g: 0.35 }, { f: 1319, t: 0.06, d: 0.2, type: "square", g: 0.35 }],
  },
  wood: {
    check: seq([784], 0, 0.12, "triangle", 1, { lp: 1800 }),
    checkEpic: seq([587, 784, 988], 0.06, 0.12, "triangle", 1, { lp: 1800 }),
    perfect: seq([523, 659, 784, 1047], 0.08, 0.14, "triangle", 1, { lp: 1800 }),
    levelUp: seq([392, 523, 659, 784, 1047], 0.08, 0.15, "triangle", 1, { lp: 1800 }),
    achievement: seq([659, 988, 1319], 0.09, 0.16, "triangle", 1, { lp: 2000 }),
    streak: seq([523, 784, 1047], 0.1, 0.15, "triangle", 1, { lp: 1800 }),
    purchase: seq([988, 784], 0.06, 0.1, "triangle", 1, { lp: 1800 }),
  },
  zen: {
    check: seq([220, 440], 0, 1.2, "sine", 0.5),
    checkEpic: seq([196, 392, 587], 0.05, 1.5, "sine", 0.5),
    perfect: seq([174, 349, 523, 698], 0.12, 1.8, "sine", 0.45),
    levelUp: seq([147, 294, 440, 587, 880], 0.15, 2, "sine", 0.45),
    achievement: seq([294, 587, 880], 0.15, 1.8, "sine", 0.45),
    streak: seq([220, 330, 440], 0.2, 1.6, "sine", 0.45),
    purchase: seq([440, 330], 0.1, 0.8, "sine", 0.45),
  },
  space: {
    check: [{ f: 300, to: 1200, t: 0, d: 0.18, type: "sawtooth", g: 0.25, lp: 2400 }],
    checkEpic: [{ f: 200, to: 1600, t: 0, d: 0.3, type: "sawtooth", g: 0.25, lp: 2400 }, { f: 1600, t: 0.3, d: 0.25, type: "sine", g: 0.5 }],
    perfect: seq([400, 600, 900], 0.1, 0.25, "sawtooth", 0.22, { lp: 2000, to: 1800 }),
    levelUp: [{ f: 100, to: 2000, t: 0, d: 0.6, type: "sawtooth", g: 0.22, lp: 2600 }, ...seq([1047, 1568], 0.12, 0.4, "sine", 0.5).map((n) => ({ ...n, t: n.t + 0.55 }))],
    achievement: seq([880, 1320, 1760], 0.08, 0.3, "triangle", 0.5, { to: 2400 }),
    streak: seq([300, 300, 300], 0.12, 0.08, "square", 0.25, { lp: 1200 }),
    purchase: [{ f: 1600, to: 400, t: 0, d: 0.2, type: "sawtooth", g: 0.22, lp: 2200 }],
  },
  soft: {
    check: seq([523], 0, 0.09, "sine", 0.35),
    checkEpic: seq([523, 659], 0.06, 0.1, "sine", 0.35),
    perfect: seq([523, 659, 784], 0.07, 0.12, "sine", 0.35),
    levelUp: seq([440, 523, 659, 784], 0.08, 0.14, "sine", 0.35),
    achievement: seq([659, 784], 0.08, 0.14, "sine", 0.35),
    streak: seq([523, 784], 0.08, 0.12, "sine", 0.35),
    purchase: seq([659], 0, 0.08, "sine", 0.35),
  },
};

export const packOf = (slug?: string) => {
  const k = slug?.replace(/^sound_/, "");
  return k && PACKS[k] ? k : "minimal";
};

let ctx: AudioContext | null = null;
let previewBus: GainNode | null = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function schedule(notes: Note[], dest: AudioNode, c: AudioContext, offset = 0) {
  for (const n of notes) {
    const t0 = c.currentTime + offset + n.t;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = n.type ?? "sine";
    o.frequency.setValueAtTime(n.f, t0);
    if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, t0 + n.d);
    const peak = 0.18 * (n.g ?? 1);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d);
    let node: AudioNode = o;
    if (n.lp) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = n.lp;
      node = o.connect(f);
    }
    node.connect(g).connect(dest);
    o.start(t0);
    o.stop(t0 + n.d + 0.02);
  }
}

/** Plays the active pack's sound for an event. Silent when muted. */
export function playSound(ev: SoundEvent) {
  if (isMuted()) return;
  const c = getCtx();
  if (!c) return;
  const master = c.createGain();
  master.gain.value = getVolume();
  master.connect(c.destination);
  schedule(PACKS[packOf(activeSlug("som"))]![ev], master, c);
}

/** Explicit "listen" sample in the shop: plays even when muted. */
export function playSample(slug: string) {
  stopSample();
  const c = getCtx();
  if (!c) return;
  previewBus = c.createGain();
  previewBus.gain.value = Math.max(0.3, getVolume());
  previewBus.connect(c.destination);
  const p = PACKS[packOf(slug)]!;
  let off = 0;
  for (const ev of ["check", "checkEpic", "levelUp", "achievement"] as SoundEvent[]) {
    schedule(p[ev], previewBus, c, off);
    off += Math.max(...p[ev].map((n) => n.t + n.d)) + 0.25;
  }
  return off;
}
export function stopSample() {
  try {
    previewBus?.disconnect();
  } catch {
    /* already stopped */
  }
  previewBus = null;
}
