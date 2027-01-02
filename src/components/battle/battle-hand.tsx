// src/components/battle/battle-hand.tsx
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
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

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

export function BattleHand({ hand, collection, selected, canCast, onPress }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.handRow}>
      {hand.map((id, idx) => {
        const inst = collection.find((c) => c.instanceId === id);
        const def = inst ? CARD_DEFS[inst.defId] : undefined;
        if (!def) return null;
        const color = RARITY_COLOR[def.rarity] ?? theme.accent;
        const iconSource = getCardIcon(def.id);
        const isSelected = selected === id;
        return (
          <Pressable
            key={`${id}-${idx}`}
            onPress={() => onPress(id)}
            disabled={!canCast}
            style={[
              styles.handCard,
              {
                backgroundColor: isSelected ? theme.accent : theme.backgroundElement,
                borderColor: isSelected ? theme.accentText : color,
                opacity: canCast ? 1 : 0.5,
              },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
              {iconSource ? (
                <Image source={iconSource} style={styles.icon} contentFit="contain" />
              ) : (
                <View style={[styles.fallbackCircle, { backgroundColor: color }]}>
                  <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
                    {def.name.charAt(0).toUpperCase()}
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText
              type="caption"
              style={{
                fontSize: 9,
                color: isSelected ? theme.accentText : theme.text,
                fontWeight: '700',
                textAlign: 'center',
              }}
              numberOfLines={1}
            >
              {def.name}
            </ThemedText>
            <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
              <Icon name="attack" size={14} color={theme.danger} />
              <ThemedText type="caption" style={{ fontSize: 10, color: theme.danger, fontWeight: '700' }}>
                {def.attack}
              </ThemedText>
              <Icon name="health" size={14} color={theme.success} />
              <ThemedText type="caption" style={{ fontSize: 10, color: theme.success, fontWeight: '700' }}>
                {def.health}
              </ThemedText>
            </View>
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
    width: 88,
    height: 78,
    padding: 2,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: '90%', height: '90%' },
  fallbackCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});