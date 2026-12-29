// src/game/types.ts

/** Ресурсы игрока */
export type Resources = {
  credits: number;
  fuel: number;
  food: number;
  materials: number;
  equipment: number;
};

/** Редкость карты */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/** Тип карты */
export type CardKind = 'avatar' | 'event';

/** Спел (активный приём аватара) */
export type SpellId =
  | 'none'
  | 'double_strike'
  | 'pierce'
  | 'aoe_side'
  | 'heal_self'
  | 'shield_self'
  | 'snipe_back';

/** Пассивный навык */
export type SkillId =
  | 'none'
  | 'damage_aura'
  | 'shield_aura'
  | 'scavenger'
  | 'veteran'
  | 'unyielding';

/** Определение карты в коллекции */
export type CardDef = {
  id: string;
  name: string;
  kind: CardKind;
  rarity: Rarity;
  cost: number;
  attack: number;
  health: number;
  spell: SpellId;
  skill: SkillId;
  description: string;
  eventEffect?: 'repair_base' | 'base_aura_attack' | 'base_aura_shield' | 'draw_extra';
};

/** Экземпляр карты в коллекции игрока */
export type CardInstance = {
  instanceId: string;
  defId: string;
  stars: number;
  copies: number;
};

/** Колода */
export type Deck = {
  id: string;
  name: string;
  cardInstanceIds: string[];
};

/** Корабль */
export type Ship = {
  id: string;
  name: string;
  fuelEfficiency: number;
  baseBonusHp: number;
  deckReserve: number;
  upgradeLevel: number;
};

/** Планета */
export type Planet = {
  id: string;
  name: string;
  description: string;
  distance: number;
  unlocked: boolean;
  botDefeated: boolean;
  colonyOwned: boolean;
  colonyIncomePerHour: number;
  botDifficulty: 'easy' | 'normal' | 'hard';
};

/** Полёт на планету */
export type Flight = {
  planetId: string;
  startedAt: number;
  arrivesAt: number;
  fuelSpent: number;
};

/** Состояние колонии (доход) */
export type ColonyState = {
  planetId: string;
  lastCollectedAt: number;
};

/** Профиль игрока */
export type PlayerProfile = {
  playerId: string;
  displayName: string;
  resources: Resources;
  collection: CardInstance[];
  decks: Deck[];
  activeDeckId: string | null;
  ships: Ship[];
  activeShipId: string | null;
  planets: Planet[];
  currentPlanetId: string;
  version: string;
  activeFlight: Flight | null;
  colonies: ColonyState[];
};

/** Ячейка поля в бою */
export type BattleCell = {
  cardInstanceId: string;
  defId: string;
  currentHp: number;
  currentAtk: number;
  shields?: number;
  attackCount?: number;
};

/** Поле 5×5 — массив строк, где 0 — ближняя к базе строка */
export type BattleField = BattleCell[][];

/** Сторона боя */
export type BattleSide = 'player' | 'enemy';

/** База: 5 ячеек по столбцам */
export type BaseState = number[];

/** Состояние всего боя (живёт в памяти, не в AsyncStorage) */
export type BattleState = {
  planetId: string;
  opponent: 'bot' | 'player';
  turn: number;
  phase: 'player_turn' | 'enemy_turn' | 'finished';
  playerField: BattleField;
  enemyField: BattleField;
  playerBase: BaseState;
  enemyBase: BaseState;
  playerHand: string[];
  drawPile: string[];
  enemyHand: string[];
  winner?: 'player' | 'enemy';
  rewards?: {
    credits: number;
    food: number;
    fuel: number;
    stars: number;
  };
};

/** Константы боя */
export const BASE_CELL_HP = 10;
export const FIELD_SIZE = 5;
export const HAND_SIZE = 3;
export const ROW_UNLOCK_THRESHOLD = 2;

/** Константы колод */
export const DECK_SIZE = 10;
export const MAX_DECK_COUNT = 5;

/** Константы экономики */
export const COLONY_MAX_HOURS = 24;
export const FLIGHT_CANCEL_REFUND = 0.5;
export const SIMULATE_BOT_WIN = true;