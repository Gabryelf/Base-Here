// src/components/battle-canvas.tsx
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import {
  FIELD_SIZE,
  type BattleCell,
  type BattleField,
  type DamagePopup,
} from '@/game/types';
import { CARD_DEFS } from '@/game/starter-data';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';

type Side = 'player' | 'enemy';

type Props = {
  field: BattleField;
  side: Side;
  onCellPress?: (row: number, col: number) => void;
  onCellInfo?: (cell: BattleCell) => void;
  onOwnAvatarPress?: (row: number, col: number) => void;
  isCellTappable?: (row: number, col: number) => boolean;
  isCellHighlighted?: (row: number, col: number) => boolean;
  targetCells?: Array<{ row: number; col: number }>;
  availableRows?: Set<number>;
  /** Всплывающий урон, который нужно показать на этом поле (только для совпадающей стороны) */
  damagePopup?: DamagePopup | null;
  /** Animated.Value для opacity попапа */
  popupOpacity?: Animated.Value;
};

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

export function BattleCanvas({
  field,
  side,
  onCellPress,
  onCellInfo,
  onOwnAvatarPress,
  isCellTappable,
  isCellHighlighted,
  targetCells,
  availableRows,
  damagePopup,
  popupOpacity,
}: Props) {
  const theme = useTheme();
  const rowsOrder = side === 'player' ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];

  const isTargetCell = (row: number, col: number) =>
    targetCells?.some((t) => t.row === row && t.col === col) ?? false;

  // Показывать ли попап на этом поле
  const popupForThisSide = damagePopup && damagePopup.side === side ? damagePopup : null;

  return (
    <View style={styles.field}>
      <RowIndicators rowsOrder={rowsOrder} availableRows={availableRows} side={side} />
      <View style={styles.gridWrap}>
        <View style={styles.grid}>
          {rowsOrder.map((row) => (
            <View key={row} style={styles.gridRow}>
              {field[row].map((cell, col) => {
                const def = cell ? CARD_DEFS[cell.defId] : null;
                const color = def ? RARITY_COLOR[def.rarity] ?? theme.accent : 'transparent';
                const highlighted = isCellHighlighted?.(row, col) ?? false;
                const isTarget = isTargetCell(row, col);
                const hasShield = (cell?.shields ?? 0) > 0;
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
                        borderColor: isTarget
                          ? theme.danger
                          : cell
                            ? color
                            : highlighted
                              ? theme.accent
                              : theme.border,
                        borderWidth: isTarget
                          ? 3
                          : cell
                            ? 2
                            : highlighted
                              ? 2
                              : 1,
                        borderStyle: highlighted && !cell ? 'dashed' : 'solid',
                      },
                    ]}
                  >
                    {cell && (
                      <AvatarShape
                        color={color}
                        atk={cell.currentAtk}
                        hp={cell.currentHp}
                        hasShield={hasShield}
                      />
                    )}
                    {isTarget && (
                      <View
                        pointerEvents="none"
                        style={[styles.targetMarker, { backgroundColor: theme.danger }]}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Всплывающий урон над конкретной ячейкой (kind === 'avatar') */}
        {popupForThisSide && popupForThisSide.kind === 'avatar' && popupOpacity && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.avatarPopup,
              {
                top: `${((popupForThisSide.row ?? 0) / FIELD_SIZE) * 100}%`,
                left: `${(popupForThisSide.col / FIELD_SIZE) * 100}%`,
                opacity: popupOpacity,
              },
            ]}
          >
            <ThemedText
              key={`av-popup-${popupForThisSide.id}`}
              type="subtitle"
              style={{ color: theme.danger, fontWeight: '900' }}
            >
              -{popupForThisSide.amount}
            </ThemedText>
          </Animated.View>
        )}

        <View style={styles.touchGrid} pointerEvents="box-none">
          {rowsOrder.map((row) => (
            <View key={row} style={styles.gridRow} pointerEvents="box-none">
              {Array.from({ length: FIELD_SIZE }).map((_, col) => {
                const cell = field[row][col];
                const tappable = isCellTappable ? isCellTappable(row, col) : false;
                const infoAvailable = !!cell && !!onCellInfo;
                const ownAvatarAvailable = !!cell && side === 'player' && !!onOwnAvatarPress;
                const interactive = tappable || infoAvailable || ownAvatarAvailable;
                return (
                  <Pressable
                    key={col}
                    onPress={() => {
                      if (tappable && onCellPress) {
                        onCellPress(row, col);
                      } else if (ownAvatarAvailable && onOwnAvatarPress && cell) {
                        onOwnAvatarPress(row, col);
                      } else if (infoAvailable && onCellInfo && cell) {
                        onCellInfo(cell);
                      }
                    }}
                    disabled={!interactive}
                    pointerEvents={interactive ? 'auto' : 'box-none'}
                    style={styles.touchCell}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
      <RowIndicators rowsOrder={rowsOrder} availableRows={availableRows} side={side} />
    </View>
  );
}

function AvatarShape({
  color,
  atk,
  hp,
  hasShield,
}: {
  color: string;
  atk: number;
  hp: number;
  hasShield: boolean;
}) {
  return (
    <View style={styles.avatar}>
      <View
        style={[
          styles.avatarBody,
          { backgroundColor: color },
          hasShield && styles.avatarBodyShield,
        ]}
      />
      <View style={styles.statsRow}>
        <StatBar value={atk} color="#ef4444" />
        <StatBar value={hp} color="#22c55e" />
      </View>
    </View>
  );
}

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
            { backgroundColor: color, opacity: i < filled ? 1 : 0.12 },
          ]}
        />
      ))}
    </View>
  );
}

function RowIndicators({
  rowsOrder,
  availableRows,
  side,
}: {
  rowsOrder: number[];
  availableRows?: Set<number>;
  side: Side;
}) {
  const theme = useTheme();
  return (
    <View style={styles.rowIndicators}>
      {rowsOrder.map((r) => {
        const active = side === 'player' && availableRows?.has(r);
        return (
          <View
            key={r}
            style={[
              styles.rowIndicator,
              {
                backgroundColor: active ? theme.accent : theme.backgroundSelected,
                opacity: active ? 1 : 0.4,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.one,
    aspectRatio: 1,
    maxHeight: '100%',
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
    position: 'relative',
  },
  targetMarker: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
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
  avatarBodyShield: {
    borderWidth: 2,
    borderColor: '#ffb300',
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
  avatarPopup: {
    position: 'absolute',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#00000066',
    transform: [{ translateX: '-50%' }, { translateY: '-100%' }],
  },
});