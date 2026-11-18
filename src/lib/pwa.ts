// Single service-worker registration wrapper + install prompt/badge helpers (browser only).
type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let updater: ((reload?: boolean) => Promise<void>) | null = null;

export function swBlockedReason(): string | null {
  if (typeof window === "undefined") return "ssr";
  if (!import.meta.env.PROD) return "dev";
  try { if (window.self !== window.top) return "iframe"; } catch { return "iframe"; }
  const h = window.location.hostname.toLowerCase();
  const first = h.split(".")[0] ?? "";
  if (/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h) && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return "preview";
  if (h === "id-preview--74eec7e8-4de9-40d1-996d-4e7253636eb2.lovable.app") return "preview";
  if (/^project--[^.]+-dev\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(h)) return "preview";
  if (h === "lovableproject.com" || h.endsWith(".lovableproject.com")) return "preview";
  if (h === "lovableproject-dev.com" || h.endsWith(".lovableproject-dev.com")) return "preview";
  if (h === "beta.lovable.dev" || h.endsWith(".beta.lovable.dev")) return "preview";
  if (new URLSearchParams(window.location.search).has("sw") && new URLSearchParams(window.location.search).get("sw") === "off") return "off";
  if (!("serviceWorker" in navigator)) return "unsupported";
  return null;
}

async function unregisterAppSw() {
  if (!("serviceWorker" in navigator)) return;
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.filter((r) => r.active?.scriptURL.endsWith("/sw.js") || r.installing?.scriptURL.endsWith("/sw.js") || r.waiting?.scriptURL.endsWith("/sw.js")).map((r) => r.unregister()));
}

export async function initPwa(onNeedRefresh: () => void) {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
  if (swBlockedReason()) {
    await unregisterAppSw().catch(() => {});
    return;
  }
  const { registerSW } = await import("virtual:pwa-register");
  updater = registerSW({ immediate: true, onNeedRefresh });
}

export function applyUpdate() { void updater?.(true); }

export function subscribeInstall(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
export function canPromptInstall() { return !!deferred; }
export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; emit();
  return outcome === "accepted";
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export function isIOS() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function setBadge(n: number) {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  try {
    if (n > 0) void nav.setAppBadge?.(n).catch(() => {});
    else void nav.clearAppBadge?.().catch(() => {});
  } catch { /* unsupported */ }
}

const SNOOZE_KEY = "yrg-install-snooze";
export function getInstallSnooze(): number | null {
  const v = Number(window.localStorage.getItem(SNOOZE_KEY));
  return v > 0 ? v : null;
}
export function setInstallSnooze(until: number) { window.localStorage.setItem(SNOOZE_KEY, String(until)); }
