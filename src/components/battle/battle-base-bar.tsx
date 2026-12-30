// src/components/battle/battle-base-bar.tsx
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { BaseState } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  base: BaseState;
};

export function BattleBaseBar({ base }: Props) {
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

const styles = StyleSheet.create({
  baseBar: {
    flexDirection: 'row',
    gap: 3,
    marginTop: Spacing.one,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  baseCell: {
    flex: 1,
    height: 20,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#00000022',
  },
  baseCellFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});