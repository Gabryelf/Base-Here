// src/game/store.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { makeStarterProfile, makeId } from './starter-data';
import type { Deck, Flight, PlayerProfile, Resources } from './types';
import {
  COLONY_MAX_HOURS,
  DECK_SIZE,
  FLIGHT_CANCEL_REFUND,
  MAX_DECK_COUNT,
} from './types';

type ProfileStore = {
  profile: PlayerProfile;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;

  // ресурсы
  addResources: (delta: Partial<Resources>) => void;

  // профиль
  replaceProfile: (p: PlayerProfile) => void;
  resetProfile: () => void;

  // колоды
  createDeck: (name?: string) => string | null;
  deleteDeck: (deckId: string) => void;
  renameDeck: (deckId: string, name: string) => void;
  updateDeck: (deckId: string, cardInstanceIds: string[]) => void;
  setActiveDeck: (deckId: string) => void;

  // флот
  setActiveShip: (shipId: string) => void;

  // полёты
  startFlight: (planetId: string) => { ok: boolean; reason?: string };
  cancelFlight: () => void;
  completeFlightIfDue: () => void;

  // колонии
  collectColonyIncome: (planetId: string) => { amount: number } | null;

  // тестовая победа над ботом
  simulateBotWin: (planetId: string) => void;

  // звёзды картам
  addStarsToCards: (cardInstanceIds: string[], stars: number) => void;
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

      createDeck: (name) => {
        const state = get();
        if (state.profile.decks.length >= MAX_DECK_COUNT) return null;
        const id = makeId('deck');
        const deck: Deck = {
          id,
          name: name?.trim() || `Колода ${state.profile.decks.length + 1}`,
          cardInstanceIds: [],
        };
        set({
          profile: {
            ...state.profile,
            decks: [...state.profile.decks, deck],
          },
        });
        return id;
      },

      deleteDeck: (deckId) =>
        set((state) => {
          const decks = state.profile.decks.filter((d) => d.id !== deckId);
          let activeDeckId = state.profile.activeDeckId;
          if (activeDeckId === deckId) activeDeckId = decks[0]?.id ?? null;
          return { profile: { ...state.profile, decks, activeDeckId } };
        }),

      renameDeck: (deckId, name) =>
        set((state) => ({
          profile: {
            ...state.profile,
            decks: state.profile.decks.map((d) =>
              d.id === deckId ? { ...d, name: name.trim() || d.name } : d,
            ),
          },
        })),

      updateDeck: (deckId, cardInstanceIds) =>
        set((state) => ({
          profile: {
            ...state.profile,
            decks: state.profile.decks.map((d) =>
              d.id === deckId
                ? { ...d, cardInstanceIds: cardInstanceIds.slice(0, DECK_SIZE) }
                : d,
            ),
          },
        })),

      setActiveDeck: (deckId) =>
        set((state) => {
          const deck = state.profile.decks.find((d) => d.id === deckId);
          if (!deck) return state;
          if (deck.cardInstanceIds.length !== DECK_SIZE) return state;
          return { profile: { ...state.profile, activeDeckId: deckId } };
        }),

      setActiveShip: (shipId) =>
        set((state) => {
          if (state.profile.activeFlight) return state;
          if (!state.profile.ships.find((s) => s.id === shipId)) return state;
          return { profile: { ...state.profile, activeShipId: shipId } };
        }),

      startFlight: (planetId) => {
        const state = get();
        const p = state.profile;
        if (p.activeFlight) return { ok: false, reason: 'Уже в полёте' };
        const planet = p.planets.find((x) => x.id === planetId);
        if (!planet) return { ok: false, reason: 'Планета не найдена' };
        if (planet.unlocked) return { ok: false, reason: 'Планета уже открыта' };
        const ship = p.ships.find((s) => s.id === p.activeShipId) ?? p.ships[0];
        if (!ship) return { ok: false, reason: 'Нет корабля' };
        const cost = Math.ceil(planet.distance * ship.fuelEfficiency);
        if (p.resources.fuel < cost) {
          return { ok: false, reason: `Не хватает топлива (нужно ${cost})` };
        }
        const now = Date.now();
        const durationMs = planet.distance * 3000;
        const flight: Flight = {
          planetId,
          startedAt: now,
          arrivesAt: now + durationMs,
          fuelSpent: cost,
        };
        set({
          profile: {
            ...p,
            resources: { ...p.resources, fuel: p.resources.fuel - cost },
            activeFlight: flight,
          },
        });
        return { ok: true };
      },

      cancelFlight: () =>
        set((state) => {
          const f = state.profile.activeFlight;
          if (!f) return state;
          const refund = Math.floor(f.fuelSpent * FLIGHT_CANCEL_REFUND);
          return {
            profile: {
              ...state.profile,
              resources: {
                ...state.profile.resources,
                fuel: state.profile.resources.fuel + refund,
              },
              activeFlight: null,
            },
          };
        }),

      completeFlightIfDue: () => {
        const state = get();
        const f = state.profile.activeFlight;
        if (!f) return;
        if (Date.now() < f.arrivesAt) return;
        set({
          profile: {
            ...state.profile,
            planets: state.profile.planets.map((p) =>
              p.id === f.planetId ? { ...p, unlocked: true } : p,
            ),
            currentPlanetId: f.planetId,
            activeFlight: null,
          },
        });
      },

      collectColonyIncome: (planetId) => {
        const state = get();
        const planet = state.profile.planets.find((p) => p.id === planetId);
        if (!planet || !planet.colonyOwned) return null;
        const now = Date.now();
        const col = state.profile.colonies.find((c) => c.planetId === planetId);
        const last = col?.lastCollectedAt ?? now;
        const elapsedH = Math.min(
          COLONY_MAX_HOURS,
          (now - last) / (1000 * 60 * 60),
        );
        const amount = Math.floor(planet.colonyIncomePerHour * elapsedH);
        set({
          profile: {
            ...state.profile,
            resources: {
              ...state.profile.resources,
              credits: state.profile.resources.credits + amount,
            },
            colonies: col
              ? state.profile.colonies.map((c) =>
                  c.planetId === planetId ? { ...c, lastCollectedAt: now } : c,
                )
              : [
                  ...state.profile.colonies,
                  { planetId, lastCollectedAt: now },
                ],
          },
        });
        return { amount };
      },

      simulateBotWin: (planetId) =>
        set((state) => {
          const planet = state.profile.planets.find((p) => p.id === planetId);
          if (!planet || !planet.unlocked) return state;
          return {
            profile: {
              ...state.profile,
              planets: state.profile.planets.map((p) =>
                p.id === planetId
                  ? { ...p, botDefeated: true, colonyOwned: true }
                  : p,
              ),
              colonies: state.profile.colonies.some((c) => c.planetId === planetId)
                ? state.profile.colonies
                : [
                    ...state.profile.colonies,
                    { planetId, lastCollectedAt: Date.now() },
                  ],
            },
          };
        }),

      addStarsToCards: (cardInstanceIds, stars) =>
        set((state) => {
          const idSet = new Set(cardInstanceIds);
          return {
            profile: {
              ...state.profile,
              collection: state.profile.collection.map((c) =>
                idSet.has(c.instanceId)
                  ? { ...c, stars: Math.min(5, c.stars + stars) }
                  : c,
              ),
            },
          };
        }),
    }),
    {
      name: 'cosmic-colonies-profile-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persisted: any, _version: number) => {
        if (persisted?.profile) {
          persisted.profile.activeFlight = persisted.profile.activeFlight ?? null;
          persisted.profile.colonies = persisted.profile.colonies ?? [];
        }
        return persisted;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

/** Удобный хук — только ресурсы */
export const useResources = () => useProfileStore((s) => s.profile.resources);