// src/components/map/planet-card.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { Planet } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  planet: Planet;
  isCurrent: boolean;
  isFlyingTo: boolean;
  onPress: () => void;
};

export function PlanetCard({ planet, isCurrent, isFlyingTo, onPress }: Props) {
  const theme = useTheme();
  const icon = planet.type === 'station' ? '🛰' : '🌍';
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: planet.unlocked ? theme.backgroundElement : theme.background,
          borderColor: isCurrent ? theme.success : planet.unlocked ? theme.border : theme.backgroundSelected,
        },
      ]}
    >
      <ThemedText type="title" style={{ fontSize: 28, textAlign: 'center' }}>
        {planet.unlocked ? icon : '🔒'}
      </ThemedText>
      <ThemedText
        type="caption"
        style={{ fontWeight: '700', textAlign: 'center', color: theme.text }}
        numberOfLines={2}
      >
        {planet.name}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        ⛽ {planet.distance}
      </ThemedText>
      {isCurrent && (
        <ThemedText type="caption" style={{ color: theme.success, fontWeight: '700' }}>
          ТЫ ЗДЕСЬ
        </ThemedText>
      )}
      {isFlyingTo && (
        <ThemedText type="caption" style={{ color: theme.accent, fontWeight: '700' }}>
          ЦЕЛЬ
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 110,
    borderRadius: Radius.md,
    borderWidth: 2,
    padding: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
});