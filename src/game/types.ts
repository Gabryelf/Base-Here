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
export type CardKind = 'avatar';

/** Спел (активный приём аватара при атаке) */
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

/** Цель атаки */
export type TargetPriority =
  | 'base'
  | 'strongest_avatar'
  | 'weakest_avatar'
  | 'random_avatar';

/** Триггер при появлении на поле */
export type SummonTrigger =
  | 'none'
  | 'repair_base'
  | 'summon_drone_if_alone'
  | 'shield_self'
  | 'shield_aura';

/** Триггер при гибели */
export type DeathTrigger =
  | 'none'
  | 'return_to_deck'
  | 'draw_random'
  | 'shuffle_from_discard'
  | 'heal_ally';

/** Триггер при перемещении */
export type MoveTrigger =
  | 'none'
  | 'heal_self'
  | 'buff_atk'
  | 'shield_self';

/** Определение карты в каталоге */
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
  priority: TargetPriority;
  alternative: TargetPriority;
  onSummon: SummonTrigger;
  onDeath: DeathTrigger;
  onMove: MoveTrigger;
  description: string;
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
  /** Уровень станции: 0 — нет, 1..3 — станция открыта */
  stationLevel: number;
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

/** Поле 5×5 */
export type BattleField = BattleCell[][];

/** База */
export type BaseState = number[];

/** Состояние боя */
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
  enemyDrawPile: string[];
  playerDiscard: string[];
  enemyDiscard: string[];
  winner?: 'player' | 'enemy';
  rewards?: {
    credits: number;
    food: number;
    fuel: number;
    stars: number;
  };
};

/** Редкость бустера */
export type BoosterRarity = 'common' | 'rare' | 'epic';

/** Описание бустера */
export type BoosterDef = {
  id: BoosterRarity;
  name: string;
  description: string;
  price: number;
  cardsCount: number;
  /** Шансы выпадения по редкостям (сумма = 1) */
  weights: Record<Rarity, number>;
};

/** Константы боя */
export const BASE_CELL_HP = 10;
export const FIELD_SIZE = 5;
export const HAND_SIZE = 3;
export const ROW_UNLOCK_THRESHOLD = 2;

/** Константы колод */
export const DECK_SIZE = 10;
export const DECK_MAX_SIZE = 30;
export const MAX_DECK_COUNT = 5;

/** Константы экономики */
export const COLONY_MAX_HOURS = 24;
export const FLIGHT_CANCEL_REFUND = 0.5;
export const SIMULATE_BOT_WIN = true;

/** Константы рынка */
export const MARKET_EXCHANGE_RATE = 0.5;  // базовая «невыгодность»: 1 ресурс = 0.5 кредита при продаже
export const MARKET_DISCOUNT_PER_STATION = 0.05;  // +5% к курсу за каждую открытую станцию
export const MAX_STATION_LEVEL = 3;

/** Константы флота */
export const SHIP_UPGRADE_BASE_COST = 5;   // материалов на 0 → 1
export const SHIP_UPGRADE_STEP = 3;         // +3 за каждый следующий уровень
export const MAX_SHIP_LEVEL = 3;