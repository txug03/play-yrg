// Client-only runtime for equipped/previewed themes, effects and sounds.
// Preview lives only in memory: reload, sign-out or leaving the shell resets it.
import { useSyncExternalStore } from "react";

export type RuntimeSlot = "tema" | "efeito" | "som";
export type PreviewItem = { id: string; categoria: RuntimeSlot; preco: number };
type State = { equipped: Partial<Record<RuntimeSlot, string | undefined>>; preview: PreviewItem | null; previewDark: boolean | null };

let state: State = { equipped: {}, preview: null, previewDark: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const COSMETIC_THEME_KEY = "yrg-cosmetic-theme";

export function setEquipped(e: State["equipped"]) {
  const cur = state.equipped;
  if (cur.tema === e.tema && cur.efeito === e.efeito && cur.som === e.som) return;
  state = { ...state, equipped: { tema: e.tema, efeito: e.efeito, som: e.som } };
  emit();
}
export function startPreview(item: PreviewItem) {
  state = { ...state, preview: item, previewDark: null };
  emit();
}
export function stopPreview() {
  if (!state.preview && state.previewDark === null) return;
  state = { ...state, preview: null, previewDark: null };
  emit();
}
export function setPreviewDark(d: boolean | null) {
  state = { ...state, previewDark: d };
  emit();
}
export const getRuntime = () => state;
/** Active slug for a slot: the previewed item wins over the equipped one. */
export function activeSlug(slot: RuntimeSlot) {
  return state.preview?.categoria === slot ? state.preview.id : state.equipped[slot];
}
export const isPreviewing = () => state.preview !== null;

export function useCosmeticRuntime() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export const themeKeyOf = (slug?: string) => slug?.replace(/^theme_/, "");

/** Shop tab to reopen when leaving a preview with "Back to shop". */
export const shopReturn = { tab: null as RuntimeSlot | null };
