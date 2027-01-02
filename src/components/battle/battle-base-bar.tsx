// src/components/battle/battle-base-bar.tsx
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { BaseState } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  base: BaseState;
  fill?: boolean;
  highlightCols?: number[];
};

export function BattleBaseBar({ base, fill, highlightCols = [] }: Props) {
  const theme = useTheme();
  return (
    <View style={[styles.baseBar, fill ? styles.baseBarFill : styles.baseBarCentered]}>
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
        const highlighted = highlightCols.includes(col);
        return (
          <View
            key={col}
            style={[
              styles.baseCell,
              highlighted && { borderWidth: 2, borderColor: theme.danger, borderRadius: 6 },
            ]}
          >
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
  },
  baseBarCentered: { maxWidth: 520, alignSelf: 'center' },
  baseBarFill: {},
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