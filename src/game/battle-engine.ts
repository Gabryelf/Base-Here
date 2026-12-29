// src/game/battle-engine.ts
import { CARD_DEFS } from './starter-data';
import {
  BASE_CELL_HP,
  FIELD_SIZE,
  HAND_SIZE,
  ROW_UNLOCK_THRESHOLD,
  type BattleCell,
  type BattleField,
  type BattleState,
  type BaseState,
  type CardInstance,
} from './types';

/** Пустое поле 5×5 */
export function emptyField(): BattleField {
  return Array.from({ length: FIELD_SIZE }, () =>
    Array.from({ length: FIELD_SIZE }, () => null as unknown as BattleCell),
  );
}

/** Пустая база: 5 столбцов по 10 hp */
export function emptyBase(bonus = 0): BaseState {
  return Array.from({ length: FIELD_SIZE }, () => BASE_CELL_HP + bonus);
}

/** Создаёт ячейку по определению карты */
export function makeCell(defId: string, cardInstanceId: string): BattleCell | null {
  const def = CARD_DEFS[defId];
  if (!def || def.kind !== 'avatar') return null;
  return {
    cardInstanceId,
    defId,
    currentHp: def.health,
    currentAtk: def.attack,
  };
}

/**
 * Какие строки доступны для каста.
 * Возвращает Set<int> индексов доступных строк (0 — ближняя к базе).
 * Логика: строка 0 всегда доступна; строка N доступна, если в строке N-1 занято >= ROW_UNLOCK_THRESHOLD.
 */
export function getAvailableRows(field: BattleField): Set<number> {
  const available = new Set<number>();
  available.add(0);
  for (let row = 1; row < FIELD_SIZE; row++) {
    let occupiedPrev = 0;
    for (let col = 0; col < FIELD_SIZE; col++) {
      if (field[row - 1][col]) occupiedPrev++;
    }
    if (occupiedPrev >= ROW_UNLOCK_THRESHOLD) {
      available.add(row);
    } else {
      break; // дальше блокируется
    }
  }
  return available;
}

/**
 * Можно ли поставить карту в ячейку (row, col).
 * Нельзя: если ячейка занята; если строка недоступна; если hp базы в этом столбце <= 0.
 */
export function canPlaceAt(
  field: BattleField,
  base: BaseState,
  row: number,
  col: number,
): { ok: boolean; reason?: string } {
  if (row < 0 || row >= FIELD_SIZE || col < 0 || col >= FIELD_SIZE) {
    return { ok: false, reason: 'Вне поля' };
  }
  if (base[col] <= 0) {
    return { ok: false, reason: 'Столбец разрушен — ставить нельзя' };
  }
  if (field[row][col]) {
    return { ok: false, reason: 'Ячейка занята' };
  }
  const rows = getAvailableRows(field);
  if (!rows.has(row)) {
    return { ok: false, reason: 'Строка ещё не открыта' };
  }
  return { ok: true };
}

/**
 * Атака: все аватары на поле бьют по базе врага в свой столбец.
 * Возвращает новое состояние базы врага (или игрока — зависит от того, чьё поле).
 * Аватары из `attackerField` бьют по `targetBase`.
 */
export function resolveAttacks(
  attackerField: BattleField,
  targetBase: BaseState,
): { newBase: BaseState; totalDamage: number } {
  const newBase = [...targetBase];
  let totalDamage = 0;
  for (let row = 0; row < FIELD_SIZE; row++) {
    for (let col = 0; col < FIELD_SIZE; col++) {
      const cell = attackerField[row][col];
      if (!cell) continue;
      // Бьёт по базе в свой столбец. Если столбец уже 0 — урон уходит в "молоко",
      // но можно сделать перенос на соседний — пока просто игнорируем.
      const dmg = cell.currentAtk;
      newBase[col] = Math.max(0, newBase[col] - dmg);
      totalDamage += dmg;
    }
  }
  return { newBase, totalDamage };
}

/**
 * Проверка победы/поражения.
 * Возвращает 'player' если вражеская база вся = 0, 'enemy' если база игрока = 0, иначе undefined.
 */
export function checkWinner(
  playerBase: BaseState,
  enemyBase: BaseState,
): 'player' | 'enemy' | undefined {
  if (enemyBase.every((hp) => hp <= 0)) return 'player';
  if (playerBase.every((hp) => hp <= 0)) return 'enemy';
  return undefined;
}

/**
 * Раздача руки из колоды.
 * Берём до HAND_SIZE карт из drawPile. Возвращает { hand, rest }.
 */
export function drawHand(drawPile: string[]): { hand: string[]; rest: string[] } {
  const hand: string[] = [];
  const rest = [...drawPile];
  while (hand.length < HAND_SIZE && rest.length > 0) {
    // перемешиваем на ходу: берём случайную
    const idx = Math.floor(Math.random() * rest.length);
    hand.push(rest.splice(idx, 1)[0]);
  }
  return { hand, rest };
}

/**
 * Простой бот: выбирает 1 карту из руки и ставит в доступную ячейку.
 * Приоритет: самая сильная карта (по атаке), самая ближняя доступная строка, случайный столбец.
 * Возвращает { row, col, cardInstanceId } или null, если ходить некуда.
 */
export function botChooseAction(
  enemyHand: string[],
  enemyField: BattleField,
  enemyBase: BaseState,
  collection: CardInstance[],
): { row: number; col: number; cardInstanceId: string } | null {
  if (enemyHand.length === 0) return null;
  const rows = getAvailableRows(enemyField);
  const availableRows = Array.from(rows).sort((a, b) => a - b); // ближняя сначала

  // Сортируем карты по атаке (сильнейшие первыми), события пока не используем ботом
  const cardsWithDef = enemyHand
    .map((id) => {
      const inst = collection.find((c) => c.instanceId === id);
      const def = inst ? CARD_DEFS[inst.defId] : undefined;
      return { id, def, atk: def?.attack ?? 0 };
    })
    .filter((x) => x.def && x.def.kind === 'avatar')
    .sort((a, b) => b.atk - a.atk);

  if (cardsWithDef.length === 0) return null;

  for (const card of cardsWithDef) {
    // Пробуем все доступные строки и все столбцы
    for (const row of availableRows) {
      for (let col = 0; col < FIELD_SIZE; col++) {
        const check = canPlaceAt(enemyField, enemyBase, row, col);
        if (check.ok) {
          return { row, col, cardInstanceId: card.id };
        }
      }
    }
  }
  return null;
}

/**
 * Создание нового боя.
 * playerDeck — массив cardInstanceId из активной колоды игрока.
 * collection — коллекция игрока (для резолва defId).
 * opponentDeck — для бота берём его же колоду (тот же состав, что у игрока — для простоты).
 */
export function initBattle(params: {
  planetId: string;
  opponent: 'bot' | 'player';
  playerDeck: string[];
  enemyDeck: string[];
  playerBaseBonus?: number;
  enemyBaseBonus?: number;
}): BattleState {
  const {
    planetId,
    opponent,
    playerDeck,
    enemyDeck,
    playerBaseBonus = 0,
    enemyBaseBonus = 0,
  } = params;

  // Игрок тянет 3, у него остаётся колода для последующих ходов.
  // Простая модель: "колода" — это просто пул из 10 карт, каждый ход тянем 3,
  // использованные уходят в сброс, но в рамках одной партии не возвращаем.
  // (в v0.0.6 можно усложнить — замешивание сброса).
  const playerDraw = drawHand([...playerDeck]);
  const enemyDraw = drawHand([...enemyDeck]);

  return {
    planetId,
    opponent,
    turn: 1,
    phase: 'player_turn',
    playerField: emptyField(),
    enemyField: emptyField(),
    playerBase: emptyBase(playerBaseBonus),
    enemyBase: emptyBase(enemyBaseBonus),
    playerHand: playerDraw.hand,
    drawPile: playerDraw.rest,
    enemyHand: enemyDraw.hand,
  };
}