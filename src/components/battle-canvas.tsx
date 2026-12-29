// src/components/battle-canvas.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { FIELD_SIZE, type BattleCell, type BattleField } from '@/game/types';
import { CARD_DEFS } from '@/game/starter-data';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Side = 'player' | 'enemy';

type Props = {
  field: BattleField;
  side: Side;
  onCellPress?: (row: number, col: number) => void;
  isCellTappable?: (row: number, col: number) => boolean;
  isCellHighlighted?: (row: number, col: number) => boolean;
};

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

/**
 * Сетка 5×5.
 * ВАЖНО: внутри ячеек НЕТ Text/ThemedText — только View.
 * Это обходит баг react-native-web: removeChild при смене Text-детей.
 */
export function BattleCanvas({
  field,
  side,
  onCellPress,
  isCellTappable,
  isCellHighlighted,
}: Props) {
  const theme = useTheme();
  const rowsOrder = side === 'enemy' ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];

  return (
    <View style={styles.field}>
      <RowIndicators rowsOrder={rowsOrder} />
      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {rowsOrder.map((row) => (
            <View key={row} style={styles.gridRow}>
              {field[row].map((cell, col) => {
                const def = cell ? CARD_DEFS[cell.defId] : null;
                const color = def ? RARITY_COLOR[def.rarity] ?? theme.accent : 'transparent';
                const highlighted = isCellHighlighted?.(row, col) ?? false;
                return (
                  <View
                    key={col}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: cell
                          ? color + '33'
                          : highlighted
                            ? theme.accent + '22'
                            : theme.background,
                        borderColor: cell
                          ? color
                          : highlighted
                            ? theme.accent
                            : theme.border,
                        borderWidth: cell ? 2 : highlighted ? 2 : 1,
                        borderStyle: highlighted && !cell ? 'dashed' : 'solid',
                      },
                    ]}
                  >
                    {cell && <AvatarShape color={color} atk={cell.currentAtk} hp={cell.currentHp} />}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        {onCellPress && (
          <TouchGrid
            rowsOrder={rowsOrder}
            onCellPress={onCellPress}
            isCellTappable={isCellTappable}
          />
        )}
      </View>
      <RowIndicators rowsOrder={rowsOrder} />
    </View>
  );
}

/**
 * Визуал аватара — ТОЛЬКО View, никаких Text.
 * Кружок = "тело" аватара, две полоски внизу — атака (красная) и здоровье (зелёная).
 */
function AvatarShape({ color, atk, hp }: { color: string; atk: number; hp: number }) {
  return (
    <View style={styles.avatar}>
      <View style={[styles.avatarBody, { backgroundColor: color }]} />
      <View style={styles.statsRow}>
        <StatBar value={atk} color="#ef4444" />
        <StatBar value={hp} color="#22c55e" />
      </View>
    </View>
  );
}

/**
 * Индикатор статов: ряд точек. Чем больше значение, тем больше точек.
 * Максимум 8 (максимальная атака/здоровье в игре пока — 8).
 */
 function StatBar({ value, color }: { value: number; color: string }) {
    const total = 8;
    const filled = Math.min(total, Math.max(0, value));
    return (
      <View style={styles.statBar}>
        {Array.from({ length: total }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.statDot,
              {
                backgroundColor: color,
                opacity: i < filled ? 1 : 0.12,
              },
            ]}
          />
        ))}
      </View>
    );
  }

function TouchGrid({
  rowsOrder,
  onCellPress,
  isCellTappable,
}: {
  rowsOrder: number[];
  onCellPress: (row: number, col: number) => void;
  isCellTappable?: (row: number, col: number) => boolean;
}) {
  return (
    <View style={styles.touchGrid} pointerEvents="box-none">
      {rowsOrder.map((row) => (
        <View key={row} style={styles.gridRow} pointerEvents="box-none">
          {Array.from({ length: FIELD_SIZE }).map((_, col) => {
            const tappable = isCellTappable ? isCellTappable(row, col) : false;
            return (
              <Pressable
                key={col}
                onPress={() => onCellPress(row, col)}
                disabled={!tappable}
                pointerEvents={tappable ? 'auto' : 'box-none'}
                style={styles.touchCell}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

function RowIndicators({ rowsOrder }: { rowsOrder: number[] }) {
  const theme = useTheme();
  return (
    <View style={styles.rowIndicators}>
      {rowsOrder.map((r) => (
        <View
          key={r}
          style={[styles.rowIndicator, { backgroundColor: theme.backgroundSelected }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.one,
  },
  rowIndicators: {
    width: 6,
    justifyContent: 'space-around',
    paddingVertical: 2,
  },
  rowIndicator: {
    flex: 1,
    maxHeight: 6,
    borderRadius: 3,
    marginVertical: 2,
  },
  gridWrap: {
    flex: 1,
    position: 'relative',
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
    gap: 3,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 3,
  },
  cell: {
    flex: 1,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    minWidth: 0,
    minHeight: 0,
  },
  avatar: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  avatarBody: {
    width: '60%',
    aspectRatio: 1,
    borderRadius: 999,
    maxWidth: 26,
    maxHeight: 26,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statBar: {
    flexDirection: 'row',
    gap: 1,
    alignItems: 'center',
  },
  statDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
  },
  touchGrid: {
    ...StyleSheet.absoluteFillObject,
    gap: 3,
  },
  touchCell: {
    flex: 1,
  },
});