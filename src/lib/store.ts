import { create } from 'zustand';
import { DEFAULT_SETTINGS, type Settings } from '@/db/settings';
import type { MoneyFormat } from './money';

type AppState = {
  /** Bumped after every write so screens know to reload their data. */
  version: number;
  settings: Settings;
  settingsLoaded: boolean;
  bump: () => void;
  setSettings: (s: Settings) => void;
  patchSettings: (s: Partial<Settings>) => void;
};

export const useApp = create<AppState>((set) => ({
  version: 0,
  settings: DEFAULT_SETTINGS,
  settingsLoaded: false,
  bump: () => set((s) => ({ version: s.version + 1 })),
  setSettings: (settings) => set({ settings, settingsLoaded: true }),
  patchSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
}));

export function useMoneyFormat(): MoneyFormat {
  const symbol = useApp((s) => s.settings.currencySymbol);
  const grouping = useApp((s) => s.settings.grouping);
  return { symbol, grouping };
}

export const bumpData = () => useApp.getState().bump();
