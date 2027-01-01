// src/game/store.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  BOOSTER_DEFS,
  CARD_DEFS,
  HERO_DEFS,
  SHIP_DEFS,
  makeDefaultDeckForHero,
  makeId,
  makeShipFromDef,
  makeStarterProfile,
} from './starter-data';
import { buildPath } from './event-engine';
import { MAP_LOCATIONS } from './map-config';
import type {
  BoosterRarity,
  Deck,
  Flight,
  HeroPassive,
  PlayerProfile,
  Rarity,
  Resources,
  Ship,
} from './types';
import {
  COLONY_MAX_HOURS,
  DECK_MAX_SIZE,
  DECK_SIZE,
  FLIGHT_CANCEL_REFUND,
  HERO_UNLOCK_COUNT,
  MARKET_DISCOUNT_PER_STATION,
  MARKET_EXCHANGE_RATE,
  MAX_SHIP_LEVEL,
  MAX_STATION_LEVEL,
  SHIP_UPGRADE_BASE_COST,
  SHIP_UPGRADE_STEP,
} from './types';

export function shipUpgradeCost(level: number): number {
  return SHIP_UPGRADE_BASE_COST + level * SHIP_UPGRADE_STEP;
}

type ProfileStore = {
  profile: PlayerProfile;
  hydrated: boolean;
  setHydrated: (v: boolean) => void;

  addResources: (delta: Partial<Resources>) => void;
  replaceProfile: (p: PlayerProfile) => void;
  resetProfile: () => void;

  renameDeck: (deckId: string, name: string) => void;
  updateDeck: (deckId: string, cardInstanceIds: string[]) => void;
  setActiveHero: (heroId: string) => void;
  setActiveDeck: (deckId: string) => void;

  setActiveShip: (shipId: string) => void;
  upgradeShip: (shipId: string) => { ok: boolean; reason?: string };
  buyShip: (shipDefId: string) => { ok: boolean; reason?: string };

  startFlight: (planetId: string) => { ok: boolean; reason?: string };
  cancelFlight: () => void;
  /** Сдвинуть индекс чекпоинта после события. Списывает топливо за следующий участок. */
  advanceCheckpoint: () => void;
  /** Обработать результат события (награды/штрафы). */
  resolveCheckpoint: (outcome: 'win' | 'lose' | 'skipped') => void;
  /** Проверить, не пора ли перевести полёт в at_checkpoint / done. Вызывается из map.tsx по таймеру. */
  completeFlightIfDue: () => void;

  collectColonyIncome: (planetId: string) => { amount: number } | null;
  simulateBotWin: (planetId: string) => void;
  upgradeStation: (planetId: string) => { ok: boolean; reason?: string };

  addStarsToCards: (cardInstanceIds: string[], stars: number) => void;

  exchangeResource: (
    from: keyof Resources,
    to: keyof Resources,
    amount: number,
  ) => { ok: boolean; reason?: string };

  openBooster: (boosterId: BoosterRarity) => { ok: boolean; reason?: string; cards?: string[] };

  checkHeroUnlock: () => string[];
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
                ? { ...d, cardInstanceIds: cardInstanceIds.slice(0, DECK_MAX_SIZE) }
                : d,
            ),
          },
        })),

      setActiveHero: (heroId) =>
        set((state) => {
          const hero = state.profile.heroes.find((h) => h.heroId === heroId);
          if (!hero?.unlocked) return state;
          const deck = state.profile.decks.find((d) => d.heroId === heroId);
          return {
            profile: {
              ...state.profile,
              activeHeroId: heroId,
              activeDeckId: deck?.id ?? null,
            },
          };
        }),

      setActiveDeck: (deckId) =>
        set((state) => {
          const deck = state.profile.decks.find((d) => d.id === deckId);
          if (!deck) return state;
          if (deck.cardInstanceIds.length < DECK_SIZE) return state;
          return {
            profile: {
              ...state.profile,
              activeDeckId: deckId,
              activeHeroId: deck.heroId,
            },
          };
        }),

      setActiveShip: (shipId) =>
        set((state) => {
          if (state.profile.activeFlight) return state;
          if (!state.profile.ships.find((s) => s.id === shipId)) return state;
          return { profile: { ...state.profile, activeShipId: shipId } };
        }),

      upgradeShip: (shipId) => {
        const state = get();
        const ship = state.profile.ships.find((s) => s.id === shipId);
        if (!ship) return { ok: false, reason: 'Корабль не найден' };
        if (ship.upgradeLevel >= MAX_SHIP_LEVEL) {
          return { ok: false, reason: 'Максимальный уровень' };
        }
        const cost = shipUpgradeCost(ship.upgradeLevel);
        if (state.profile.resources.materials < cost) {
          return { ok: false, reason: `Не хватает материалов (нужно ${cost})` };
        }
        set({
          profile: {
            ...state.profile,
            resources: {
              ...state.profile.resources,
              materials: state.profile.resources.materials - cost,
            },
            ships: state.profile.ships.map((s) =>
              s.id === shipId
                ? {
                    ...s,
                    upgradeLevel: s.upgradeLevel + 1,
                    baseBonusHp: s.baseBonusHp + 2,
                    fuelEfficiency: Math.max(0.7, s.fuelEfficiency - 0.1),
                    deckReserve: s.deckReserve + 2,
                  }
                : s,
            ),
          },
        });
        return { ok: true };
      },

      buyShip: (shipDefId) => {
        const state = get();
        const def = SHIP_DEFS.find((s) => s.id === shipDefId);
        if (!def) return { ok: false, reason: 'Корабль не найден' };
        if (state.profile.ships.some((s) => s.id === shipDefId)) {
          return { ok: false, reason: 'Уже куплен' };
        }
        if (state.profile.resources.credits < def.buyPrice) {
          return {
            ok: false,
            reason: `Не хватает кредитов (нужно ${def.buyPrice})`,
          };
        }
        const newShip = makeShipFromDef(def);
        set({
          profile: {
            ...state.profile,
            resources: {
              ...state.profile.resources,
              credits: state.profile.resources.credits - def.buyPrice,
            },
            ships: [...state.profile.ships, newShip],
          },
        });
        return { ok: true };
      },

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
        const fromPlanet = p.planets.find((x) => x.id === p.currentPlanetId) ?? planet;
        const now = Date.now();
        const path = buildPath(fromPlanet, planet);
        const totalSegments = path.length + 1; // старт→cp0, ..., cpN→планета
        const fuelPerSegment = Math.ceil(cost / totalSegments);
        const segmentDurationMs = Math.floor((planet.distance * 3000) / totalSegments);

        // Списываем топливо за первый участок (старт → cp0)
        const firstSpend = Math.min(fuelPerSegment, p.resources.fuel);
        const flight: Flight = {
          planetId,
          startedAt: now,
          arrivesAt: now + segmentDurationMs,
          fuelSpent: firstSpend,
          totalSegments,
          fuelPerSegment,
          path,
          currentCheckpointIdx: -1, // старт — летит к cp0
          status: 'flying',
          lastEventResult: null,
          segmentFuelSpent: true,
        };
        set({
          profile: {
            ...p,
            resources: { ...p.resources, fuel: p.resources.fuel - firstSpend },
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

      advanceCheckpoint: () =>
        set((state) => {
          const f = state.profile.activeFlight;
          if (!f) return state;
          if (f.status !== 'at_checkpoint') return state;

          const nextIdx = f.currentCheckpointIdx + 1;
          const isLast = nextIdx >= f.path.length;

          // Списываем за следующий участок
          let nextFuel = state.profile.resources.fuel;
          let nextFuelSpent = f.fuelSpent;
          const spend = Math.min(f.fuelPerSegment, nextFuel);
          nextFuel -= spend;
          nextFuelSpent += spend;

          const segmentDurationMs = Math.floor(
            ((f.arrivesAt - f.startedAt) * f.totalSegments) /
              Math.max(1, f.totalSegments),
          );

          return {
            profile: {
              ...state.profile,
              resources: { ...state.profile.resources, fuel: nextFuel },
              activeFlight: {
                ...f,
                currentCheckpointIdx: nextIdx,
                status: 'flying',
                arrivesAt: Date.now() + segmentDurationMs,
                fuelSpent: nextFuelSpent,
                segmentFuelSpent: true,
              },
            },
          };
        }),

      resolveCheckpoint: (outcome) =>
        set((state) => {
          const f = state.profile.activeFlight;
          if (!f) return state;
          const cpIdx = f.currentCheckpointIdx;
          const cp = cpIdx >= 0 && cpIdx < f.path.length ? f.path[cpIdx] : null;
          if (!cp) return state;

          let delta: Partial<Resources> = {};
          if (outcome === 'win') {
            switch (cp.event) {
              case 'race':
                delta = { credits: 30, fuel: 2 };
                break;
              case 'battle':
                delta = { credits: 40, equipment: 1 };
                break;
              case 'negotiation':
                delta = { credits: 20, materials: 2 };
                break;
              case 'trade':
                delta = { credits: 25, food: 3 };
                break;
              case 'defend':
                delta = { credits: 35, materials: 1 };
                break;
              case 'escort':
                delta = { credits: 30, fuel: 2 };
                break;
            }
          } else if (outcome === 'lose') {
            delta = { credits: -10 };
          }

          const r = state.profile.resources;
          const next: Resources = {
            credits: Math.max(0, r.credits + (delta.credits ?? 0)),
            fuel: Math.max(0, r.fuel + (delta.fuel ?? 0)),
            food: Math.max(0, r.food + (delta.food ?? 0)),
            materials: Math.max(0, r.materials + (delta.materials ?? 0)),
            equipment: Math.max(0, r.equipment + (delta.equipment ?? 0)),
          };
          return {
            profile: {
              ...state.profile,
              resources: next,
              activeFlight: {
                ...f,
                lastEventResult: outcome,
              },
            },
          };
        }),

      completeFlightIfDue: () => {
        const state = get();
        const f = state.profile.activeFlight;
        if (!f) return;
        // Случай 1: финальный участок (currentCheckpointIdx >= path.length), но status ещё 'flying'
        if (f.currentCheckpointIdx >= f.path.length && f.status === 'flying') {
          if (Date.now() >= f.arrivesAt) {
            set({
              profile: {
                ...state.profile,
                activeFlight: { ...f, status: 'done' },
              },
            });
          }
          return;
        }
        // Случай 2: статус 'done' → прибытие
        if (f.status === 'done') {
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
          return;
        }
        // Случай 3: status 'flying', но время прибытия на следующий чекпоинт прошло
        if (f.status === 'flying' && f.currentCheckpointIdx < f.path.length) {
          if (Date.now() >= f.arrivesAt) {
            const nextIdx = f.currentCheckpointIdx + 1;
            if (nextIdx >= f.path.length) {
              // Последний чекпоинт — финал
              set({
                profile: {
                  ...state.profile,
                  activeFlight: {
                    ...f,
                    currentCheckpointIdx: nextIdx,
                    status: 'done',
                  },
                },
              });
            } else {
              // Достигли очередного чекпоинта
              set({
                profile: {
                  ...state.profile,
                  activeFlight: {
                    ...f,
                    currentCheckpointIdx: nextIdx,
                    status: 'at_checkpoint',
                  },
                },
              });
            }
          }
        }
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
          const newStationLevel = Math.min(MAX_STATION_LEVEL, (planet.stationLevel ?? 0) + 1);
          return {
            profile: {
              ...state.profile,
              resources: {
                ...state.profile.resources,
                equipment: state.profile.resources.equipment + 1,
              },
              planets: state.profile.planets.map((p) =>
                p.id === planetId
                  ? {
                      ...p,
                      botDefeated: true,
                      colonyOwned: true,
                      stationLevel: newStationLevel,
                    }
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

      upgradeStation: (planetId) => {
        const state = get();
        const planet = state.profile.planets.find((p) => p.id === planetId);
        if (!planet || !planet.unlocked) return { ok: false, reason: 'Планета не открыта' };
        if (planet.stationLevel >= MAX_STATION_LEVEL) {
          return { ok: false, reason: 'Станция максимального уровня' };
        }
        const cost = 3;
        if (state.profile.resources.materials < cost) {
          return { ok: false, reason: `Не хватает материалов (нужно ${cost})` };
        }
        set({
          profile: {
            ...state.profile,
            resources: {
              ...state.profile.resources,
              materials: state.profile.resources.materials - cost,
            },
            planets: state.profile.planets.map((p) =>
              p.id === planetId ? { ...p, stationLevel: p.stationLevel + 1 } : p,
            ),
          },
        });
        return { ok: true };
      },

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

      exchangeResource: (from, to, amount) => {
        const state = get();
        if (from === to) return { ok: false, reason: 'Нельзя обменять на то же' };
        if (amount <= 0) return { ok: false, reason: 'Количество должно быть > 0' };
        const r = state.profile.resources;
        if (r[from] < amount) return { ok: false, reason: `Не хватает ${from}` };

        const totalStations = state.profile.planets.reduce(
          (sum, p) => sum + (p.stationLevel ?? 0),
          0,
        );
        const discount = 1 + totalStations * MARKET_DISCOUNT_PER_STATION;
        let received: number;
        if (to === 'credits') {
          received = Math.floor(amount * MARKET_EXCHANGE_RATE * discount);
        } else if (from === 'credits') {
          received = Math.floor((amount * MARKET_EXCHANGE_RATE) / discount);
        } else {
          const mid = amount * MARKET_EXCHANGE_RATE * discount;
          received = Math.floor((mid * MARKET_EXCHANGE_RATE) / discount);
        }
        if (received <= 0) return { ok: false, reason: 'Слишком маленькая сумма' };

        const next: Resources = { ...r };
        next[from] = r[from] - amount;
        next[to] = r[to] + received;
        set({ profile: { ...state.profile, resources: next } });
        return { ok: true };
      },

      openBooster: (boosterId) => {
        const state = get();
        const def = BOOSTER_DEFS.find((b) => b.id === boosterId);
        if (!def) return { ok: false, reason: 'Бустер не найден' };
        if (state.profile.resources.credits < def.price) {
          return { ok: false, reason: `Не хватает кредитов (нужно ${def.price})` };
        }

        const allCards = Object.values(CARD_DEFS);
        const cards: string[] = [];
        for (let i = 0; i < def.cardsCount; i++) {
          const rarity = rollRarity(def.weights);
          const pool = allCards.filter((c) => c.rarity === rarity);
          const finalPool = pool.length > 0 ? pool : allCards;
          const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
          cards.push(chosen.id);
        }

        const collection = [...state.profile.collection];
        for (const defId of cards) {
          const existing = collection.find((c) => c.defId === defId);
          if (existing) {
            existing.copies += 1;
          } else {
            collection.push({
              instanceId: makeId('card'),
              defId,
              stars: 0,
              copies: 1,
            });
          }
        }

        set({
          profile: {
            ...state.profile,
            resources: {
              ...state.profile.resources,
              credits: state.profile.resources.credits - def.price,
            },
            collection,
          },
        });

        get().checkHeroUnlock();

        return { ok: true, cards };
      },

      checkHeroUnlock: () => {
        const state = get();
        const unlocked: string[] = [];
        const collection = state.profile.collection;

        const byRarity: Record<Rarity, Set<string>> = {
          common: new Set(),
          rare: new Set(),
          epic: new Set(),
          legendary: new Set(),
        };
        for (const inst of collection) {
          const def = CARD_DEFS[inst.defId];
          if (!def) continue;
          byRarity[def.rarity].add(inst.defId);
        }

        const newHeroes = state.profile.heroes.map((h) => {
          if (h.unlocked) return h;
          const heroDef = HERO_DEFS.find((d) => d.id === h.heroId);
          if (!heroDef) return h;
          const count = byRarity[heroDef.unlockRarity].size;
          if (count >= HERO_UNLOCK_COUNT) {
            unlocked.push(heroDef.id);
            return { ...h, unlocked: true };
          }
          return h;
        });

        if (unlocked.length > 0) {
          const newDecks: Deck[] = [];
          for (const heroId of unlocked) {
            const already = state.profile.decks.find((d) => d.heroId === heroId);
            if (already) continue;
            const deck = makeDefaultDeckForHero(heroId, collection, true);
            newDecks.push(deck);
          }
          set({
            profile: {
              ...state.profile,
              heroes: newHeroes,
              decks: [...state.profile.decks, ...newDecks],
            },
          });
        }
        return unlocked;
      },
    }),
    {
      name: 'cosmic-colonies-profile-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 9,
      migrate: (persisted: any, _version: number) => {
        if (persisted?.profile) {
          persisted.profile.activeFlight = persisted.profile.activeFlight ?? null;
          persisted.profile.colonies = persisted.profile.colonies ?? [];

          persisted.profile.planets = (persisted.profile.planets ?? []).map((p: any) => {
            const loc = MAP_LOCATIONS.find((l) => l.id === p.id);
            return {
              ...p,
              stationLevel: p.stationLevel ?? (p.id === 'planet_home' ? 1 : 0),
              type: p.type ?? loc?.type ?? 'planet',
              position: p.position ?? loc?.position ?? { x: 0, z: 0 },
              color: p.color ?? loc?.color ?? 0x94a3b8,
            };
          });

          const existingIds = new Set(persisted.profile.planets.map((p: any) => p.id));
          for (const loc of MAP_LOCATIONS) {
            if (!existingIds.has(loc.id)) {
              persisted.profile.planets.push({
                id: loc.id,
                name: loc.name,
                description: loc.description,
                distance: loc.distance,
                unlocked: false,
                botDefeated: false,
                colonyOwned: false,
                colonyIncomePerHour: loc.colonyIncomePerHour,
                botDifficulty: loc.botDifficulty,
                stationLevel: 0,
                type: loc.type,
                position: loc.position,
                color: loc.color,
              });
            }
          }

          if (!persisted.profile.heroes) {
            persisted.profile.heroes = HERO_DEFS.map((h) => ({
              heroId: h.id,
              unlocked: h.id === 'hero_novice',
            }));
          }
          if (!persisted.profile.activeHeroId) {
            persisted.profile.activeHeroId = 'hero_novice';
          }
          persisted.profile.decks = (persisted.profile.decks ?? []).map((d: any) => ({
            ...d,
            heroId: d.heroId ?? 'hero_novice',
          }));

          persisted.profile.ships = (persisted.profile.ships ?? []).map((s: any) => ({
            ...s,
            upgradeLevel: s.upgradeLevel ?? 0,
            baseBonusHp: s.baseBonusHp ?? 0,
            deckReserve: s.deckReserve ?? 10,
            fuelEfficiency: s.fuelEfficiency ?? 1.0,
          }));
          if (persisted.profile.ships.length === 0) {
            const starterDef = SHIP_DEFS.find((s) => s.id === 'ship_scout');
            if (starterDef) {
              persisted.profile.ships.push(makeShipFromDef(starterDef));
            }
          }
          if (!persisted.profile.activeShipId) {
            persisted.profile.activeShipId = persisted.profile.ships[0]?.id ?? 'ship_scout';
          }

          // v8 → v9: обновить activeFlight
          if (persisted.profile.activeFlight) {
            const f = persisted.profile.activeFlight;
            if (typeof f.totalSegments !== 'number') {
              f.totalSegments = (f.path?.length ?? 0) + 1;
            }
            if (typeof f.fuelPerSegment !== 'number') {
              f.fuelPerSegment = Math.ceil((f.fuelSpent ?? 0) / Math.max(1, f.totalSegments));
            }
            if (f.path && f.path.length > 0 && (f.currentCheckpointIdx === undefined || f.currentCheckpointIdx < 0)) {
              f.currentCheckpointIdx = -1;
              f.status = 'flying';
            } else if (!f.path || f.path.length === 0) {
              f.path = [];
              f.currentCheckpointIdx = 0;
              f.status = 'done';
            }
          }
        }
        return persisted;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);

function rollRarity(weights: Record<Rarity, number>): Rarity {
  const roll = Math.random();
  let acc = 0;
  const order: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
  for (const r of order) {
    acc += weights[r] ?? 0;
    if (roll <= acc) return r;
  }
  return 'common';
}

export function getHeroPassive(heroId: string): HeroPassive {
  const def = HERO_DEFS.find((h) => h.id === heroId);
  return def?.passive ?? { type: 'none' };
}

export const useResources = () => useProfileStore((s) => s.profile.resources);