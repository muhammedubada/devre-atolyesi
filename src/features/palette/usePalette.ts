/** Komut paletinin açık/kapalı durumu (kalıcı değil) */
import { create } from 'zustand';

interface PaletteState { open: boolean; setOpen(v: boolean): void; toggle(): void }

export const usePalette = create<PaletteState>((set) => ({
  open: false,
  setOpen: (v) => set({ open: v }),
  toggle: () => set((s) => ({ open: !s.open })),
}));

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
