// src/game/battle-engine.ts
import { CARD_DEFS } from './starter-data';
import {
  HeroPassive,
  BASE_CELL_HP,
  FIELD_SIZE,
  HAND_SIZE,
  ROW_UNLOCK_THRESHOLD,
  type BattleCell,
  type BattleField,
  type BattleLogEntry,
  type BattleState,
  type BaseState,
  type CardDef,
  type CardInstance,
} from './types';

let logCounter = 0;
function nextLogId(): string {
  logCounter += 1;
  return `log_${Date.now().toString(36)}_${logCounter}`;
}

/** Создать запись в логе */
export function makeLogEntry(params: {
  turn: number;
  type: BattleLogEntry['type'];
  side: 'player' | 'enemy';
  text: string;
}): BattleLogEntry {
  return {
    id: nextLogId(),
    turn: params.turn,
    type: params.type,
    side: params.side,
    text: params.text,
  };
}


/** Добавить записи в лог, обрезая до 500 */
export function appendLog(
  current: BattleLogEntry[],
  entries: BattleLogEntry[],
): BattleLogEntry[] {
  const merged = [...current, ...entries];
  if (merged.length > 500) return merged.slice(merged.length - 500);
  return merged;
}

export function emptyField(): BattleField {
  return Array.from({ length: FIELD_SIZE }, () =>
    Array.from({ length: FIELD_SIZE }, () => null as unknown as BattleCell),
  );
}

export function emptyBase(bonus = 0): BaseState {
  return Array.from({ length: FIELD_SIZE }, () => BASE_CELL_HP + bonus);
}

export function makeCell(
  defId: string,
  cardInstanceId: string,
  attackBonus: number = 0,
): BattleCell | null {
  const def = CARD_DEFS[defId];
  if (!def || def.kind !== 'avatar') return null;
  return {
    cardInstanceId,
    defId,
    currentHp: def.health,
    currentAtk: def.attack + attackBonus,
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

export function findStrongest(field: BattleField): { row: number; col: number } | null {
  let best: { row: number; col: number } | null = null;
  let bestAtk = -1;
  for (let r = 0; r < FIELD_SIZE; r++) {
    for (let c = 0; c < FIELD_SIZE; c++) {
      const cell = field[r][c];
      if (!cell) continue;
      const atk = effectiveAttack(field, r, c);
      if (atk > bestAtk) {
        bestAtk = atk;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

export function findWeakest(field: BattleField): { row: number; col: number } | null {
  let best: { row: number; col: number } | null = null;
  let bestHp = Infinity;
  for (let r = 0; r < FIELD_SIZE; r++) {
    for (let c = 0; c < FIELD_SIZE; c++) {
      const cell = field[r][c];
      if (!cell) continue;
      if (cell.currentHp < bestHp) {
        bestHp = cell.currentHp;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

export function findRandom(field: BattleField): { row: number; col: number } | null {
  const all: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < FIELD_SIZE; r++) {
    for (let c = 0; c < FIELD_SIZE; c++) {
      if (field[r][c]) all.push({ row: r, col: c });
    }
  }
  if (all.length === 0) return null;
  return all[Math.floor(Math.random() * all.length)];
}

export function pickTarget(
  attackerField: BattleField,
  attackerRow: number,
  attackerCol: number,
  targetBase: BaseState,
  targetField: BattleField,
): { type: 'base'; col: number } | { type: 'avatar'; row: number; col: number } | null {
  const cell = attackerField[attackerRow][attackerCol];
  if (!cell) return null;
  const def = CARD_DEFS[cell.defId];
  if (!def) return null;

  const baseCol = def.spell === 'snipe_back' ? 2 : attackerCol;

  if (def.priority === 'base' && targetBase[baseCol] > 0) {
    return { type: 'base', col: baseCol };
  }
  if (def.priority === 'strongest_avatar') {
    const t = findStrongest(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }
  if (def.priority === 'weakest_avatar') {
    const t = findWeakest(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }
  if (def.priority === 'random_avatar') {
    const t = findRandom(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }

  if (def.alternative === 'base' && targetBase[baseCol] > 0) {
    return { type: 'base', col: baseCol };
  }
  if (def.alternative === 'strongest_avatar') {
    const t = findStrongest(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }
  if (def.alternative === 'weakest_avatar') {
    const t = findWeakest(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }
  if (def.alternative === 'random_avatar') {
    const t = findRandom(targetField);
    if (t) return { type: 'avatar', row: t.row, col: t.col };
  }

  return null;
}

export function applyDamage(
  cell: BattleCell,
  damage: number,
  flags: { unyieldingUsed?: boolean } = {},
): { died: boolean; newHp: number } {
  const def = CARD_DEFS[cell.defId];
  const shields = cell.shields ?? 0;
  let dmg = damage;
  let newShields = shields;
  if (newShields > 0) {
    const absorbed = Math.min(newShields, dmg);
    newShields -= absorbed;
    dmg -= absorbed;
    cell.shields = newShields;
  }
  let newHp = cell.currentHp - dmg;
  if (newHp <= 0 && def?.skill === 'unyielding' && !flags.unyieldingUsed) {
    newHp = 1;
    flags.unyieldingUsed = true;
  }
  const died = newHp <= 0;
  cell.currentHp = Math.max(0, newHp);
  return { died, newHp: cell.currentHp };
}

export function processDeathTrigger(
  cell: BattleCell,
  ownField: BattleField,
  ownDrawPile: string[],
  ownHand: string[],
  ownDiscard: string[],
  ownBase: BaseState,
): {
  newDrawPile: string[];
  newHand: string[];
  newDiscard: string[];
  healAlly?: { row: number; col: number; amount: number };
} {
  const def = CARD_DEFS[cell.defId];
  const result = {
    newDrawPile: [...ownDrawPile],
    newHand: [...ownHand],
    newDiscard: [...ownDiscard],
  };
  if (!def) return result;

  switch (def.onDeath) {
    case 'return_to_deck': {
      result.newDrawPile = [...result.newDrawPile, cell.cardInstanceId];
      break;
    }
    case 'draw_random': {
      if (result.newDrawPile.length > 0) {
        const idx = Math.floor(Math.random() * result.newDrawPile.length);
        const drawn = result.newDrawPile.splice(idx, 1)[0];
        result.newHand = [...result.newHand, drawn];
      }
      break;
    }
    case 'shuffle_from_discard': {
      if (result.newDiscard.length > 0) {
        const idx = Math.floor(Math.random() * result.newDiscard.length);
        const taken = result.newDiscard.splice(idx, 1)[0];
        result.newDrawPile = [...result.newDrawPile, taken];
      }
      break;
    }
    case 'heal_ally': {
      const allies: Array<{ row: number; col: number }> = [];
      for (let r = 0; r < FIELD_SIZE; r++) {
        for (let c = 0; c < FIELD_SIZE; c++) {
          const other = ownField[r][c];
          if (other && other !== cell) allies.push({ row: r, col: c });
        }
      }
      if (allies.length > 0) {
        const target = allies[Math.floor(Math.random() * allies.length)];
        return { ...result, healAlly: { ...target, amount: 2 } };
      }
      break;
    }
  }
  return result;
}

export function processSummonTrigger(
  def: CardDef,
  row: number,
  col: number,
  field: BattleField,
  base: BaseState,
  hand: string[],
  drawPile: string[],
  _collection: CardInstance[],
): {
  newField: BattleField;
  newBase: BaseState;
  newHand: string[];
  newDrawPile: string[];
} {
  let newField = field.map((r) => r.map((c) => (c ? { ...c } : (null as unknown as BattleCell))));
  const newBase = [...base];
  const newHand = [...hand];
  const newDrawPile = [...drawPile];

  switch (def.onSummon) {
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
    case 'shield_self': {
      const cell = newField[row][col];
      if (cell) cell.shields = (cell.shields ?? 0) + 1;
      break;
    }
    case 'shield_aura': {
      for (let c = 0; c < FIELD_SIZE; c++) {
        const other = newField[row][c];
        if (other) other.shields = (other.shields ?? 0) + 1;
      }
      break;
    }
    case 'summon_drone_if_alone': {
      let hasNeighbor = false;
      for (let c = 0; c < FIELD_SIZE; c++) {
        if (c === col) continue;
        if (newField[row][c]) {
          hasNeighbor = true;
          break;
        }
      }
      if (!hasNeighbor) {
        outer: for (let r = 0; r < FIELD_SIZE; r++) {
          for (let c = 0; c < FIELD_SIZE; c++) {
            if (!newField[r][c] && newBase[c] > 0) {
              const cell = makeCell(
                'scout_drone',
                `summoned_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              );
              if (cell) {
                newField[r][c] = cell;
                break outer;
              }
            }
          }
        }
      }
      break;
    }
  }

  return { newField, newBase, newHand, newDrawPile };
}

export function refillHand(
  currentHand: string[],
  drawPile: string[],
  discard: string[],
  handSize: number = HAND_SIZE,
): { hand: string[]; drawPile: string[]; discard: string[] } {
  let pile = [...drawPile];
  let disc = [...discard];
  const hand = [...currentHand];

  while (hand.length < handSize) {
    if (pile.length === 0) {
      if (disc.length === 0) break;
      pile = shuffle([...disc]);
      disc = [];
    }
    const idx = Math.floor(Math.random() * pile.length);
    hand.push(pile.splice(idx, 1)[0]);
  }

  return { hand, drawPile: pile, discard: disc };
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Атака: все аватары на поле бьют.
 * Возвращает также newLogEntries — записи о каждой атаке.
 * Логика: для каждой карты определяется цель, наносится урон,
 * если цель — аватар и он погиб, пишется запись 'death'.
 */
export function resolveAttacks(params: {
  attackerField: BattleField;
  targetField: BattleField;
  targetBase: BaseState;
  targetHand: string[];
  targetDrawPile: string[];
  targetDiscard: string[];
  targetCollection: CardInstance[];
  attackerSide: 'player' | 'enemy';
  turn: number;
}): {
  newAttackerField: BattleField;
  newTargetField: BattleField;
  newTargetBase: BaseState;
  newTargetHand: string[];
  newTargetDrawPile: string[];
  newTargetDiscard: string[];
  totalDamage: number;
  baseDamageByCol: number[];
  deaths: Array<{ row: number; col: number; cell: BattleCell }>;
  newLogEntries: BattleLogEntry[];
} {
  const newAttackerField = params.attackerField.map((r) =>
    r.map((c) => (c ? { ...c } : (null as unknown as BattleCell))),
  );
  const newTargetField = params.targetField.map((r) =>
    r.map((c) => (c ? { ...c } : (null as unknown as BattleCell))),
  );
  const newTargetBase = [...params.targetBase];
  let newTargetHand = [...params.targetHand];
  let newTargetDrawPile = [...params.targetDrawPile];
  let newTargetDiscard = [...params.targetDiscard];
  let totalDamage = 0;
  const baseDamageByCol = [0, 0, 0, 0, 0];
  const deaths: Array<{ row: number; col: number; cell: BattleCell }> = [];
  const newLogEntries: BattleLogEntry[] = [];

  for (let row = 0; row < FIELD_SIZE; row++) {
    for (let col = 0; col < FIELD_SIZE; col++) {
      const cell = newAttackerField[row][col];
      if (!cell) continue;
      const def = CARD_DEFS[cell.defId];
      if (!def) continue;

      let dmg = effectiveAttack(newAttackerField, row, col);

      if (def.spell === 'double_strike') {
        cell.attackCount = (cell.attackCount ?? 0) + 1;
        if (cell.attackCount % 2 === 0) dmg *= 2;
      }

      const target = pickTarget(newAttackerField, row, col, newTargetBase, newTargetField);
      if (!target) continue;

      if (target.type === 'base') {
        const before = newTargetBase[target.col];
        newTargetBase[target.col] = Math.max(0, newTargetBase[target.col] - dmg);
        const dealt = before - newTargetBase[target.col];
        baseDamageByCol[target.col] += dealt;
        totalDamage += dealt;

        newLogEntries.push(
          makeLogEntry({
            turn: params.turn,
            type: 'attack_base',
            side: params.attackerSide,
            text: `${def.name} бьёт базу (столбец ${target.col + 1}) на ${dealt}`,
          }),
        );

        if (def.spell === 'aoe_side') {
          for (const dc of [-1, 1]) {
            const c2 = target.col + dc;
            if (c2 >= 0 && c2 < FIELD_SIZE) {
              const b2 = newTargetBase[c2];
              newTargetBase[c2] = Math.max(0, newTargetBase[c2] - 1);
              const d2 = b2 - newTargetBase[c2];
              baseDamageByCol[c2] += d2;
              totalDamage += d2;
              if (d2 > 0) {
                newLogEntries.push(
                  makeLogEntry({
                    turn: params.turn,
                    type: 'attack_base',
                    side: params.attackerSide,
                    text: `${def.name} (AoE) задевает базу (столбец ${c2 + 1}) на ${d2}`,
                  }),
                );
              }
            }
          }
        }
      } else {
        const victim = newTargetField[target.row][target.col];
        if (victim) {
          const victimDef = CARD_DEFS[victim.defId];
          const { died } = applyDamage(victim, dmg);
          totalDamage += dmg;
          newLogEntries.push(
            makeLogEntry({
              turn: params.turn,
              type: 'attack_avatar',
              side: params.attackerSide,
              text: `${def.name} → ${victimDef?.name ?? '?'} на ${dmg} (осталось ${victim.currentHp} hp)`,
            }),
          );
          if (died) {
            deaths.push({ row: target.row, col: target.col, cell: victim });
            newTargetField[target.row][target.col] = null as unknown as BattleCell;
            newLogEntries.push(
              makeLogEntry({
                turn: params.turn,
                type: 'death',
                side: params.attackerSide === 'player' ? 'enemy' : 'player',
                text: `${victimDef?.name ?? '?'} погибает`,
              }),
            );
          }
        }
      }

      if (def.spell === 'heal_self') {
        cell.currentHp = Math.min(def.health, cell.currentHp + 1);
      }
    }
  }

  for (const d of deaths) {
    const def = CARD_DEFS[d.cell.defId];
    const trig = processDeathTrigger(
      d.cell,
      newTargetField,
      newTargetDrawPile,
      newTargetHand,
      newTargetDiscard,
      newTargetBase,
    );
    newTargetDrawPile = trig.newDrawPile;
    newTargetHand = trig.newHand;
    newTargetDiscard = trig.newDiscard;

    if (def && def.onDeath !== 'none') {
      const triggerText = describeDeathTriggerForLog(def.onDeath);
      newLogEntries.push(
        makeLogEntry({
          turn: params.turn,
          type: 'trigger',
          side: params.attackerSide === 'player' ? 'enemy' : 'player',
          text: `${def.name} (при гибели): ${triggerText}`,
        }),
      );
    }

    if (trig.healAlly) {
      const ally = newTargetField[trig.healAlly.row][trig.healAlly.col];
      if (ally) {
        const allyDef = CARD_DEFS[ally.defId];
        ally.currentHp = Math.min(allyDef?.health ?? 99, ally.currentHp + trig.healAlly.amount);
        newLogEntries.push(
          makeLogEntry({
            turn: params.turn,
            type: 'trigger',
            side: params.attackerSide === 'player' ? 'enemy' : 'player',
            text: `${allyDef?.name ?? '?'} вылечен на ${trig.healAlly.amount} hp`,
          }),
        );
      }
    }
  }

  for (const d of deaths) {
    newTargetDiscard = [...newTargetDiscard, d.cell.cardInstanceId];
  }

  return {
    newAttackerField,
    newTargetField,
    newTargetBase,
    newTargetHand,
    newTargetDrawPile,
    newTargetDiscard,
    totalDamage,
    baseDamageByCol,
    deaths,
    newLogEntries,
  };
}

/** Человекочитаемое описание onDeath для лога */
function describeDeathTriggerForLog(value: string): string {
  switch (value) {
    case 'return_to_deck':
      return 'возвращается в колоду';
    case 'draw_random':
      return 'тянет случайную карту';
    case 'shuffle_from_discard':
      return 'возвращает карту из сброса в колоду';
    case 'heal_ally':
      return 'лечит союзника на 2';
    default:
      return value;
  }
}

export function checkWinner(
  playerBase: BaseState,
  enemyBase: BaseState,
): 'player' | 'enemy' | undefined {
  if (enemyBase.every((hp) => hp <= 0)) return 'player';
  if (playerBase.every((hp) => hp <= 0)) return 'enemy';
  return undefined;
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

export function initBattle(params: {
  planetId: string;
  opponent: 'bot' | 'player';
  playerDeck: string[];
  enemyDeck: string[];
  playerBaseBonus?: number;
  enemyBaseBonus?: number;
  /** Пассивка активного героя игрока */
  heroPassive?: HeroPassive;
}): BattleState {
  const {
    planetId,
    opponent,
    playerDeck,
    enemyDeck,
    playerBaseBonus = 0,
    enemyBaseBonus = 0,
    heroPassive = { type: 'none' },
  } = params;

  const hpBonus =
    heroPassive.type === 'base_hp_bonus' ? heroPassive.value : 0;


  const playerPile = shuffle([...playerDeck]);
  const enemyPile = shuffle([...enemyDeck]);
  const playerStart = refillHand([], playerPile, [], HAND_SIZE);
  const enemyStart = refillHand([], enemyPile, [], HAND_SIZE);

  const startLog: BattleLogEntry[] = [
    makeLogEntry({
      turn: 1,
      type: 'turn_start',
      side: 'player',
      text: `Бой начался. Противник: ${opponent === 'bot' ? 'бот' : 'игрок'}`,
    }),
  ];

  return {
    planetId,
    opponent,
    turn: 1,
    phase: 'player_turn',
    playerField: emptyField(),
    enemyField: emptyField(),
    playerBase: emptyBase(playerBaseBonus),
    enemyBase: emptyBase(enemyBaseBonus),
    playerHand: playerStart.hand,
    drawPile: playerStart.drawPile,
    playerDiscard: playerStart.discard,
    enemyHand: enemyStart.hand,
    enemyDrawPile: enemyStart.drawPile,
    enemyDiscard: enemyStart.discard,
    log: startLog,
  };
}