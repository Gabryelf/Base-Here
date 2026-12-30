// src/components/battle/battle-cast-overlay.tsx
import { Animated, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { CARD_DEFS } from '@/game/starter-data';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  defId: string;
  id: number;
};

export function BattleCastOverlay({ defId, id }: Props) {
  const theme = useTheme();
  const def = CARD_DEFS[defId];
  if (!def) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.castOverlay]}
    >
      <Animated.View
        style={[
          styles.castCard,
          {
            backgroundColor: theme.accent,
            borderColor: theme.accentText,
          },
        ]}
      >
        <ThemedText
          key={`cast-name-${id}`}
          type="subtitle"
          style={{ color: theme.accentText, fontWeight: '900' }}
        >
          {def.name}
        </ThemedText>
        <ThemedText key={`cast-stats-${id}`} type="small" style={{ color: theme.accentText }}>
          ⚔{def.attack} ♥{def.health}
        </ThemedText>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  castOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1500,
  },
  castCard: {
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
    transform: [{ scale: 1.4 }],
    opacity: 0.92,
  },
});