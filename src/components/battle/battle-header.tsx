// src/components/battle/battle-header.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { BattleBaseBar } from './battle-base-bar';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  opponent: 'bot' | 'player';
  enemyHp: number;
  enemyMaxHp: number;
  base: number[];
  onOpenLog: () => void;
  onSurrender: () => void;
};

export function BattleHeader({
  opponent,
  enemyHp,
  enemyMaxHp,
  base,
  onOpenLog,
  onSurrender,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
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
        <Button key="log-btn" label="Лог" variant="secondary" onPress={onOpenLog} />
        <Button key="surrender-btn" label="Сдаться" variant="ghost" onPress={onSurrender} />
      </View>
      <BattleBaseBar base={base} />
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
});