// src/app/battle.tsx
import { Animated, StyleSheet, View } from 'react-native';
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
import { AttackLineOverlay } from '@/components/battle/attack-line-overlay';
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

  const enemyBasePopup =
    b.damagePopup && b.damagePopup.kind === 'base' && b.damagePopup.side === 'enemy'
      ? b.damagePopup
      : null;
  const playerBasePopup =
    b.damagePopup && b.damagePopup.kind === 'base' && b.damagePopup.side === 'player'
      ? b.damagePopup
      : null;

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

      {enemyBasePopup && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.basePopup,
            {
              top: insets.top + 90,
              right: 20 + enemyBasePopup.col * 40,
              opacity: b.popupOpacity,
              transform: [{ scale: b.popupScale }],
            },
          ]}
        >
          <ThemedText
            key={`enemy-base-popup-${enemyBasePopup.id}`}
            type="subtitle"
            style={{ color: theme.danger, fontWeight: '900' }}
          >
            -{enemyBasePopup.amount}
          </ThemedText>
        </Animated.View>
      )}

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
              damagePopup={b.damagePopup}
              popupOpacity={b.popupOpacity}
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
              onOwnAvatarPress={b.inspectOwnAvatar}
              isCellTappable={b.isPlayerCellTappable}
              isCellHighlighted={b.isPlayerCellHighlighted}
              availableRows={b.availableRows}
              damagePopup={b.damagePopup}
              popupOpacity={b.popupOpacity}
            />
          </View>

          {/* Линия атаки — поверх обоих полей */}
          <AttackLineOverlay line={b.attackLine} />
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

      {playerBasePopup && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.basePopup,
            {
              bottom: insets.bottom + 200,
              left: 20 + playerBasePopup.col * 40,
              opacity: b.popupOpacity,
              transform: [{ scale: b.popupScale }],
            },
          ]}
        >
          <ThemedText
            key={`player-base-popup-${playerBasePopup.id}`}
            type="subtitle"
            style={{ color: theme.danger, fontWeight: '900' }}
          >
            -{playerBasePopup.amount}
          </ThemedText>
        </Animated.View>
      )}

      <BattleHintOverlay def={b.selectedDef} />

      {b.message && (
        <View pointerEvents="none" style={[styles.messageOverlay, { bottom: insets.bottom + 130 }]}>
          <View
            style={[
              styles.messageBox,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}
          >
            <ThemedText key={`msg-${b.message}`} type="caption" themeColor="textSecondary">
              {b.message}
            </ThemedText>
          </View>
        </View>
      )}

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
    position: 'relative',
  },
  divider: {
    alignItems: 'center',
  },
  fieldBlock: {
    flex: 1,
    minHeight: 0,
  },
  basePopup: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#00000066',
    zIndex: 900,
  },
  messageOverlay: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    zIndex: 850,
  },
  messageBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    maxWidth: 420,
  },
});