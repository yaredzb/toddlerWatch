import { create } from 'zustand';

export type AppearancePreference = 'system' | 'light' | 'dark';

type PreferencesState = {
  appearance: AppearancePreference;
  setAppearance: (appearance: AppearancePreference) => void;
};

/** Device-level app preferences. In memory for now; persist with AsyncStorage later. */
export const usePreferences = create<PreferencesState>((set) => ({
  appearance: 'system',
  setAppearance: (appearance) => set({ appearance }),
}));
