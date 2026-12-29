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
  type CardDef,
  type CardInstance,
} from './types';

export function emptyField(): BattleField {
  return Array.from({ length: FIELD_SIZE }, () =>
    Array.from({ length: FIELD_SIZE }, () => null as unknown as BattleCell),
  );
}

export function emptyBase(bonus = 0): BaseState {
  return Array.from({ length: FIELD_SIZE }, () => BASE_CELL_HP + bonus);
}

export function makeCell(defId: string, cardInstanceId: string): BattleCell | null {
  const def = CARD_DEFS[defId];
  if (!def || def.kind !== 'avatar') return null;
  return {
    cardInstanceId,
    defId,
    currentHp: def.health,
    currentAtk: def.attack,
    shields: 0,
    attackCount: 0,
  };
}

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
      break;
    }
  }
  return available;
}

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

export function effectiveAttack(
  field: BattleField,
  row: number,
  col: number,
): number {
  const cell = field[row][col];
  if (!cell) return 0;
  let atk = cell.currentAtk;
  for (let c = 0; c < FIELD_SIZE; c++) {
    if (c === col) continue;
    const other = field[row][c];
    if (!other) continue;
    const def = CARD_DEFS[other.defId];
    if (def?.skill === 'damage_aura') atk += 1;
  }
  return atk;
}

export function resolveAttacks(
  attackerField: BattleField,
  targetBase: BaseState,
): { newBase: BaseState; totalDamage: number; newField: BattleField } {
  const newBase = [...targetBase];
  const newField = attackerField.map((r) =>
    r.map((c) => (c ? { ...c } : (null as unknown as BattleCell))),
  );
  let totalDamage = 0;

  for (let row = 0; row < FIELD_SIZE; row++) {
    for (let col = 0; col < FIELD_SIZE; col++) {
      const cell = newField[row][col];
      if (!cell) continue;
      const def = CARD_DEFS[cell.defId];
      if (!def) continue;

      let dmg = effectiveAttack(newField, row, col);

      if (def.spell === 'double_strike') {
        cell.attackCount = (cell.attackCount ?? 0) + 1;
        if (cell.attackCount % 2 === 0) dmg *= 2;
      }

      const targetCol = def.spell === 'snipe_back' ? 2 : col;
      newBase[targetCol] = Math.max(0, newBase[targetCol] - dmg);
      totalDamage += dmg;

      if (def.spell === 'aoe_side') {
        for (const dc of [-1, 1]) {
          const c2 = col + dc;
          if (c2 >= 0 && c2 < FIELD_SIZE) {
            newBase[c2] = Math.max(0, newBase[c2] - 1);
            totalDamage += 1;
          }
        }
      }

      if (def.spell === 'heal_self') {
        cell.currentHp = Math.min(def.health, cell.currentHp + 1);
      }
    }
  }

  return { newBase, totalDamage, newField };
}

export function applyCastPassives(field: BattleField, row: number, col: number): BattleField {
  const newField = field.map((r) =>
    r.map((c) => (c ? { ...c } : (null as unknown as BattleCell))),
  );
  const cell = newField[row][col];
  if (!cell) return newField;
  const def = CARD_DEFS[cell.defId];
  if (!def) return newField;

  if (def.spell === 'shield_self') {
    cell.shields = (cell.shields ?? 0) + 1;
  }

  if (def.skill === 'shield_aura') {
    for (let c = 0; c < FIELD_SIZE; c++) {
      if (c === col) continue;
      const other = newField[row][c];
      if (other) other.shields = (other.shields ?? 0) + 1;
    }
  }

  return newField;
}

export function checkWinner(
  playerBase: BaseState,
  enemyBase: BaseState,
): 'player' | 'enemy' | undefined {
  if (enemyBase.every((hp) => hp <= 0)) return 'player';
  if (playerBase.every((hp) => hp <= 0)) return 'enemy';
  return undefined;
}

export function drawHand(drawPile: string[]): { hand: string[]; rest: string[] } {
  const hand: string[] = [];
  const rest = [...drawPile];
  while (hand.length < HAND_SIZE && rest.length > 0) {
    const idx = Math.floor(Math.random() * rest.length);
    hand.push(rest.splice(idx, 1)[0]);
  }
  return { hand, rest };
}

export function botChooseAction(
  enemyHand: string[],
  enemyField: BattleField,
  enemyBase: BaseState,
  collection: CardInstance[],
): { row: number; col: number; cardInstanceId: string } | null {
  if (enemyHand.length === 0) return null;
  const rows = getAvailableRows(enemyField);
  const availableRows = Array.from(rows).sort((a, b) => a - b);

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

export function applyEvent(
  def: CardDef,
  base: BaseState,
  hand: string[],
  drawPile: string[],
): {
  newBase: BaseState;
  newHand: string[];
  newDrawPile: string[];
  auraAttack?: number;
  auraShield?: number;
} {
  const newBase = [...base];
  let newHand = [...hand];
  let newDrawPile = [...drawPile];

  switch (def.eventEffect) {
    case 'repair_base': {
      let minIdx = -1;
      let minHp = Infinity;
      for (let i = 0; i < newBase.length; i++) {
        if (newBase[i] > 0 && newBase[i] < minHp) {
          minHp = newBase[i];
          minIdx = i;
        }
      }
      if (minIdx >= 0) newBase[minIdx] = Math.min(BASE_CELL_HP, newBase[minIdx] + 3);
      break;
    }
    case 'draw_extra': {
      if (newDrawPile.length > 0) {
        const idx = Math.floor(Math.random() * newDrawPile.length);
        const drawn = newDrawPile.splice(idx, 1)[0];
        newHand = [...newHand, drawn];
      }
      break;
    }
    case 'base_aura_attack':
      return { newBase, newHand, newDrawPile, auraAttack: 1 };
    case 'base_aura_shield':
      return { newBase, newHand, newDrawPile, auraShield: 1 };
  }
  return { newBase, newHand, newDrawPile };
}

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