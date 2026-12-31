// src/game/starter-data.ts
import type {
  BoosterDef,
  CardDef,
  CardInstance,
  Deck,
  HeroDef,
  HeroState,
  Planet,
  PlayerProfile,
  Rarity,
  Ship,
  ShipDef,
} from './types';
import { DECK_MAX_SIZE, DECK_SIZE } from './types';

export const CARD_DEFS: Record<string, CardDef> = {
  scout_drone: {
    id: 'scout_drone',
    name: 'Дрон-разведчик',
    kind: 'avatar',
    rarity: 'common',
    cost: 20,
    attack: 1,
    health: 2,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'draw_random',
    onMove: 'none',
    description: 'Лёгкий разведчик. При гибели тянет случайную карту из колоды.',
  },
  marine_grunt: {
    id: 'marine_grunt',
    name: 'Пехотинец',
    kind: 'avatar',
    rarity: 'common',
    cost: 30,
    attack: 2,
    health: 3,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Основной боец колоний. Простой, надёжный.',
  },
  shield_bearer: {
    id: 'shield_bearer',
    name: 'Щитоносец',
    kind: 'avatar',
    rarity: 'common',
    cost: 35,
    attack: 1,
    health: 4,
    spell: 'shield_self',
    skill: 'shield_aura',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'shield_self',
    onDeath: 'none',
    onMove: 'none',
    description: 'При появлении получает щит и даёт +1 щит соседям по строке.',
  },
  twin_blade: {
    id: 'twin_blade',
    name: 'Двурукий клинок',
    kind: 'avatar',
    rarity: 'rare',
    cost: 60,
    attack: 2,
    health: 3,
    spell: 'double_strike',
    skill: 'none',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Каждая вторая атака — двойной удар.',
  },
  field_medic: {
    id: 'field_medic',
    name: 'Полевой медик',
    kind: 'avatar',
    rarity: 'rare',
    cost: 55,
    attack: 1,
    health: 3,
    spell: 'heal_self',
    skill: 'none',
    priority: 'base',
    alternative: 'weakest_avatar',
    onSummon: 'repair_base',
    onDeath: 'none',
    onMove: 'none',
    description: 'При появлении чинит базу на 3 hp. При атаке лечится на 1.',
  },
  veteran_marine: {
    id: 'veteran_marine',
    name: 'Ветеран',
    kind: 'avatar',
    rarity: 'rare',
    cost: 65,
    attack: 3,
    health: 4,
    spell: 'pierce',
    skill: 'veteran',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Игнорирует 1 защиты. Быстрее набирает звёзды.',
  },
  heavy_gunner: {
    id: 'heavy_gunner',
    name: 'Тяжёлый стрелок',
    kind: 'avatar',
    rarity: 'epic',
    cost: 100,
    attack: 3,
    health: 5,
    spell: 'aoe_side',
    skill: 'damage_aura',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Задевает соседние столбцы. Даёт +1 атаки соседям по строке.',
  },
  assassin: {
    id: 'assassin',
    name: 'Ассасин',
    kind: 'avatar',
    rarity: 'epic',
    cost: 90,
    attack: 4,
    health: 2,
    spell: 'snipe_back',
    skill: 'none',
    priority: 'base',
    alternative: 'weakest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Стреляет в центральный столбец. При отсутствии цели ищет слабейшего врага.',
  },
  colossus: {
    id: 'colossus',
    name: 'Колосс',
    kind: 'avatar',
    rarity: 'legendary',
    cost: 200,
    attack: 5,
    health: 8,
    spell: 'none',
    skill: 'unyielding',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Не умирает с первого удара — остаётся 1 hp.',
  },
  drone_swarm: {
    id: 'drone_swarm',
    name: 'Рой дронов',
    kind: 'avatar',
    rarity: 'rare',
    cost: 70,
    attack: 1,
    health: 1,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'random_avatar',
    onSummon: 'summon_drone_if_alone',
    onDeath: 'return_to_deck',
    onMove: 'none',
    description: 'Если рядом пусто — призывает дрона. При гибели возвращается в колоду.',
  },
  medic_drone: {
    id: 'medic_drone',
    name: 'Дрон-медик',
    kind: 'avatar',
    rarity: 'common',
    cost: 40,
    attack: 0,
    health: 2,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'weakest_avatar',
    onSummon: 'repair_base',
    onDeath: 'heal_ally',
    onMove: 'none',
    description: 'Чинит базу при появлении. При гибели лечит союзника на 2.',
  },
  guardian: {
    id: 'guardian',
    name: 'Страж',
    kind: 'avatar',
    rarity: 'epic',
    cost: 110,
    attack: 2,
    health: 6,
    spell: 'shield_self',
    skill: 'shield_aura',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'shield_aura',
    onDeath: 'shuffle_from_discard',
    onMove: 'shield_self',
    description: 'Щит себе и соседям. При гибели возвращает карту из сброса в колоду.',
  },
  berserker: {
    id: 'berserker',
    name: 'Берсерк',
    kind: 'avatar',
    rarity: 'rare',
    cost: 75,
    attack: 4,
    health: 2,
    spell: 'double_strike',
    skill: 'none',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'draw_random',
    onMove: 'buff_atk',
    description: 'Двойной удар. При гибели тянет карту. При перемещении получает +1 атаки.',
  },
  engineer: {
    id: 'engineer',
    name: 'Инженер',
    kind: 'avatar',
    rarity: 'common',
    cost: 45,
    attack: 1,
    health: 3,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'weakest_avatar',
    onSummon: 'repair_base',
    onDeath: 'none',
    onMove: 'heal_self',
    description: 'Чинит базу при появлении. При перемещении лечится на 2.',
  },
  shadow: {
    id: 'shadow',
    name: 'Тень',
    kind: 'avatar',
    rarity: 'epic',
    cost: 95,
    attack: 3,
    health: 2,
    spell: 'pierce',
    skill: 'none',
    priority: 'strongest_avatar',
    alternative: 'base',
    onSummon: 'none',
    onDeath: 'return_to_deck',
    onMove: 'none',
    description: 'Атакует сильнейшего врага. При гибели возвращается в колоду.',
  },
  sniper: {
    id: 'sniper',
    name: 'Снайпер',
    kind: 'avatar',
    rarity: 'rare',
    cost: 80,
    attack: 3,
    health: 2,
    spell: 'snipe_back',
    skill: 'none',
    priority: 'weakest_avatar',
    alternative: 'base',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'Атакует слабейшего врага. Если врагов нет — бьёт по базе.',
  },
  commando: {
    id: 'commando',
    name: 'Коммандо',
    kind: 'avatar',
    rarity: 'rare',
    cost: 85,
    attack: 3,
    health: 3,
    spell: 'aoe_side',
    skill: 'scavenger',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'none',
    onMove: 'none',
    description: 'AoE-удар. При победе приносит +1 кредит.',
  },
  titan: {
    id: 'titan',
    name: 'Титан',
    kind: 'avatar',
    rarity: 'legendary',
    cost: 250,
    attack: 6,
    health: 10,
    spell: 'none',
    skill: 'unyielding',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'shield_self',
    onDeath: 'none',
    onMove: 'none',
    description: 'Огромный боец. При появлении получает щит. Не умирает с первого удара.',
  },
  drone_mother: {
    id: 'drone_mother',
    name: 'Матка дронов',
    kind: 'avatar',
    rarity: 'legendary',
    cost: 220,
    attack: 2,
    health: 6,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'random_avatar',
    onSummon: 'summon_drone_if_alone',
    onDeath: 'return_to_deck',
    onMove: 'none',
    description: 'Призывает дрона при появлении. При гибели возвращается в колоду.',
  },
  medic_veteran: {
    id: 'medic_veteran',
    name: 'Медик-ветеран',
    kind: 'avatar',
    rarity: 'epic',
    cost: 105,
    attack: 2,
    health: 4,
    spell: 'heal_self',
    skill: 'none',
    priority: 'base',
    alternative: 'weakest_avatar',
    onSummon: 'repair_base',
    onDeath: 'heal_ally',
    onMove: 'heal_self',
    description: 'Чинит базу, лечится при атаке, лечит союзника при гибели.',
  },
  iron_wall: {
    id: 'iron_wall',
    name: 'Железная стена',
    kind: 'avatar',
    rarity: 'epic',
    cost: 115,
    attack: 0,
    health: 9,
    spell: 'shield_self',
    skill: 'shield_aura',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'shield_aura',
    onDeath: 'none',
    onMove: 'shield_self',
    description: 'Огромный щит. Не атакует, но защищает соседей.',
  },
  stormtrooper: {
    id: 'stormtrooper',
    name: 'Штурмовик',
    kind: 'avatar',
    rarity: 'common',
    cost: 50,
    attack: 3,
    health: 2,
    spell: 'none',
    skill: 'none',
    priority: 'base',
    alternative: 'strongest_avatar',
    onSummon: 'none',
    onDeath: 'draw_random',
    onMove: 'none',
    description: 'Дешёвый боец. При гибели тянет карту.',
  },
};

export const BOOSTER_DEFS: BoosterDef[] = [
  {
    id: 'common',
    name: 'Обычный бустер',
    description: '3 карты. Шанс на редкую — 20%, на эпик — 5%.',
    price: 100,
    cardsCount: 3,
    weights: { common: 0.75, rare: 0.2, epic: 0.05, legendary: 0 },
  },
  {
    id: 'rare',
    name: 'Редкий бустер',
    description: '4 карты. Шанс на редкую — 45%, на эпик — 15%.',
    price: 250,
    cardsCount: 4,
    weights: { common: 0.4, rare: 0.45, epic: 0.15, legendary: 0 },
  },
  {
    id: 'epic',
    name: 'Эпический бустер',
    description: '5 карт. Шанс на эпик — 30%, на легендарку — 5%.',
    price: 600,
    cardsCount: 5,
    weights: { common: 0.15, rare: 0.5, epic: 0.3, legendary: 0.05 },
  },
];

export const HERO_DEFS: HeroDef[] = [
  {
    id: 'hero_novice',
    name: 'Новобранец',
    description: 'Зелёный командир. Никаких бонусов, но с него всё начинается.',
    unlockRarity: 'common',
    passive: { type: 'none' },
  },
  {
    id: 'hero_tactician',
    name: 'Тактик',
    description: 'Понимает поле. Все его аватары бьют на 1 сильнее.',
    unlockRarity: 'rare',
    passive: { type: 'attack_bonus', value: 1 },
  },
  {
    id: 'hero_general',
    name: 'Полководец',
    description: 'Укрепляет базу. +1 hp каждой ячейке базы.',
    unlockRarity: 'epic',
    passive: { type: 'base_hp_bonus', value: 1 },
  },
  {
    id: 'hero_admiral',
    name: 'Адмирал',
    description: 'Легенда флота. +2 атаки всем аватарам.',
    unlockRarity: 'legendary',
    passive: { type: 'attack_bonus', value: 2 },
  },
];

/** Каталог кораблей */
export const SHIP_DEFS: ShipDef[] = [
  {
    id: 'ship_scout',
    name: 'Скаут «Первопроходец»',
    description: 'Лёгкий разведчик. Дёшев в топливе, но слабый бонус к базе.',
    buyPrice: 0, // стартовый, бесплатный
    baseStats: {
      fuelEfficiency: 1.0,
      baseBonusHp: 0,
      deckReserve: 10,
    },
    tier: 'starter',
  },
  {
    id: 'ship_frigate',
    name: 'Фрегат «Страж»',
    description: 'Сбалансированный корабль. +2 hp базы, +2 резерва, чуть больше топлива.',
    buyPrice: 500,
    baseStats: {
      fuelEfficiency: 0.95,
      baseBonusHp: 2,
      deckReserve: 12,
    },
    tier: 'medium',
  },
  {
    id: 'ship_dreadnought',
    name: 'Дредноут «Гроза»',
    description: 'Тяжёлый крейсер. +4 hp базы, +4 резерва, экономичный.',
    buyPrice: 1200,
    baseStats: {
      fuelEfficiency: 0.85,
      baseBonusHp: 4,
      deckReserve: 14,
    },
    tier: 'heavy',
  },
];

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function makeStarterCollection(): CardInstance[] {
  const seed: Array<{ defId: string; copies: number }> = [
    { defId: 'scout_drone', copies: 2 },
    { defId: 'marine_grunt', copies: 2 },
    { defId: 'shield_bearer', copies: 1 },
    { defId: 'twin_blade', copies: 1 },
    { defId: 'field_medic', copies: 1 },
    { defId: 'veteran_marine', copies: 1 },
    { defId: 'engineer', copies: 1 },
    { defId: 'medic_drone', copies: 1 },
    { defId: 'berserker', copies: 1 },
    { defId: 'assassin', copies: 1 },
    { defId: 'heavy_gunner', copies: 1 },
  ];
  return seed.map((s) => ({
    instanceId: makeId('card'),
    defId: s.defId,
    stars: 0,
    copies: s.copies,
  }));
}

export function makeDefaultDeckForHero(
  heroId: string,
  collection: CardInstance[],
  _heroUnlocked: boolean,
): Deck {
  const heroDef = HERO_DEFS.find((h) => h.id === heroId);
  const name = `Колода ${heroDef?.name ?? heroId}`;
  const deckCardIds: string[] = [];

  type PoolCard = { instanceId: string; defId: string; rarity: Rarity; copies: number };
  const pool: PoolCard[] = [];
  for (const inst of collection) {
    const def = CARD_DEFS[inst.defId];
    if (!def) continue;
    pool.push({
      instanceId: inst.instanceId,
      defId: inst.defId,
      rarity: def.rarity,
      copies: inst.copies,
    });
  }

  const targetRarity = heroDef?.unlockRarity ?? 'common';

  const targetCards = pool.filter((c) => c.rarity === targetRarity);
  for (const c of targetCards) {
    for (let i = 0; i < c.copies; i++) {
      if (deckCardIds.length >= DECK_MAX_SIZE) break;
      deckCardIds.push(c.instanceId);
    }
  }

  if (deckCardIds.length < DECK_SIZE) {
    const commonCards = pool.filter((c) => c.rarity === 'common');
    for (const c of commonCards) {
      const alreadyInDeck = deckCardIds.filter((id) => id === c.instanceId).length;
      for (let i = alreadyInDeck; i < c.copies; i++) {
        if (deckCardIds.length >= DECK_SIZE) break;
        deckCardIds.push(c.instanceId);
      }
      if (deckCardIds.length >= DECK_SIZE) break;
    }
  }

  if (deckCardIds.length < DECK_SIZE) {
    for (const c of pool) {
      const alreadyInDeck = deckCardIds.filter((id) => id === c.instanceId).length;
      for (let i = alreadyInDeck; i < c.copies; i++) {
        if (deckCardIds.length >= DECK_SIZE) break;
        deckCardIds.push(c.instanceId);
      }
      if (deckCardIds.length >= DECK_SIZE) break;
    }
  }

  return {
    id: makeId('deck'),
    heroId,
    name,
    cardInstanceIds: deckCardIds.slice(0, DECK_MAX_SIZE),
  };
}

/** Создать Ship из ShipDef (для покупки или старта) */
export function makeShipFromDef(def: ShipDef): Ship {
  return {
    id: def.id,
    name: def.name,
    fuelEfficiency: def.baseStats.fuelEfficiency,
    baseBonusHp: def.baseStats.baseBonusHp,
    deckReserve: def.baseStats.deckReserve,
    upgradeLevel: 0,
  };
}

export function makeStarterShip(): Ship {
  const def = SHIP_DEFS.find((s) => s.id === 'ship_scout')!;
  return makeShipFromDef(def);
}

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
      stationLevel: 1,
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
      stationLevel: 0,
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
      stationLevel: 0,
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
      stationLevel: 0,
    },
  ];
}

export function makeStarterHeroes(): HeroState[] {
  return HERO_DEFS.map((h) => ({
    heroId: h.id,
    unlocked: h.id === 'hero_novice',
  }));
}

export function makeStarterProfile(): PlayerProfile {
  const collection = makeStarterCollection();
  const deck = makeDefaultDeckForHero('hero_novice', collection, true);
  return {
    playerId: makeId('player'),
    displayName: 'Командор',
    resources: {
      credits: 200,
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
    version: '0.1.9',
    activeFlight: null,
    colonies: [],
    heroes: makeStarterHeroes(),
    activeHeroId: 'hero_novice',
  };
}