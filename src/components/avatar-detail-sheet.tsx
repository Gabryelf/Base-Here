// src/components/avatar-detail-sheet.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { AvatarPreview3D } from '@/components/avatar-preview-3d';
import { ThemedText } from '@/components/themed-text';
import { CARD_DEFS } from '@/game/starter-data';
import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const RARITY_HEX: Record<string, number> = {
  legendary: 0xffb300,
  epic: 0xa855f7,
  rare: 0x3b82f6,
  common: 0x94a3b8,
};

function shapeFromId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 4;
}

type Props = {
  visible: boolean;
  defId: string | null;
  currentAtk?: number;
  currentHp?: number;
  onClose: () => void;
};

/**
 * Модалка с 3D-превью аватара.
 * Открывается по тапу на ячейку/карту. Внутри 3D — изолирован.
 */
export function AvatarDetailSheet({
  visible,
  defId,
  currentAtk,
  currentHp,
  onClose,
}: Props) {
  const theme = useTheme();
  const def = defId ? CARD_DEFS[defId] : null;
  if (!def) return null;
  const color = RARITY_HEX[def.rarity] ?? 0x94a3b8;
  const shape = shapeFromId(def.id);

  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={{ padding: Spacing.four, alignItems: 'center', gap: Spacing.three }}>
        <AvatarPreview3D color={color} shape={shape} size={160} />
        <ThemedText key={`title-${def.id}`} type="subtitle">
          {def.name}
        </ThemedText>
        <ThemedText key={`rarity-${def.id}`} type="caption" themeColor="textSecondary">
          {def.rarity.toUpperCase()}
        </ThemedText>
        {def.kind === 'avatar' && (
          <View style={styles.statsRow}>
            <View style={[styles.statPill, { backgroundColor: theme.danger + '22' }]}>
              <ThemedText
                key={`atk-${def.id}-${currentAtk ?? def.attack}`}
                type="smallBold"
                style={{ color: theme.danger }}
              >
                ⚔ {currentAtk ?? def.attack}
              </ThemedText>
            </View>
            <View style={[styles.statPill, { backgroundColor: theme.success + '22' }]}>
              <ThemedText
                key={`hp-${def.id}-${currentHp ?? def.health}`}
                type="smallBold"
                style={{ color: theme.success }}
              >
                ♥ {currentHp ?? def.health}
              </ThemedText>
            </View>
          </View>
        )}
        <ThemedText
          key={`desc-${def.id}`}
          type="small"
          themeColor="textSecondary"
          style={{ textAlign: 'center' }}
        >
          {def.description}
        </ThemedText>
        <Pressable
          onPress={onClose}
          style={[
            styles.closeBtn,
            { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
          ]}
        >
          <ThemedText key="close" type="smallBold">
            Закрыть
          </ThemedText>
        </Pressable>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  statPill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  closeBtn: {
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});