// src/components/battle/battle-header.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { BattleBaseBar } from './battle-base-bar';
import { Icon } from '@/components/ui/icon';
import { Spacing, Radius } from '@/constants/theme';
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
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [showMenu, setShowMenu] = useState(false);

  return (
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
            Противник {opponent === 'bot' ? '(бот)' : '(игрок)'}
          </ThemedText>
          <ThemedText key={`enemy-hp-${enemyHp}`} type="subtitle">
            База: {enemyHp}/{enemyMaxHp}
          </ThemedText>
        </View>

        {/* Закончить ход — иконка */}
        <Pressable
          onPress={onEndTurn}
          disabled={phase !== 'player_turn'}
          style={[
            styles.iconBtn,
            {
              backgroundColor: phase === 'player_turn' ? theme.accent : theme.backgroundSelected,
              borderColor: theme.border,
              opacity: phase === 'player_turn' ? 1 : 0.4,
            },
          ]}
          hitSlop={6}
        >
          <Icon
            name="end_turn"
            size={18}
            color={phase === 'player_turn' ? theme.accentText : theme.textSecondary}
          />
        </Pressable>

        {/* Настройки — модалка с логом и сдачей */}
        <Pressable
          onPress={() => setShowMenu(true)}
          style={[
            styles.iconBtn,
            { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
          ]}
          hitSlop={6}
        >
          <Icon name="settings" size={18} color={theme.text} />
        </Pressable>
      </View>

      <BattleBaseBar base={base} />

      <Sheet visible={showMenu} onClose={() => setShowMenu(false)} centered>
        <View style={{ padding: Spacing.four, gap: Spacing.three }}>
          <ThemedText key="menu-title" type="subtitle">
            Меню боя
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: Spacing.two }}>
            <Button
              key="menu-log"
              label="Лог боя"
              onPress={() => {
                setShowMenu(false);
                onOpenLog();
              }}
              style={{ flex: 1 }}
            />
            <Button
              key="menu-surrender"
              label="Сдаться"
              variant="secondary"
              onPress={() => {
                setShowMenu(false);
                onSurrender();
              }}
              style={{ flex: 1 }}
            />
          </View>
          <Button
            key="menu-close"
            label="Закрыть"
            variant="ghost"
            onPress={() => setShowMenu(false)}
          />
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
});