// src/hooks/use-battle.ts
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { getHeroPassive, useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import {
  appendLog,
  botChooseAction,
  canPlaceAt,
  checkWinner,
  effectiveAttack,
  getAvailableRows,
  initBattle,
  makeCell,
  makeLogEntry,
  pickTarget,
  processSummonTrigger,
  refillHand,
  resolveAttacks,
  shuffle,
} from '@/game/battle-engine';
import {
  FIELD_SIZE,
  HAND_SIZE,
  type BattleCell,
  type BattleLogEntry,
  type BattleState,
  type CardDef,
  type DamagePopup,
} from '@/game/types';

import type { AttackLine } from '@/components/battle/attack-line-overlay';

export function useBattle() {
  const router = useRouter();
  const { planetId, opponent } = useLocalSearchParams<{
    planetId: string;
    opponent?: string;
  }>();

  const profile = useProfileStore((s) => s.profile);
  const addResources = useProfileStore((s) => s.addResources);
  const simulateBotWin = useProfileStore((s) => s.simulateBotWin);
  const addStarsToCards = useProfileStore((s) => s.addStarsToCards);

  const [attackLine, setAttackLine] = useState<AttackLine | null>(null);

  const activeDeck = profile.decks.find((d) => d.id === profile.activeDeckId);
  const activeShip = profile.ships.find((s) => s.id === profile.activeShipId) ?? profile.ships[0];
  const activeHeroId = profile.activeHeroId;
  const heroPassive = getHeroPassive(activeHeroId);

  const [battle, setBattle] = useState<BattleState | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [inspected, setInspected] = useState<{
    defId: string;
    atk: number;
    hp: number;
  } | null>(null);
  const [castFx, setCastFx] = useState<{ defId: string; id: number } | null>(null);
  const [damagePopup, setDamagePopup] = useState<DamagePopup | null>(null);
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.5)).current;

  const [targetCells, setTargetCells] = useState<Array<{ row: number; col: number }>>([]);

  const goLobby = useCallback(() => {
    router.replace('/(tabs)/map');
  }, [router]);

  useEffect(() => {
    if (battle) return;
    if (!activeDeck || activeDeck.cardInstanceIds.length === 0) return;
    setBattle(
      initBattle({
        planetId: planetId ?? 'planet_home',
        opponent: opponent === 'player' ? 'player' : 'bot',
        playerDeck: activeDeck.cardInstanceIds,
        enemyDeck: activeDeck.cardInstanceIds,
        playerBaseBonus: activeShip?.baseBonusHp ?? 0,
        enemyBaseBonus: 0,
        heroPassive,
      }),
    );
  }, [battle, activeDeck, activeShip, planetId, opponent, heroPassive]);

  const availableRows = useMemo(() => {
    if (!battle) return new Set<number>();
    return getAvailableRows(battle.playerField);
  }, [battle]);

  useEffect(() => {
    if (!battle || battle.phase !== 'enemy_turn') return;
    const timer = setTimeout(() => runEnemyTurn(), 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle?.phase, battle?.turn]);

  useEffect(() => {
    if (!damagePopup) return;
    popupOpacity.setValue(0);
    popupScale.setValue(0.5);
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 1, duration: 160, useNativeDriver: false }),
      Animated.spring(popupScale, { toValue: 1, friction: 4, useNativeDriver: false }),
    ]).start();
    const t = setTimeout(() => {
      Animated.timing(popupOpacity, {
        toValue: 0,
        duration: 500,
        delay: 400,
        useNativeDriver: false,
      }).start(() => setDamagePopup(null));
    }, 600);
    return () => clearTimeout(t);
  }, [damagePopup, popupOpacity, popupScale]);

  useEffect(() => {
    if (!attackLine) return;
    const t = setTimeout(() => setAttackLine(null), 1200);
    return () => clearTimeout(t);
  }, [attackLine]);

  function showDamagePopup(
    side: 'player' | 'enemy',
    kind: 'base' | 'avatar',
    col: number,
    amount: number,
    row?: number,
  ) {
    if (amount <= 0) return;
    setDamagePopup({ id: Date.now(), side, kind, row, col, amount });
  }

  function runEnemyTurn() {
    if (!battle) return;

    const logBatch: BattleLogEntry[] = [];
    const currentTurn = battle.turn;

    const action = botChooseAction(
      battle.enemyHand,
      battle.enemyField,
      battle.enemyBase,
      profile.collection,
    );

    let newEnemyField = battle.enemyField.map((row) => [...row]);
    let newEnemyHand = [...battle.enemyHand];
    let newEnemyBase = [...battle.enemyBase];

    if (action) {
      const inst = profile.collection.find((c) => c.instanceId === action.cardInstanceId);
      if (inst) {
        const cell = makeCell(inst.defId, inst.instanceId, 0);
        if (cell) {
          const def = CARD_DEFS[inst.defId];
          newEnemyField[action.row][action.col] = cell;
          newEnemyHand = newEnemyHand.filter((id) => id !== action.cardInstanceId);

          logBatch.push(
            makeLogEntry({
              turn: currentTurn,
              type: 'cast',
              side: 'enemy',
              text: `Бот ставит ${def?.name ?? '?'} в (${action.row + 1}, ${action.col + 1})`,
            }),
          );

          if (def) {
            const summon = processSummonTrigger(
              def,
              action.row,
              action.col,
              newEnemyField,
              newEnemyBase,
              newEnemyHand,
              battle.enemyDrawPile,
              profile.collection,
            );
            newEnemyField = summon.newField;
            newEnemyBase = summon.newBase;
            newEnemyHand = summon.newHand;

            if (def.onSummon !== 'none') {
              logBatch.push(
                makeLogEntry({
                  turn: currentTurn,
                  type: 'trigger',
                  side: 'enemy',
                  text: `${def.name} (при появлении): ${summarizeSummon(def.onSummon)}`,
                }),
              );
            }
          }
        }
      }
    }

    const atkFromPlayer = resolveAttacks({
      attackerField: battle.playerField,
      targetField: newEnemyField,
      targetBase: newEnemyBase,
      targetHand: newEnemyHand,
      targetDrawPile: battle.enemyDrawPile,
      targetDiscard: battle.enemyDiscard,
      targetCollection: profile.collection,
      attackerSide: 'player',
      turn: currentTurn,
    });

    const atkFromEnemy = resolveAttacks({
      attackerField: newEnemyField,
      targetField: battle.playerField,
      targetBase: battle.playerBase,
      targetHand: battle.playerHand,
      targetDrawPile: battle.drawPile,
      targetDiscard: battle.playerDiscard,
      targetCollection: profile.collection,
      attackerSide: 'enemy',
      turn: currentTurn,
    });

    logBatch.push(...atkFromPlayer.newLogEntries);
    logBatch.push(...atkFromEnemy.newLogEntries);

    const winner = checkWinner(atkFromEnemy.newTargetBase, atkFromPlayer.newTargetBase);

    const enemyBaseCol = atkFromPlayer.baseDamageByCol.findIndex((v) => v > 0);
    if (enemyBaseCol >= 0) {
      showDamagePopup('enemy', 'base', enemyBaseCol, atkFromPlayer.baseDamageByCol[enemyBaseCol]);
    } else {
      const playerBaseCol = atkFromEnemy.baseDamageByCol.findIndex((v) => v > 0);
      if (playerBaseCol >= 0) {
        showDamagePopup(
          'player',
          'base',
          playerBaseCol,
          atkFromEnemy.baseDamageByCol[playerBaseCol],
        );
      } else if (atkFromEnemy.deaths.length > 0) {
        const d = atkFromEnemy.deaths[0];
        showDamagePopup('player', 'avatar', d.col, d.cell.currentHp, d.row);
      } else if (atkFromPlayer.deaths.length > 0) {
        const d = atkFromPlayer.deaths[0];
        showDamagePopup('enemy', 'avatar', d.col, d.cell.currentHp, d.row);
      }
    }

    let finalPlayerHand = battle.playerHand;
    let finalPlayerDrawPile = battle.drawPile;
    let finalPlayerDiscard = battle.playerDiscard;
    if (!winner) {
      const handToDiscard = [...battle.playerHand];
      const discardAfter = [...battle.playerDiscard, ...handToDiscard];
      const refill = refillHand([], battle.drawPile, discardAfter, HAND_SIZE);
      finalPlayerHand = refill.hand;
      finalPlayerDrawPile = refill.drawPile;
      finalPlayerDiscard = refill.discard;
    }

    let finalEnemyHand = newEnemyHand;
    let finalEnemyDrawPile = battle.enemyDrawPile;
    let finalEnemyDiscard = battle.enemyDiscard;
    if (!winner) {
      const handToDiscard = [...newEnemyHand];
      const discardAfter = [...battle.enemyDiscard, ...handToDiscard];
      const refill = refillHand([], battle.enemyDrawPile, discardAfter, HAND_SIZE);
      finalEnemyHand = refill.hand;
      finalEnemyDrawPile = refill.drawPile;
      finalEnemyDiscard = refill.discard;
    }

    const nextTurn = winner ? battle.turn : battle.turn + 1;
    if (!winner) {
      logBatch.push(
        makeLogEntry({
          turn: nextTurn,
          type: 'turn_start',
          side: 'player',
          text: `Ход ${nextTurn}`,
        }),
      );
    }

    setBattle({
      ...battle,
      enemyField: atkFromPlayer.newAttackerField,
      enemyHand: finalEnemyHand,
      enemyDrawPile: finalEnemyDrawPile,
      enemyBase: atkFromPlayer.newTargetBase,
      enemyDiscard: finalEnemyDiscard,
      playerField: atkFromEnemy.newTargetField,
      playerBase: atkFromEnemy.newTargetBase,
      playerHand: finalPlayerHand,
      drawPile: finalPlayerDrawPile,
      playerDiscard: finalPlayerDiscard,
      turn: nextTurn,
      phase: winner ? 'finished' : 'player_turn',
      winner,
      log: appendLog(battle.log, logBatch),
    });

    if (winner) finalize(winner);
  }

  function handleCardPress(cardInstanceId: string) {
    if (!battle || battle.phase !== 'player_turn') return;
    setSelectedCard(selectedCard === cardInstanceId ? null : cardInstanceId);
    setMessage(null);
    setTargetCells([]);
    setAttackLine(null);
  }

  function handleCellPress(row: number, col: number) {
    if (!battle || battle.phase !== 'player_turn') return;
    if (!selectedCard) {
      setMessage('Сначала выбери карту из руки');
      return;
    }
    const inst = profile.collection.find((c) => c.instanceId === selectedCard);
    if (!inst) return;
    const def = CARD_DEFS[inst.defId];
    if (!def) return;

    const check = canPlaceAt(battle.playerField, battle.playerBase, row, col);
    if (!check.ok) {
      setMessage(check.reason ?? 'Нельзя поставить');
      return;
    }
    const attackBonus = heroPassive.type === 'attack_bonus' ? heroPassive.value : 0;
    const cell = makeCell(def.id, inst.instanceId, attackBonus);
    if (!cell) return;

    const newField = battle.playerField.map((r) => [...r]);
    newField[row][col] = cell;
    const newBase = [...battle.playerBase];

    const unselected = battle.playerHand.filter((id) => id !== selectedCard);
    const newDrawPile = shuffle([...battle.drawPile, ...unselected]);
    const newHand: string[] = [];

    const summon = processSummonTrigger(
      def,
      row,
      col,
      newField,
      newBase,
      newHand,
      newDrawPile,
      profile.collection,
    );

    setCastFx({ defId: def.id, id: Date.now() });

    const logBatch: BattleLogEntry[] = [
      makeLogEntry({
        turn: battle.turn,
        type: 'cast',
        side: 'player',
        text: `Игрок ставит ${def.name} в (${row + 1}, ${col + 1})`,
      }),
    ];
    if (def.onSummon !== 'none') {
      logBatch.push(
        makeLogEntry({
          turn: battle.turn,
          type: 'trigger',
          side: 'player',
          text: `${def.name} (при появлении): ${summarizeSummon(def.onSummon)}`,
        }),
      );
    }

    setBattle({
      ...battle,
      playerField: summon.newField,
      playerBase: summon.newBase,
      playerHand: summon.newHand,
      drawPile: summon.newDrawPile,
      playerDiscard: [...battle.playerDiscard, selectedCard],
      log: appendLog(battle.log, logBatch),
    });
    setSelectedCard(null);
    setMessage(null);
    setTargetCells([]);
  }

  /**
   * Тап по вражескому аватару.
   * Показывает 3D-превью и список тех, кто по нему бьёт в этом ходу.
   */
  function handleCellInfo(cell: BattleCell, row: number, col: number) {
    setInspected({ defId: cell.defId, atk: cell.currentAtk, hp: cell.currentHp });
    if (battle) {
      const names = whoTargetsEnemyCell(row, col);
      if (names.length > 0) {
        setMessage(`Бьют по (${row + 1},${col + 1}): ${names.join(', ')}`);
      } else {
        setMessage(`По (${row + 1},${col + 1}) никто не бьёт`);
      }
    }
  }

  function handleOwnAvatarPress(row: number, col: number) {
    if (!battle) return;
    const cell = battle.playerField[row][col];
    if (!cell) return;
    const target = pickTarget(
      battle.playerField,
      row,
      col,
      battle.enemyBase,
      battle.enemyField,
    );
    if (!target) {
      setTargetCells([]);
      setMessage('Цели нет');
      setAttackLine(null);
      return;
    }
    if (target.type === 'base') {
      setTargetCells([{ row: 0, col: target.col }]);
      setMessage(`Цель: база врага (столбец ${target.col + 1})`);
      setAttackLine({ from: { row, col }, to: { type: 'base', col: target.col } });
    } else {
      setTargetCells([{ row: target.row, col: target.col }]);
      setMessage(`Цель: аватар (${target.row + 1},${target.col + 1})`);
      setAttackLine({ from: { row, col }, to: { type: 'avatar', row: target.row, col: target.col } });
    }
  }

  /**
   * Кто из моих аватаров бьёт по вражеской ячейке (row, col) в этом ходу.
   */
  function whoTargetsEnemyCell(row: number, col: number): string[] {
    if (!battle) return [];
    const names: string[] = [];
    for (let r = 0; r < FIELD_SIZE; r++) {
      for (let c = 0; c < FIELD_SIZE; c++) {
        const cell = battle.playerField[r][c];
        if (!cell) continue;
        const target = pickTarget(battle.playerField, r, c, battle.enemyBase, battle.enemyField);
        if (!target) continue;
        if (target.type === 'avatar' && target.row === row && target.col === col) {
          const def = CARD_DEFS[cell.defId];
          names.push(`${def?.name ?? '?'} (⚔${effectiveAttack(battle.playerField, r, c)})`);
        }
      }
    }
    return names;
  }

  function endTurn() {
    if (!battle || battle.phase !== 'player_turn') return;
    setBattle({ ...battle, phase: 'enemy_turn' });
    setSelectedCard(null);
    setMessage(null);
    setTargetCells([]);
    setAttackLine(null);
  }

  function finalize(winner: 'player' | 'enemy') {
    if (!battle) return;
    if (winner === 'player') {
      const planet = profile.planets.find((p) => p.id === battle.planetId);
      const mult =
        planet?.botDifficulty === 'hard' ? 2 : planet?.botDifficulty === 'normal' ? 1.5 : 1;
      const rewards = {
        credits: Math.round(30 * mult),
        food: 2,
        fuel: 3,
        stars: 1,
      };
      addResources({ credits: rewards.credits, food: rewards.food, fuel: rewards.fuel });

      const aliveIds: string[] = [];
      for (const row of battle.playerField) {
        for (const cell of row) {
          if (cell) aliveIds.push(cell.cardInstanceId);
        }
      }
      if (aliveIds.length > 0) addStarsToCards(aliveIds, rewards.stars);

      if (battle.opponent === 'bot') simulateBotWin(battle.planetId);
      setBattle({
        ...battle,
        phase: 'finished',
        winner: 'player',
        rewards,
        log: appendLog(battle.log, [
          makeLogEntry({
            turn: battle.turn,
            type: 'winner',
            side: 'player',
            text: 'Победа!',
          }),
        ]),
      });
    } else {
      setBattle({
        ...battle,
        phase: 'finished',
        winner: 'enemy',
        log: appendLog(battle.log, [
          makeLogEntry({
            turn: battle.turn,
            type: 'winner',
            side: 'enemy',
            text: 'Поражение',
          }),
        ]),
      });
    }
    setShowResult(true);
  }

  const playerHp = battle ? battle.playerBase.reduce((s, v) => s + v, 0) : 0;
  const enemyHp = battle ? battle.enemyBase.reduce((s, v) => s + v, 0) : 0;
  const playerMaxHp = battle ? battle.playerBase.length * 10 : 0;
  const enemyMaxHp = battle ? battle.enemyBase.length * 10 : 0;

  const isPlayerCellTappable = useCallback(
    (row: number, col: number) => {
      if (!battle || battle.phase !== 'player_turn') return false;
      if (!selectedCard) return false;
      return canPlaceAt(battle.playerField, battle.playerBase, row, col).ok;
    },
    [battle, selectedCard],
  );

  const isPlayerCellHighlighted = useCallback(
    (row: number, col: number) => {
      if (!battle || battle.phase !== 'player_turn') return false;
      if (!selectedCard) return false;
      if (battle.playerField[row][col]) return false;
      if (battle.playerBase[col] <= 0) return false;
      return availableRows.has(row);
    },
    [battle, selectedCard, availableRows],
  );

  const selectedDef: CardDef | null = useMemo(() => {
    if (!selectedCard) return null;
    const inst = profile.collection.find((c) => c.instanceId === selectedCard);
    return inst ? CARD_DEFS[inst.defId] ?? null : null;
  }, [selectedCard, profile.collection]);

  return {
    battle,
    attackLine,
    selectedCard,
    selectedDef,
    message,
    showResult,
    showLog,
    inspected,
    castFx,
    damagePopup,
    popupOpacity,
    popupScale,
    targetCells,
    playerHp,
    enemyHp,
    playerMaxHp,
    enemyMaxHp,
    availableRows,
    isPlayerCellTappable,
    isPlayerCellHighlighted,
    activeDeck,
    collection: profile.collection,
    selectCard: handleCardPress,
    castCell: handleCellPress,
    inspectCell: handleCellInfo,
    inspectOwnAvatar: handleOwnAvatarPress,
    whoTargetsEnemyCell,
    endTurn,
    closeResult: () => setShowResult(false),
    closeLog: () => setShowLog(false),
    openLog: () => setShowLog(true),
    closeInspect: () => setInspected(null),
    clearTargets: () => setTargetCells([]),
    goLobby,
    closeCastFx: () => setCastFx(null),
    closeDamagePopup: () => setDamagePopup(null),
  };
}

function summarizeSummon(value: string): string {
  switch (value) {
    case 'repair_base':
      return '+3 hp слабейшей ячейке базы';
    case 'summon_drone_if_alone':
      return 'если рядом пусто — призвать дрона';
    case 'shield_self':
      return '+1 щит себе';
    case 'shield_aura':
      return '+1 щит соседям по строке';
    default:
      return value;
  }
}