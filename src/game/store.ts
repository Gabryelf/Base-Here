// src/game/store.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { makeStarterProfile } from './starter-data';
import type { PlayerProfile, Resources } from './types';

type ProfileStore = {
  profile: PlayerProfile;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  /** Универсальное обновление ресурсов (delta, чтобы не перезаписывать всё) */
  addResources: (delta: Partial<Resources>) => void;
  /** Полная замена профиля — например, при сбросе или загрузке с сервера */
  replaceProfile: (p: PlayerProfile) => void;
  /** Сброс к стартовому профилю */
  resetProfile: () => void;
};

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set, get) => ({
      profile: makeStarterProfile(),
      hydrated: false,
      setHydrated: (v) => set({ hydrated: v }),

      addResources: (delta) =>
        set((state) => {
          const r = state.profile.resources;
          const next: Resources = {
            credits: Math.max(0, r.credits + (delta.credits ?? 0)),
            fuel: Math.max(0, r.fuel + (delta.fuel ?? 0)),
            food: Math.max(0, r.food + (delta.food ?? 0)),
            materials: Math.max(0, r.materials + (delta.materials ?? 0)),
            equipment: Math.max(0, r.equipment + (delta.equipment ?? 0)),
          };
          return { profile: { ...state.profile, resources: next } };
        }),

      replaceProfile: (p) => set({ profile: p }),

      resetProfile: () => set({ profile: makeStarterProfile() }),
    }),
    {
      name: 'cosmic-colonies-profile-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      // после гидратации помечаем это
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

/** Удобный хук — только ресурсы */
export const useResources = () => useProfileStore((s) => s.profile.resources);