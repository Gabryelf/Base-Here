// src/components/battle/battle-hand.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { CARD_DEFS } from '@/game/starter-data';
import type { CardInstance } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  hand: string[];
  collection: CardInstance[];
  selected: string | null;
  canCast: boolean;
  onPress: (id: string) => void;
};

export function BattleHand({ hand, collection, selected, canCast, onPress }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.handRow}>
      {hand.map((id, idx) => {
        const inst = collection.find((c) => c.instanceId === id);
        const def = inst ? CARD_DEFS[inst.defId] : undefined;
        if (!def) return null;
        const isSelected = selected === id;
        return (
          <Pressable
            key={`${id}-${idx}`}
            onPress={() => onPress(id)}
            disabled={!canCast}
            style={[
              styles.handCard,
              {
                backgroundColor: isSelected ? theme.accent : theme.background,
                borderColor: isSelected ? theme.accentText : theme.border,
                opacity: canCast ? 1 : 0.5,
              },
            ]}
          >
            <ThemedText
              key={`hand-name-${id}-${idx}`}
              type="caption"
              style={{
                color: isSelected ? theme.accentText : theme.text,
                fontWeight: '700',
                textAlign: 'center',
              }}
              numberOfLines={2}
            >
              {def.name}
            </ThemedText>
            <ThemedText
              key={`hand-stats-${id}-${idx}`}
              type="caption"
              style={{ color: isSelected ? theme.accentText : theme.textSecondary }}
            >
              ⚔{def.attack} ♥{def.health}
            </ThemedText>
          </Pressable>
        );
      })}
      {hand.length === 0 && (
        <ThemedText key="hand-empty" type="caption" themeColor="textSecondary">
          Рука пуста
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  handRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handCard: {
    width: 96,
    height: 68,
    padding: Spacing.one,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});