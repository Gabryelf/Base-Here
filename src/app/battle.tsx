// src/app/battle.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { BattleCanvas } from '@/components/battle-canvas';
import { AvatarDetailSheet } from '@/components/avatar-detail-sheet';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import {
  applyCastPassives,
  applyEvent,
  botChooseAction,
  canPlaceAt,
  checkWinner,
  getAvailableRows,
  initBattle,
  makeCell,
  resolveAttacks,
} from '@/game/battle-engine';
import {
  type BattleCell,
  type BattleState,
  type BaseState,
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
  const [inspected, setInspected] = useState<{
    defId: string;
    atk: number;
    hp: number;
  } | null>(null);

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

  function runEnemyTurn() {
    if (!battle) return;

    const action = botChooseAction(
      battle.enemyHand,
      battle.enemyField,
      battle.enemyBase,
      profile.collection,
    );

    const newEnemyField = battle.enemyField.map((row) => [...row]);
    let newEnemyHand = [...battle.enemyHand];

    if (action) {
      const inst = profile.collection.find((c) => c.instanceId === action.cardInstanceId);
      if (inst) {
        const cell = makeCell(inst.defId, inst.instanceId);
        if (cell) {
          newEnemyField[action.row][action.col] = cell;
          newEnemyHand = newEnemyHand.filter((id) => id !== action.cardInstanceId);
        }
      }
    }

    const atkFromPlayer = resolveAttacks(battle.playerField, battle.enemyBase);
    const atkFromEnemy = resolveAttacks(newEnemyField, battle.playerBase);
    const winner = checkWinner(atkFromEnemy.newBase, atkFromPlayer.newBase);

    let nextPlayerHand = [...battle.playerHand];
    let nextDrawPile = [...battle.drawPile];
    if (!winner) {
      const drawn = drawNewHand(nextDrawPile, battle.playerHand.length);
      nextPlayerHand = drawn.hand;
      nextDrawPile = drawn.rest;
    }

    setBattle({
      ...battle,
      enemyField: atkFromEnemy.newField,
      enemyHand: newEnemyHand,
      enemyBase: atkFromPlayer.newBase,
      playerBase: atkFromEnemy.newBase,
      playerField: atkFromPlayer.newField,
      playerHand: nextPlayerHand,
      drawPile: nextDrawPile,
      turn: winner ? battle.turn : battle.turn + 1,
      phase: winner ? 'finished' : 'player_turn',
      winner,
    });

    if (winner) finalize(winner);
  }

  function drawNewHand(drawPile: string[], size: number): { hand: string[]; rest: string[] } {
    const hand: string[] = [];
    const rest = [...drawPile];
    while (hand.length < size && rest.length > 0) {
      const idx = Math.floor(Math.random() * rest.length);
      hand.push(rest.splice(idx, 1)[0]);
    }
    return { hand, rest };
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

    // Карта события — обрабатываем сразу
    if (def.kind === 'event') {
      const newHand = battle.playerHand.filter((id) => id !== selectedCard);
      const res = applyEvent(def, battle.playerBase, newHand, battle.drawPile);
      setBattle({
        ...battle,
        playerBase: res.newBase,
        playerHand: res.newHand,
        drawPile: res.newDrawPile,
      });
      setSelectedCard(null);
      setMessage(`Событие: ${def.name}`);
      return;
    }

    // Аватар
    const check = canPlaceAt(battle.playerField, battle.playerBase, row, col);
    if (!check.ok) {
      setMessage(check.reason ?? 'Нельзя поставить');
      return;
    }
    const cell = makeCell(def.id, inst.instanceId);
    if (!cell) return;

    let newField = battle.playerField.map((r) => [...r]);
    newField[row][col] = cell;
    newField = applyCastPassives(newField, row, col);

    const newHand = battle.playerHand.filter((id) => id !== selectedCard);
    setBattle({ ...battle, playerField: newField, playerHand: newHand });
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

      // Звёзды уцелевшим картам
      const aliveIds: string[] = [];
      for (const row of battle.playerField) {
        for (const cell of row) {
          if (cell) aliveIds.push(cell.cardInstanceId);
        }
      }
      if (aliveIds.length > 0) addStarsToCards(aliveIds, rewards.stars);

      if (battle.opponent === 'bot') simulateBotWin(battle.planetId);
      setBattle({ ...battle, phase: 'finished', winner: 'player', rewards });
    } else {
      setBattle({ ...battle, phase: 'finished', winner: 'enemy' });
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
            Собери колоду из 10 карт в разделе «Колоды» и сделай её активной.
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

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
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
          <Button label="Сдаться" variant="ghost" onPress={goLobby} />
        </View>
        <BaseBar base={battle.enemyBase} />
      </View>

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
          {battle.playerHand.map((id) => {
            const inst = profile.collection.find((c) => c.instanceId === id);
            const def = inst ? CARD_DEFS[inst.defId] : undefined;
            if (!def) return null;
            const isSelected = selectedCard === id;
            const canCast = battle.phase === 'player_turn';
            return (
              <Pressable
                key={id}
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
                  key={`hand-name-${id}`}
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
                {def.kind === 'avatar' && (
                  <ThemedText
                    key={`hand-stats-${id}`}
                    type="caption"
                    style={{ color: isSelected ? theme.accentText : theme.textSecondary }}
                  >
                    ⚔{def.attack} ♥{def.health}
                  </ThemedText>
                )}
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
          </View>
          <Button
            key={`end-turn-${battle.phase}`}
            label={battle.phase === 'player_turn' ? 'Закончить ход' : 'Ход врага…'}
            onPress={endTurn}
            disabled={battle.phase !== 'player_turn'}
          />
        </View>
      </View>

      <AvatarDetailSheet
        visible={!!inspected}
        defId={inspected?.defId ?? null}
        currentAtk={inspected?.atk}
        currentHp={inspected?.hp}
        onClose={() => setInspected(null)}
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
  main: {
    flex: 1,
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
  },
  handCard: {
    flex: 1,
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: 56,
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
});