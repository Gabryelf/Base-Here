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

/** Тип карты — теперь только аватар */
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

/** Пассивный навык (аура) */
export type SkillId =
  | 'none'
  | 'damage_aura'
  | 'shield_aura'
  | 'scavenger'
  | 'veteran'
  | 'unyielding';

/** Цель атаки — куда бить в приоритете */
export type TargetPriority =
  | 'base'            // база в свой столбец
  | 'strongest_avatar' // самый сильный аватар врага по атаке
  | 'weakest_avatar'   // самый слабый аватар врага по hp
  | 'random_avatar';   // случайный аватар врага

/** Триггер при появлении на поле */
export type SummonTrigger =
  | 'none'
  | 'repair_base'           // +3 hp самой слабой ячейке базы
  | 'summon_drone_if_alone' // если рядом (в строке) пусто — призвать дрона-разведчика
  | 'shield_self'           // +1 щит себе
  | 'shield_aura';          // +1 щит соседям по строке

/** Триггер при гибели */
export type DeathTrigger =
  | 'none'
  | 'return_to_deck'         // вернуться в колоду (в drawPile)
  | 'draw_random'            // взять случайную карту из drawPile в руку
  | 'shuffle_from_discard'   // вернуть случайную карту из сброса (упрощённо — из drawPile) в колоду
  | 'heal_ally';             // вылечить случайного союзника на 2 hp

/** Триггер при перемещении (некоторые карты двигают других) */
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
  cost: number;      // цена в кредитах в магазине (для покупки)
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
  justMoved?: boolean; // флаг для onMove-триггера в этом ходу
};

/** Поле 5×5 */
export type BattleField = BattleCell[][];

/** База: 5 ячеек по столбцам */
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
  /** Карты, ушедшие в сброс (для возврата через триггеры) */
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

/** Константы боя */
export const BASE_CELL_HP = 10;
export const FIELD_SIZE = 5;
export const HAND_SIZE = 3;
export const ROW_UNLOCK_THRESHOLD = 2;

/** Константы колод */
export const DECK_SIZE = 10;        // минимум для боя
export const DECK_MAX_SIZE = 30;    // максимум карт в колоде
export const MAX_DECK_COUNT = 5;

/** Константы экономики */
export const COLONY_MAX_HOURS = 24;
export const FLIGHT_CANCEL_REFUND = 0.5;
export const SIMULATE_BOT_WIN = true;