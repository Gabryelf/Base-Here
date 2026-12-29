// src/game/types.ts

/** Ресурсы игрока */
export type Resources = {
  credits: number;    // общая валюта
  fuel: number;       // топливо для полётов
  food: number;       // провизия для боя
  materials: number;  // материалы для апгрейда корабля
  equipment: number;  // экипировка для прокачки карт дублями
};

/** Редкость карты */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

/** Тип карты */
export type CardKind = 'avatar' | 'event';

/** Спел (активный приём аватара) */
export type SpellId =
  | 'none'
  | 'double_strike'    // каждая вторая атака — двойной удар
  | 'pierce'           // игнорирует часть защиты
  | 'aoe_side'         // задевает соседние ячейки
  | 'heal_self'        // лечится при атаке
  | 'shield_self'      // получает щит при размещении
  | 'snipe_back';      // стреляет в дальнюю строку

/** Пассивный навык */
export type SkillId =
  | 'none'
  | 'damage_aura'      // +1 атака соседям по строке
  | 'shield_aura'      // +1 щит соседям по строке
  | 'scavenger'        // +1 кредит при победе в бою
  | 'veteran'          // быстрее получает звёзды
  | 'unyielding';      // не умирает с первого удара (остаётся 1 hp)

/** Определение карты в коллекции */
export type CardDef = {
  id: string;          // уникальный id карты-типа
  name: string;
  kind: CardKind;
  rarity: Rarity;
  cost: number;        // стоимость каста в кредитах за ход (резерв, пока не используется)
  attack: number;      // для avatar
  health: number;      // для avatar
  spell: SpellId;
  skill: SkillId;
  description: string;
  // для event:
  eventEffect?: 'repair_base' | 'base_aura_attack' | 'base_aura_shield' | 'draw_extra';
};

/** Экземпляр карты в коллекции игрока */
export type CardInstance = {
  instanceId: string;  // уникальный id конкретной карты
  defId: string;       // ссылка на CardDef.id
  stars: number;       // опыт (звёзды) 0..5
  copies: number;      // сколько дублей (для улучшения)
};

/** Колода */
export type Deck = {
  id: string;
  name: string;
  cardInstanceIds: string[]; // до 10 карт, см. DECK_SIZE
};

/** Корабль */
export type Ship = {
  id: string;
  name: string;
  fuelEfficiency: number;  // множитель расхода топлива
  baseBonusHp: number;     // бонус к hp ячеек базы в бою
  deckReserve: number;     // размер резерва колоды
  upgradeLevel: number;
};

/** Планета */
export type Planet = {
  id: string;
  name: string;
  description: string;
  distance: number;        // сколько топлива на полёт (базово)
  unlocked: boolean;
  botDefeated: boolean;    // побеждён ли бот → открывается PvP
  colonyOwned: boolean;    // есть ли колония (приносит кредиты)
  colonyIncomePerHour: number;
  botDifficulty: 'easy' | 'normal' | 'hard';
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
  // новое в v0.0.3:
  activeFlight: Flight | null;
  colonies: ColonyState[];
};

/** Константы правил */
export const DECK_SIZE = 10;
export const MAX_DECK_COUNT = 5;

/** Полёт на планету */
export type Flight = {
  planetId: string;
  startedAt: number;      // ms
  arrivesAt: number;      // ms
  fuelSpent: number;      // сколько топлива списано
};

/** Состояние колонии (доход) */
export type ColonyState = {
  planetId: string;
  lastCollectedAt: number; // ms, когда последний раз собирали
};

/** Константы экономики */
export const COLONY_MAX_HOURS = 24;        // максимум накопления дохода
export const FLIGHT_CANCEL_REFUND = 0.5;   // возврат топлива при отмене
export const SIMULATE_BOT_WIN = true;      // для v0.0.3 — тестовая победа

/** Ячейка поля в бою */
export type BattleCell = {
  cardInstanceId: string;
  defId: string;
  currentHp: number;   // текущее здоровье (может быть < health)
  currentAtk: number;  // текущая атака (учитывает бафы)
  shields?: number;    // щит (для будущих версий)
};

/** Поле 5×5 — массив строк, где 0 — ближняя к базе строка */
export type BattleField = BattleCell[][];

/** Сторона боя */
export type BattleSide = 'player' | 'enemy';

/** База: 5 ячеек по столбцам */
export type BaseState = number[]; // длина 5, hp каждой ячейки

/** Состояние всего боя (живёт в памяти, не в AsyncStorage) */
export type BattleState = {
  planetId: string;
  opponent: 'bot' | 'player';
  turn: number;                 // номер хода (с 1)
  phase: 'player_turn' | 'enemy_turn' | 'finished';
  // Поля
  playerField: BattleField;     // 5 строк × 5 столбцов, строка 0 — ближняя к базе игрока
  enemyField: BattleField;      // 5 строк × 5 столбцов, строка 0 — ближняя к базе врага
  playerBase: BaseState;        // hp по столбцам, 10 = макс
  enemyBase: BaseState;
  // Рука игрока (3 карты)
  playerHand: string[];         // cardInstanceId, выбранные из колоды
  // Колода на оставшийся бой (индекс раздачи)
  drawPile: string[];           // оставшиеся cardInstanceId (не из руки и не из поля)
  // Рука врага
  enemyHand: string[];
  // Результат
  winner?: 'player' | 'enemy';
  // Ресурсы, начисленные за бой
  rewards?: {
    credits: number;
    food: number;
    fuel: number;
    stars: number; // сколько звёзд получит каждая уцелевшая карта
  };
};

/** Константы боя */
export const BASE_CELL_HP = 10;
export const FIELD_SIZE = 5;
export const HAND_SIZE = 3;
export const ROW_UNLOCK_THRESHOLD = 2; // сколько занято в строке, чтобы открыть следующую