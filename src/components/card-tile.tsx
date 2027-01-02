// src/components/card-tile.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
import type { CardInstance } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  card: CardInstance;
  onPress?: () => void;
  disabled?: boolean;
};

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

export function CardTile({ card, onPress, disabled }: Props) {
  const theme = useTheme();
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const color = RARITY_COLOR[def.rarity] ?? theme.accent;
  const iconSource = getCardIcon(def.id);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: color,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
        {iconSource ? (
          <Image source={iconSource} style={styles.icon} contentFit="contain" />
        ) : (
          <View style={[styles.fallbackCircle, { backgroundColor: color }]}>
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              {def.name.charAt(0).toUpperCase()}
            </ThemedText>
          </View>
        )}
      </View>
      <ThemedText
        key={`tile-name-${card.instanceId}`}
        type="caption"
        style={{ color: theme.text, fontWeight: '700', textAlign: 'center', fontSize: 10 }}
        numberOfLines={2}
      >
        {def.name}
      </ThemedText>
      <View style={styles.statsRow}>
        <View style={styles.statPair}>
          <Icon name="attack" size={18} color={theme.danger} />
          <ThemedText type="caption" style={{ color: theme.danger, fontWeight: '700', fontSize: 11 }}>
            {def.attack}
          </ThemedText>
        </View>
        <View style={styles.statPair}>
          <Icon name="health" size={18} color={theme.success} />
          <ThemedText type="caption" style={{ color: theme.success, fontWeight: '700', fontSize: 11 }}>
            {def.health}
          </ThemedText>
        </View>
      </View>
      {card.stars > 0 && (
        <ThemedText
          key={`tile-stars-${card.instanceId}`}
          type="caption"
          style={{ color: theme.warning, fontWeight: '700' }}
        >
          ★{card.stars}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.md,
    borderWidth: 2,
    padding: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    flex: 1,
    width: '100%',
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: '80%', height: '80%' },
  fallbackCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  statPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
});