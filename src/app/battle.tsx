// src/app/battle.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { BattleCanvas } from '@/components/battle-canvas';
import { BattleHeader } from '@/components/battle/battle-header';
import { BattleFooter } from '@/components/battle/battle-footer';
import { BattleHintOverlay } from '@/components/battle/battle-hint-overlay';
import { BattleCastOverlay } from '@/components/battle/battle-cast-overlay';
import { BattleLogSheet } from '@/components/battle/battle-log-sheet';
import { BattleResultOverlay } from '@/components/battle/battle-result-overlay';
import { AvatarDetailSheet } from '@/components/avatar-detail-sheet';
import { useBattle } from '@/hooks/use-battle';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';

export default function BattleScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const b = useBattle();

  if (!b.activeDeck || b.activeDeck.cardInstanceIds.length === 0) {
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
        <Button label="Назад" onPress={b.goLobby} />
      </View>
    );
  }

  if (!b.battle) {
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

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <BattleHeader
        opponent={b.battle.opponent}
        enemyHp={b.enemyHp}
        enemyMaxHp={b.enemyMaxHp}
        base={b.battle.enemyBase}
        onOpenLog={b.openLog}
        onSurrender={b.goLobby}
      />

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
              field={b.battle.enemyField}
              side="enemy"
              onCellInfo={b.inspectCell}
              targetCells={b.targetCells}
            />
          </View>

          <View style={styles.divider}>
            <ThemedText key={`turn-${b.battle.turn}`} type="caption" themeColor="textSecondary">
              Ход {b.battle.turn}
            </ThemedText>
          </View>

          <View style={styles.fieldBlock}>
            <ThemedText
              key={`player-field-label-${b.selectedCard ? 'sel' : 'idle'}`}
              type="caption"
              themeColor="textSecondary"
              style={{ marginBottom: 2 }}
            >
              {b.selectedCard ? 'Твоё поле — тапни подсвеченную ячейку' : 'Твоё поле'}
            </ThemedText>
            <BattleCanvas
              field={b.battle.playerField}
              side="player"
              onCellPress={b.castCell}
              onCellInfo={b.inspectCell}
              isCellTappable={b.isPlayerCellTappable}
              isCellHighlighted={b.isPlayerCellHighlighted}
              availableRows={b.availableRows}
            />
          </View>
        </View>
      </View>

      <BattleFooter
        hand={b.battle.playerHand}
        collection={b.collection}
        selected={b.selectedCard}
        canCast={b.battle.phase === 'player_turn'}
        playerHp={b.playerHp}
        playerMaxHp={b.playerMaxHp}
        base={b.battle.playerBase}
        phase={b.battle.phase}
        onCardPress={b.selectCard}
        onEndTurn={b.endTurn}
      />

      <BattleHintOverlay def={b.selectedDef} />

      {b.castFx && <BattleCastOverlay defId={b.castFx.defId} id={b.castFx.id} />}

      <AvatarDetailSheet
        visible={!!b.inspected}
        defId={b.inspected?.defId ?? null}
        currentAtk={b.inspected?.atk}
        currentHp={b.inspected?.hp}
        onClose={b.closeInspect}
      />

      <BattleLogSheet
        visible={b.showLog}
        log={b.battle.log}
        onClose={b.closeLog}
      />

      {b.showResult && b.battle.winner && (
        <BattleResultOverlay
          winner={b.battle.winner}
          rewards={b.battle.rewards}
          onClose={b.goLobby}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
});