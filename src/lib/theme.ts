export type ThemePref = "dark" | "light" | "system";
export const THEME_KEY = "yrg-theme";
export const THEME_BG = { dark: "#0e0e10", light: "#fafafa" } as const;

/** Inline script run before paint so the right theme is applied without a flash. Dark is the default. */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}")||"dark";var d=p==="system"?matchMedia("(prefers-color-scheme: dark)").matches:p!=="light";var r=document.documentElement;r.classList.toggle("dark",d);var c=localStorage.getItem("yrg-cosmetic-theme");if(c)r.setAttribute("data-cosmetic-theme",c);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"${THEME_BG.dark}":"${THEME_BG.light}")}catch(e){}})();`;

export function getThemePref(): ThemePref {
  if (typeof window === "undefined") return "dark";
  const v = localStorage.getItem(THEME_KEY);
  return v === "light" || v === "system" ? v : "dark";
}

export function applyTheme(pref: ThemePref) {
  if (typeof window === "undefined") return;
  localStorage.setItem(THEME_KEY, pref);
  const dark = pref === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : pref === "dark";
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? THEME_BG.dark : THEME_BG.light);
  window.dispatchEvent(new Event("yrg-theme"));
}
