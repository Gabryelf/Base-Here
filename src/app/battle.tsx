// src/app/battle.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { BattleCanvas } from '@/components/battle-canvas';
import { BattleLogSheet } from '@/components/battle-log-sheet';
import { AvatarDetailSheet } from '@/components/avatar-detail-sheet';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import {
  appendLog,
  botChooseAction,
  canPlaceAt,
  checkWinner,
  getAvailableRows,
  initBattle,
  makeCell,
  makeLogEntry,
  pickTarget,
  processSummonTrigger,
  refillHand,
  resolveAttacks,
} from '@/game/battle-engine';
import {
  HAND_SIZE,
  type BattleCell,
  type BattleLogEntry,
  type BattleState,
  type BaseState,
  type CardDef,
} from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function BattleScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { planetId, opponent } = useLocalSearchParams<{
    planetId: string;
    opponent?: string;
  }>();

  const profile = useProfileStore((s) => s.profile);
  const addResources = useProfileStore((s) => s.addResources);
  const simulateBotWin = useProfileStore((s) => s.simulateBotWin);
  const addStarsToCards = useProfileStore((s) => s.addStarsToCards);

  const activeDeck = profile.decks.find((d) => d.id === profile.activeDeckId);
  const activeShip = profile.ships.find((s) => s.id === profile.activeShipId) ?? profile.ships[0];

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
  const [damagePopup, setDamagePopup] = useState<{
    side: 'player' | 'enemy';
    col: number;
    amount: number;
    id: number;
  } | null>(null);
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.5)).current;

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
      }),
    );
  }, [battle, activeDeck, activeShip, planetId, opponent]);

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
      Animated.timing(popupOpacity, {
        toValue: 1,
        duration: 160,
        useNativeDriver: false,
      }),
      Animated.spring(popupScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: false,
      }),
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
    if (!castFx) return;
    const t = setTimeout(() => setCastFx(null), 260);
    return () => clearTimeout(t);
  }, [castFx]);

  function showDamagePopup(side: 'player' | 'enemy', col: number, amount: number) {
    if (amount <= 0) return;
    setDamagePopup({ side, col, amount, id: Date.now() });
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
        const cell = makeCell(inst.defId, inst.instanceId);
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
                  text: `${def.name} (при появлении): ${describeSummon(def.onSummon)}`,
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

    const enemyCol = atkFromPlayer.baseDamageByCol.findIndex((v) => v > 0);
    if (enemyCol >= 0) showDamagePopup('enemy', enemyCol, atkFromPlayer.baseDamageByCol[enemyCol]);
    else {
      const playerCol = atkFromEnemy.baseDamageByCol.findIndex((v) => v > 0);
      if (playerCol >= 0) {
        showDamagePopup('player', playerCol, atkFromEnemy.baseDamageByCol[playerCol]);
      }
    }

    let finalPlayerHand = battle.playerHand;
    let finalPlayerDrawPile = battle.drawPile;
    let finalPlayerDiscard = battle.playerDiscard;
    if (!winner) {
      const refill = refillHand(
        battle.playerHand,
        battle.drawPile,
        battle.playerDiscard,
        HAND_SIZE,
      );
      finalPlayerHand = refill.hand;
      finalPlayerDrawPile = refill.drawPile;
      finalPlayerDiscard = refill.discard;
    }

    let finalEnemyHand = newEnemyHand;
    let finalEnemyDrawPile = battle.enemyDrawPile;
    let finalEnemyDiscard = battle.enemyDiscard;
    if (!winner) {
      const refill = refillHand(
        newEnemyHand,
        battle.enemyDrawPile,
        battle.enemyDiscard,
        HAND_SIZE,
      );
      finalEnemyHand = refill.hand;
      finalEnemyDrawPile = refill.drawPile;
      finalEnemyDiscard = refill.discard;
    }

    // Если бой продолжается — добавляем запись о начале нового хода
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
    const cell = makeCell(def.id, inst.instanceId);
    if (!cell) return;

    const newField = battle.playerField.map((r) => [...r]);
    newField[row][col] = cell;
    const newBase = [...battle.playerBase];
    const newHand = battle.playerHand.filter((id) => id !== selectedCard);
    const newDrawPile = [...battle.drawPile];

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
          text: `${def.name} (при появлении): ${describeSummon(def.onSummon)}`,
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
  }

  function handleCellInfo(cell: BattleCell) {
    setInspected({ defId: cell.defId, atk: cell.currentAtk, hp: cell.currentHp });
  }

  function endTurn() {
    if (!battle || battle.phase !== 'player_turn') return;
    setBattle({ ...battle, phase: 'enemy_turn' });
    setSelectedCard(null);
    setMessage(null);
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

  if (!activeDeck || activeDeck.cardInstanceIds.length === 0) {
    return (
      <View
        style={[
          styles.root,
          {
            backgroundColor: theme.background,
            paddingTop: insets.top + Spacing.four,
            padding: Spacing.four,
          },
        ]}
      >
        <Panel>
          <ThemedText key="no-deck-title" type="subtitle">
            Нет активной колоды
          </ThemedText>
          <ThemedText key="no-deck-desc" type="small" themeColor="textSecondary">
            Собери колоду из 10–30 карт в разделе «Колоды» и сделай её активной.
          </ThemedText>
        </Panel>
        <View style={{ height: Spacing.four }} />
        <Button label="Назад" onPress={goLobby} />
      </View>
    );
  }

  if (!battle) {
    return (
      <View
        style={[
          styles.root,
          {
            backgroundColor: theme.background,
            paddingTop: insets.top + Spacing.four,
            padding: Spacing.four,
          },
        ]}
      >
        <ThemedText key="loading" type="subtitle">
          Загрузка боя…
        </ThemedText>
      </View>
    );
  }

  const playerHp = battle.playerBase.reduce((s, v) => s + v, 0);
  const enemyHp = battle.enemyBase.reduce((s, v) => s + v, 0);
  const playerMaxHp = battle.playerBase.length * 10;
  const enemyMaxHp = battle.enemyBase.length * 10;

  const isPlayerCellTappable = (row: number, col: number) => {
    if (battle.phase !== 'player_turn') return false;
    if (!selectedCard) return false;
    return canPlaceAt(battle.playerField, battle.playerBase, row, col).ok;
  };
  const isPlayerCellHighlighted = (row: number, col: number) => {
    if (battle.phase !== 'player_turn') return false;
    if (!selectedCard) return false;
    if (battle.playerField[row][col]) return false;
    if (battle.playerBase[col] <= 0) return false;
    return availableRows.has(row);
  };

  const castDef = castFx ? CARD_DEFS[castFx.defId] : null;
  const selectedDef: CardDef | null = selectedCard
    ? CARD_DEFS[profile.collection.find((c) => c.instanceId === selectedCard)?.defId ?? ''] ?? null
    : null;

  const triggerHints: string[] = [];
  if (selectedDef) {
    if (selectedDef.onSummon !== 'none') {
      triggerHints.push(`При появлении: ${describeSummon(selectedDef.onSummon)}`);
    }
    if (selectedDef.onDeath !== 'none') {
      triggerHints.push(`При гибели: ${describeDeath(selectedDef.onDeath)}`);
    }
    if (selectedDef.spell !== 'none') {
      triggerHints.push(`Спел: ${describeSpell(selectedDef.spell)}`);
    }
    if (selectedDef.skill !== 'none') {
      triggerHints.push(`Навык: ${describeSkill(selectedDef.skill)}`);
    }
    triggerHints.push(`Цель атаки: ${describePriority(selectedDef.priority)}`);
    if (selectedDef.alternative !== selectedDef.priority) {
      triggerHints.push(`Иначе: ${describePriority(selectedDef.alternative)}`);
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      {/* ХЕДЕР */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.two,
            backgroundColor: theme.backgroundElement,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <ThemedText key="enemy-label" type="caption" themeColor="textSecondary">
              Противник {battle.opponent === 'bot' ? '(бот)' : '(игрок)'}
            </ThemedText>
            <ThemedText key={`enemy-hp-${enemyHp}`} type="subtitle">
              База: {enemyHp}/{enemyMaxHp}
            </ThemedText>
          </View>
          <Button
            key="log-btn"
            label="Лог"
            variant="secondary"
            onPress={() => setShowLog(true)}
          />
          <Button label="Сдаться" variant="ghost" onPress={goLobby} />
        </View>
        <BaseBar base={battle.enemyBase} />
        {damagePopup && damagePopup.side === 'enemy' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.damagePopup,
              {
                right: 20 + damagePopup.col * 40,
                opacity: popupOpacity,
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <ThemedText
              key={`popup-text-${damagePopup.id}`}
              type="subtitle"
              style={{ color: theme.danger, fontWeight: '900' }}
            >
              -{damagePopup.amount}
            </ThemedText>
          </Animated.View>
        )}
      </View>

      {/* ОСНОВНОЙ КОНТЕНТ */}
      <View style={styles.mainOuter}>
        <View style={styles.main}>
          <View style={styles.fieldBlock}>
            <ThemedText
              key="enemy-field-label"
              type="caption"
              themeColor="textSecondary"
              style={{ marginBottom: 2 }}
            >
              Поле противника
            </ThemedText>
            <BattleCanvas
              field={battle.enemyField}
              side="enemy"
              onCellInfo={handleCellInfo}
            />
          </View>

          <View style={styles.divider}>
            <ThemedText key={`turn-${battle.turn}`} type="caption" themeColor="textSecondary">
              Ход {battle.turn}
            </ThemedText>
          </View>

          <View style={styles.fieldBlock}>
            <ThemedText
              key={`player-field-label-${selectedCard ? 'sel' : 'idle'}`}
              type="caption"
              themeColor="textSecondary"
              style={{ marginBottom: 2 }}
            >
              {selectedCard ? 'Твоё поле — тапни подсвеченную ячейку' : 'Твоё поле'}
            </ThemedText>
            <BattleCanvas
              field={battle.playerField}
              side="player"
              onCellPress={handleCellPress}
              onCellInfo={handleCellInfo}
              isCellTappable={isPlayerCellTappable}
              isCellHighlighted={isPlayerCellHighlighted}
            />
          </View>
        </View>
      </View>

      {/* ФУТЕР */}
      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.two,
            backgroundColor: theme.backgroundElement,
            borderTopColor: theme.border,
          },
        ]}
      >
        {message ? (
          <ThemedText
            key={`msg-${message}`}
            type="caption"
            style={{ color: theme.warning, textAlign: 'center' }}
          >
            {message}
          </ThemedText>
        ) : null}

        <View style={styles.handRow}>
          {battle.playerHand.map((id, idx) => {
            const inst = profile.collection.find((c) => c.instanceId === id);
            const def = inst ? CARD_DEFS[inst.defId] : undefined;
            if (!def) return null;
            const isSelected = selectedCard === id;
            const canCast = battle.phase === 'player_turn';
            return (
              <Pressable
                key={`${id}-${idx}`}
                onPress={() => handleCardPress(id)}
                disabled={!canCast}
                style={[
                  styles.handCard,
                  {
                    backgroundColor: isSelected ? theme.accent : theme.background,
                    borderColor: isSelected ? theme.accentText : theme.border,
                    opacity: canCast ? 1 : 0.5,
                  },
                ]}
              >
                <ThemedText
                  key={`hand-name-${id}-${idx}`}
                  type="caption"
                  style={{
                    color: isSelected ? theme.accentText : theme.text,
                    fontWeight: '700',
                    textAlign: 'center',
                  }}
                  numberOfLines={2}
                >
                  {def.name}
                </ThemedText>
                <ThemedText
                  key={`hand-stats-${id}-${idx}`}
                  type="caption"
                  style={{ color: isSelected ? theme.accentText : theme.textSecondary }}
                >
                  ⚔{def.attack} ♥{def.health}
                </ThemedText>
              </Pressable>
            );
          })}
          {battle.playerHand.length === 0 && (
            <ThemedText key="hand-empty" type="caption" themeColor="textSecondary">
              Рука пуста
            </ThemedText>
          )}
        </View>

        <View style={styles.footerRow}>
          <View style={{ flex: 1 }}>
            <ThemedText
              key={`player-hp-${playerHp}`}
              type="caption"
              themeColor="textSecondary"
            >
              База игрока: {playerHp}/{playerMaxHp}
            </ThemedText>
            <BaseBar base={battle.playerBase} />
            {damagePopup && damagePopup.side === 'player' && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.damagePopup,
                  {
                    left: 20 + damagePopup.col * 40,
                    top: -30,
                    opacity: popupOpacity,
                    transform: [{ scale: popupScale }],
                  },
                ]}
              >
                <ThemedText
                  key={`popup-text-${damagePopup.id}`}
                  type="subtitle"
                  style={{ color: theme.danger, fontWeight: '900' }}
                >
                  -{damagePopup.amount}
                </ThemedText>
              </Animated.View>
            )}
          </View>
          <Button
            key={`end-turn-${battle.phase}`}
            label={battle.phase === 'player_turn' ? 'Закончить ход' : 'Ход врага…'}
            onPress={endTurn}
            disabled={battle.phase !== 'player_turn'}
          />
        </View>
      </View>

      {/* СЛОЙ ПОДСКАЗКИ */}
      {selectedDef && triggerHints.length > 0 && (
        <View
          pointerEvents="none"
          style={[styles.hintOverlay, { bottom: insets.bottom + 150 }]}
        >
          <View
            style={[
              styles.hintBox,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
              },
            ]}
          >
            <ThemedText key={`hint-title-${selectedDef.id}`} type="smallBold">
              {selectedDef.name}
            </ThemedText>
            {triggerHints.map((h, i) => (
              <ThemedText
                key={`hint-${selectedDef.id}-${i}`}
                type="caption"
                themeColor="textSecondary"
              >
                • {h}
              </ThemedText>
            ))}
          </View>
        </View>
      )}

      {castFx && castDef && (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.castOverlay]}
        >
          <Animated.View
            style={[
              styles.castCard,
              {
                backgroundColor: theme.accent,
                borderColor: theme.accentText,
              },
            ]}
          >
            <ThemedText
              key={`cast-name-${castFx.id}`}
              type="subtitle"
              style={{ color: theme.accentText, fontWeight: '900' }}
            >
              {castDef.name}
            </ThemedText>
            <ThemedText
              key={`cast-stats-${castFx.id}`}
              type="small"
              style={{ color: theme.accentText }}
            >
              ⚔{castDef.attack} ♥{castDef.health}
            </ThemedText>
          </Animated.View>
        </Animated.View>
      )}

      <AvatarDetailSheet
        visible={!!inspected}
        defId={inspected?.defId ?? null}
        currentAtk={inspected?.atk}
        currentHp={inspected?.hp}
        onClose={() => setInspected(null)}
      />

      <BattleLogSheet
        visible={showLog}
        log={battle.log}
        onClose={() => setShowLog(false)}
      />

      {showResult && battle.winner && (
        <ResultOverlay
          winner={battle.winner}
          rewards={battle.rewards}
          onClose={goLobby}
        />
      )}
    </View>
  );
}

function describeSummon(value: string): string {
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

function describeDeath(value: string): string {
  switch (value) {
    case 'return_to_deck':
      return 'вернуться в колоду';
    case 'draw_random':
      return 'взять случайную карту';
    case 'shuffle_from_discard':
      return 'вернуть карту из сброса в колоду';
    case 'heal_ally':
      return 'вылечить союзника на 2';
    default:
      return value;
  }
}

function describeSpell(value: string): string {
  switch (value) {
    case 'double_strike':
      return 'каждая вторая атака — двойной удар';
    case 'pierce':
      return 'игнорирует 1 защиты';
    case 'aoe_side':
      return 'задевает соседние столбцы';
    case 'heal_self':
      return 'лечится на 1 при атаке';
    case 'snipe_back':
      return 'бьёт в центральный столбец';
    case 'shield_self':
      return '+1 щит при появлении';
    default:
      return value;
  }
}

function describeSkill(value: string): string {
  switch (value) {
    case 'damage_aura':
      return '+1 атаки соседям по строке';
    case 'shield_aura':
      return '+1 щит соседям по строке';
    case 'scavenger':
      return '+1 кредит при победе';
    case 'veteran':
      return 'быстрее получает звёзды';
    case 'unyielding':
      return 'не умирает с первого удара';
    default:
      return value;
  }
}

function describePriority(p: string): string {
  switch (p) {
    case 'base':
      return 'база противника';
    case 'strongest_avatar':
      return 'сильнейший аватар врага';
    case 'weakest_avatar':
      return 'слабейший аватар врага';
    case 'random_avatar':
      return 'случайный аватар врага';
    default:
      return p;
  }
}

function BaseBar({ base }: { base: BaseState }) {
  const theme = useTheme();
  return (
    <View style={styles.baseBar}>
      {base.map((hp, col) => {
        const ratio = hp / 10;
        const color =
          hp <= 0
            ? theme.backgroundSelected
            : ratio > 0.5
              ? theme.success
              : ratio > 0.25
                ? theme.warning
                : theme.danger;
        return (
          <View key={col} style={styles.baseCell}>
            <View
              style={[
                styles.baseCellFill,
                { backgroundColor: color, opacity: hp <= 0 ? 0.4 : 1 },
              ]}
            >
              <ThemedText
                key={`base-cell-${col}-${hp}`}
                type="caption"
                style={{ color: '#fff', fontWeight: '700', fontSize: 10 }}
              >
                {hp}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function ResultOverlay({
  winner,
  rewards,
  onClose,
}: {
  winner: 'player' | 'enemy';
  rewards?: { credits: number; food: number; fuel: number; stars: number };
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: '#000000cc',
          justifyContent: 'center',
          alignItems: 'center',
          padding: Spacing.four,
          zIndex: 2000,
        },
      ]}
    >
      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: theme.background,
            borderColor: theme.border,
            paddingBottom: insets.bottom + Spacing.four,
          },
        ]}
      >
        <ThemedText
          key={`result-${winner}`}
          type="title"
          style={{ color: winner === 'player' ? theme.success : theme.danger }}
        >
          {winner === 'player' ? 'Победа!' : 'Поражение'}
        </ThemedText>
        {winner === 'player' && rewards && (
          <View style={{ gap: Spacing.one, alignItems: 'center' }}>
            <ThemedText key="res-credits" type="small">
              ◈ +{rewards.credits} кредитов
            </ThemedText>
            <ThemedText key="res-food" type="small">
              🍖 +{rewards.food} провизии
            </ThemedText>
            <ThemedText key="res-fuel" type="small">
              ⛽ +{rewards.fuel} топлива
            </ThemedText>
          </View>
        )}
        {winner === 'enemy' && (
          <ThemedText key="res-lose" type="small" themeColor="textSecondary">
            Ты потерял бой, но ничего не потеряно. Соберись и попробуй снова.
          </ThemedText>
        )}
        <Button label="В лобби" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: 1,
    gap: Spacing.one,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  footer: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    gap: Spacing.two,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  mainOuter: {
    flex: 1,
    alignItems: 'center',
  },
  main: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  divider: {
    alignItems: 'center',
  },
  fieldBlock: {
    flex: 1,
    minHeight: 0,
  },
  baseBar: {
    flexDirection: 'row',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  baseCell: {
    flex: 1,
    height: 18,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#00000022',
  },
  baseCellFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handCard: {
    width: 96,
    height: 68,
    padding: Spacing.one,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  resultCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.three,
  },
  damagePopup: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#00000066',
  },
  castOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1500,
  },
  castCard: {
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
    transform: [{ scale: 1.4 }],
    opacity: 0.92,
  },
  hintOverlay: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    zIndex: 800,
  },
  hintBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: Spacing.two,
    gap: 2,
    maxWidth: 420,
    width: '100%',
  },
});