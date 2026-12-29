// src/game/starter-data.ts
import type {
    CardDef,
    CardInstance,
    Deck,
    Planet,
    PlayerProfile,
    Ship,
  } from './types';
  
  /** Каталог всех карт в игре (пока минимум для старта) */
  export const CARD_DEFS: Record<string, CardDef> = {
    // ── Аватары ──
    scout_drone: {
      id: 'scout_drone',
      name: 'Дрон-разведчик',
      kind: 'avatar',
      rarity: 'common',
      cost: 1,
      attack: 1,
      health: 2,
      spell: 'none',
      skill: 'none',
      description: 'Лёгкий разведчик. Дёшево, сердито, ненадолго.',
    },
    marine_grunt: {
      id: 'marine_grunt',
      name: 'Пехотинец',
      kind: 'avatar',
      rarity: 'common',
      cost: 2,
      attack: 2,
      health: 3,
      spell: 'none',
      skill: 'none',
      description: 'Основной боец колоний.',
    },
    shield_bearer: {
      id: 'shield_bearer',
      name: 'Щитоносец',
      kind: 'avatar',
      rarity: 'common',
      cost: 2,
      attack: 1,
      health: 4,
      spell: 'shield_self',
      skill: 'shield_aura',
      description: 'При размещении получает щит и даёт +1 щит соседям по строке.',
    },
    twin_blade: {
      id: 'twin_blade',
      name: 'Двурукий клинок',
      kind: 'avatar',
      rarity: 'rare',
      cost: 3,
      attack: 2,
      health: 3,
      spell: 'double_strike',
      skill: 'none',
      description: 'Каждая вторая атака — двойной удар.',
    },
    field_medic: {
      id: 'field_medic',
      name: 'Полевой медик',
      kind: 'avatar',
      rarity: 'rare',
      cost: 2,
      attack: 1,
      health: 3,
      spell: 'heal_self',
      skill: 'none',
      description: 'При атаке лечится на 1.',
    },
    veteran_marine: {
      id: 'veteran_marine',
      name: 'Ветеран',
      kind: 'avatar',
      rarity: 'rare',
      cost: 3,
      attack: 3,
      health: 4,
      spell: 'pierce',
      skill: 'veteran',
      description: 'Игнорирует 1 защиты. Быстрее набирает звёзды.',
    },
    heavy_gunner: {
      id: 'heavy_gunner',
      name: 'Тяжёлый стрелок',
      kind: 'avatar',
      rarity: 'epic',
      cost: 4,
      attack: 3,
      health: 5,
      spell: 'aoe_side',
      skill: 'damage_aura',
      description: 'Задевает соседние ячейки. Даёт +1 атаки соседям.',
    },
    assassin: {
      id: 'assassin',
      name: 'Ассасин',
      kind: 'avatar',
      rarity: 'epic',
      cost: 3,
      attack: 4,
      health: 2,
      spell: 'snipe_back',
      skill: 'none',
      description: 'Стреляет в дальнюю строку.',
    },
    colossus: {
      id: 'colossus',
      name: 'Колосс',
      kind: 'avatar',
      rarity: 'legendary',
      cost: 5,
      attack: 5,
      health: 8,
      spell: 'none',
      skill: 'unyielding',
      description: 'Не умирает с первого удара — остаётся 1 hp.',
    },
  
    // ── События ──
    repair_base: {
      id: 'repair_base',
      name: 'Ремонт базы',
      kind: 'event',
      rarity: 'common',
      cost: 2,
      attack: 0,
      health: 0,
      spell: 'none',
      skill: 'none',
      description: 'Восстанавливает 3 hp одной ячейке базы.',
      eventEffect: 'repair_base',
    },
    base_aura_attack: {
      id: 'base_aura_attack',
      name: 'Боевой приказ',
      kind: 'event',
      rarity: 'rare',
      cost: 3,
      attack: 0,
      health: 0,
      spell: 'none',
      skill: 'none',
      description: 'База транслирует +1 атаки всем аватарам на поле.',
      eventEffect: 'base_aura_attack',
    },
    base_aura_shield: {
      id: 'base_aura_shield',
      name: 'Энергощит',
      kind: 'event',
      rarity: 'rare',
      cost: 3,
      attack: 0,
      health: 0,
      spell: 'none',
      skill: 'none',
      description: 'База транслирует +1 щит всем аватарам на поле.',
      eventEffect: 'base_aura_shield',
    },
    draw_extra: {
      id: 'draw_extra',
      name: 'Тактический резерв',
      kind: 'event',
      rarity: 'common',
      cost: 1,
      attack: 0,
      health: 0,
      spell: 'none',
      skill: 'none',
      description: 'Берёт дополнительную карту в этом ходу.',
      eventEffect: 'draw_extra',
    },
  };
  
  /** Функция для генерации уникальных id */
  export function makeId(prefix: string): string {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
  
  /** Стартовая коллекция — по 2 копии базовых карт + 1 редкая */
  export function makeStarterCollection(): CardInstance[] {
    const seed: Array<{ defId: string; copies: number }> = [
      { defId: 'scout_drone', copies: 3 },
      { defId: 'marine_grunt', copies: 3 },
      { defId: 'shield_bearer', copies: 2 },
      { defId: 'twin_blade', copies: 1 },
      { defId: 'field_medic', copies: 1 },
      { defId: 'repair_base', copies: 2 },
      { defId: 'draw_extra', copies: 1 },
    ];
    return seed.map((s) => ({
      instanceId: makeId('card'),
      defId: s.defId,
      stars: 0,
      copies: s.copies,
    }));
  }
  
  /** Стартовая колода — 10 карт из коллекции */
  export function makeStarterDeck(collection: CardInstance[]): Deck {
    const deckCardIds = collection.slice(0, 10).map((c) => c.instanceId);
    return {
      id: makeId('deck'),
      name: 'Стартовая колода',
      cardInstanceIds: deckCardIds,
    };
  }
  
  /** Стартовый корабль */
  export function makeStarterShip(): Ship {
    return {
      id: 'ship_scout',
      name: 'Скаут «Первопроходец»',
      fuelEfficiency: 1.0,
      baseBonusHp: 0,
      deckReserve: 10,
      upgradeLevel: 0,
    };
  }
  
  /** Стартовые планеты — одна открытая, остальные в тумане */
  export function makeStarterPlanets(): Planet[] {
    return [
      {
        id: 'planet_home',
        name: 'Домашняя колония',
        description: 'Родной мир. Тут всё началось.',
        distance: 0,
        unlocked: true,
        botDefeated: true,
        colonyOwned: true,
        colonyIncomePerHour: 10,
        botDifficulty: 'easy',
      },
      {
        id: 'planet_kepler',
        name: 'Кеплер-442b',
        description: 'Пустынный мир с ценными рудами.',
        distance: 10,
        unlocked: false,
        botDefeated: false,
        colonyOwned: false,
        colonyIncomePerHour: 25,
        botDifficulty: 'normal',
      },
      {
        id: 'planet_tycho',
        name: 'Тихо-9',
        description: 'Ледяная станция, забытая корпорацией.',
        distance: 25,
        unlocked: false,
        botDefeated: false,
        colonyOwned: false,
        colonyIncomePerHour: 50,
        botDifficulty: 'hard',
      },
      {
        id: 'planet_vela',
        name: 'Вела-X',
        description: 'Радиоактивные пустоши. Только для отчаянных.',
        distance: 50,
        unlocked: false,
        botDefeated: false,
        colonyOwned: false,
        colonyIncomePerHour: 100,
        botDifficulty: 'hard',
      },
    ];
  }
  
  /** Собираем стартовый профиль целиком */
  export function makeStarterProfile(): PlayerProfile {
    const collection = makeStarterCollection();
    const deck = makeStarterDeck(collection);
    return {
      playerId: makeId('player'),
      displayName: 'Командор',
      resources: {
        credits: 100,
        fuel: 15,
        food: 10,
        materials: 5,
        equipment: 2,
      },
      collection,
      decks: [deck],
      activeDeckId: deck.id,
      ships: [makeStarterShip()],
      activeShipId: 'ship_scout',
      planets: makeStarterPlanets(),
      currentPlanetId: 'planet_home',
      version: '0.0.1',
    };
  }