// src/components/battle/battle-header.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { BattleBaseBar } from './battle-base-bar';
import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  opponent: 'bot' | 'player';
  enemyHp: number;
  enemyMaxHp: number;
  base: number[];
  phase: 'player_turn' | 'enemy_turn' | 'finished';
  onOpenLog: () => void;
  onSurrender: () => void;
  onEndTurn: () => void;
  targetBaseCols?: number[];
};

export function BattleHeader({
  opponent,
  enemyHp,
  enemyMaxHp,
  base,
  phase,
  onOpenLog,
  onSurrender,
  onEndTurn,
  targetBaseCols = [],
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState(false);

  return (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.two, backgroundColor: theme.backgroundElement, borderBottomColor: theme.border }]}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <ThemedText key="enemy-label" type="caption" themeColor="textSecondary">
            Противник {opponent === 'bot' ? '(бот)' : '(игрок)'}
          </ThemedText>
          <ThemedText key={`enemy-hp-${enemyHp}`} type="subtitle">
            База: {enemyHp}/{enemyMaxHp}
          </ThemedText>
        </View>

        <Pressable
          onPress={onOpenLog}
          style={[styles.iconBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
          hitSlop={6}
        >
          <Icon name="log" size={18} color={theme.text} />
        </Pressable>

        <Pressable
          onPress={() => setShowSurrenderConfirm(true)}
          style={[styles.iconBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
          hitSlop={6}
        >
          <Icon name="surrender" size={18} color={theme.text} />
        </Pressable>

        <Pressable
          onPress={onEndTurn}
          disabled={phase !== 'player_turn'}
          style={[
            styles.endTurnBtn,
            {
              backgroundColor: phase === 'player_turn' ? theme.accent : theme.backgroundSelected,
              borderColor: theme.border,
              opacity: phase === 'player_turn' ? 1 : 0.4,
            },
          ]}
          hitSlop={6}
        >
          <Icon name="end_turn" size={20} color={phase === 'player_turn' ? theme.accentText : theme.textSecondary} />
          <ThemedText type="caption" style={{ color: phase === 'player_turn' ? theme.accentText : theme.textSecondary, fontWeight: '700', fontSize: 11 }}>
            Ход
          </ThemedText>
        </Pressable>
      </View>

      <BattleBaseBar base={base} highlightCols={targetBaseCols} />

      <Sheet visible={showSurrenderConfirm} onClose={() => setShowSurrenderConfirm(false)} centered>
        <View style={{ padding: Spacing.four, gap: Spacing.three }}>
          <ThemedText key="surrender-title" type="subtitle">Сдаться?</ThemedText>
          <ThemedText key="surrender-desc" type="small" themeColor="textSecondary">
            Бой будет завершён. Ты не получишь наград.
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Button key="surrender-cancel" label="Отмена" variant="ghost" onPress={() => setShowSurrenderConfirm(false)} style={{ flex: 1 }} />
            <Button
              key="surrender-confirm"
              label="Сдаться"
              onPress={() => { setShowSurrenderConfirm(false); onSurrender(); }}
              style={{ flex: 1, backgroundColor: theme.danger }}
            />
          </View>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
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
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endTurnBtn: {
    height: 40,
    paddingHorizontal: Spacing.three,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 90,
  },
});