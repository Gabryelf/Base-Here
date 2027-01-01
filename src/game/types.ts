// src/game/types.ts

export type Resources = {
  credits: number;
  fuel: number;
  food: number;
  materials: number;
  equipment: number;
};

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type CardKind = 'avatar';

export type SpellId =
  | 'none'
  | 'double_strike'
  | 'pierce'
  | 'aoe_side'
  | 'heal_self'
  | 'shield_self'
  | 'snipe_back';

export type SkillId =
  | 'none'
  | 'damage_aura'
  | 'shield_aura'
  | 'scavenger'
  | 'veteran'
  | 'unyielding';

export type TargetPriority =
  | 'base'
  | 'strongest_avatar'
  | 'weakest_avatar'
  | 'random_avatar';

export type SummonTrigger =
  | 'none'
  | 'repair_base'
  | 'summon_drone_if_alone'
  | 'shield_self'
  | 'shield_aura';

export type DeathTrigger =
  | 'none'
  | 'return_to_deck'
  | 'draw_random'
  | 'shuffle_from_discard'
  | 'heal_ally';

export type MoveTrigger = 'none' | 'heal_self' | 'buff_atk' | 'shield_self';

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

export type CardInstance = {
  instanceId: string;
  defId: string;
  stars: number;
  copies: number;
};

export type Deck = {
  id: string;
  heroId: string;
  name: string;
  cardInstanceIds: string[];
};

export type Ship = {
  id: string;
  name: string;
  fuelEfficiency: number;
  baseBonusHp: number;
  deckReserve: number;
  upgradeLevel: number;
};

export type ShipDef = {
  id: string;
  name: string;
  description: string;
  buyPrice: number;
  baseStats: {
    fuelEfficiency: number;
    baseBonusHp: number;
    deckReserve: number;
  };
  tier: 'starter' | 'medium' | 'heavy';
};

export type LocationType = 'planet' | 'station';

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
  stationLevel: number;
  type: LocationType;
  position: { x: number; z: number };
  color: number;
};

export type CheckpointKind = 'enemy' | 'friendly';

export type EventKind =
  | 'race'
  | 'battle'
  | 'negotiation'
  | 'trade'
  | 'defend'
  | 'escort';

export type PathCheckpoint = {
  id: string;
  kind: CheckpointKind;
  event: EventKind;
  position: { x: number; z: number };
  passed: boolean;
};

/**
 * Состояние полёта.
 *
 * currentCheckpointIdx:
 * - -1 — на старте (текущая планета), летит к чекпоинту 0
 * - 0..path.length-1 — на чекпоинте, ждёт события (status 'at_checkpoint')
 * - path.length — на последнем чекпоинте (после события), летит к планете (status 'flying' → 'done')
 *
 * totalSegments = path.length + 1 (старт→cp0, cp0→cp1, ..., cpN→планета).
 * fuelPerSegment — сколько топлива списывается за один участок.
 */
export type Flight = {
  planetId: string;
  startedAt: number;
  arrivesAt: number;
  fuelSpent: number;
  /** Всего участков (path.length + 1) */
  totalSegments: number;
  /** Топливо за один участок */
  fuelPerSegment: number;
  path: PathCheckpoint[];
  /** -1 = старт, 0..path.length-1 = чекпоинт, path.length = финиш */
  currentCheckpointIdx: number;
  status: 'flying' | 'at_checkpoint' | 'done';
  lastEventResult?: 'win' | 'lose' | 'skipped' | null;
  /** Флаг — списан ли топливо за текущий участок */
  segmentFuelSpent?: boolean;
};

export type ColonyState = {
  planetId: string;
  lastCollectedAt: number;
};

export type HeroPassive =
  | { type: 'none' }
  | { type: 'attack_bonus'; value: number }
  | { type: 'base_hp_bonus'; value: number };

export type HeroDef = {
  id: string;
  name: string;
  description: string;
  unlockRarity: Rarity;
  passive: HeroPassive;
};

export type HeroState = {
  heroId: string;
  unlocked: boolean;
};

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
  heroes: HeroState[];
  activeHeroId: string;
};

export type BattleCell = {
  cardInstanceId: string;
  defId: string;
  currentHp: number;
  currentAtk: number;
  shields?: number;
  attackCount?: number;
};

export type BattleField = BattleCell[][];
export type BaseState = number[];

export type BattleLogEntryType =
  | 'turn_start'
  | 'cast'
  | 'attack_base'
  | 'attack_avatar'
  | 'death'
  | 'trigger'
  | 'info'
  | 'winner';

export type BattleLogEntry = {
  id: string;
  turn: number;
  type: BattleLogEntryType;
  side: 'player' | 'enemy';
  text: string;
};

export type DamagePopup = {
  id: number;
  side: 'player' | 'enemy';
  kind: 'base' | 'avatar';
  row?: number;
  col: number;
  amount: number;
};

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
  log: BattleLogEntry[];
};

export type BoosterRarity = 'common' | 'rare' | 'epic';

export type BoosterDef = {
  id: BoosterRarity;
  name: string;
  description: string;
  price: number;
  cardsCount: number;
  weights: Record<Rarity, number>;
};

export const BASE_CELL_HP = 10;
export const FIELD_SIZE = 5;
export const HAND_SIZE = 3;
export const ROW_UNLOCK_THRESHOLD = 2;

export const DECK_SIZE = 10;
export const DECK_MAX_SIZE = 30;
export const MAX_DECK_COUNT = 5;

export const COLONY_MAX_HOURS = 24;
export const FLIGHT_CANCEL_REFUND = 0.5;
export const SIMULATE_BOT_WIN = true;

export const MARKET_EXCHANGE_RATE = 0.5;
export const MARKET_DISCOUNT_PER_STATION = 0.05;
export const MAX_STATION_LEVEL = 3;

export const SHIP_UPGRADE_BASE_COST = 5;
export const SHIP_UPGRADE_STEP = 3;
export const MAX_SHIP_LEVEL = 3;

export const HERO_UNLOCK_COUNT = 5;

export const CHECKPOINT_DISTANCE = 10;
export const MAX_CHECKPOINTS = 4;