// src/components/battle/battle-cast-overlay.tsx
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/themed-text';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = { defId: string; id: number };

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

export function BattleCastOverlay({ defId, id }: Props) {
  const theme = useTheme();
  const def = CARD_DEFS[defId];
  const scale = useRef(new Animated.Value(0.2)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(40)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: false }),
      Animated.spring(scale, { toValue: 1.15, friction: 5, tension: 80, useNativeDriver: false }),
      Animated.timing(translateY, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(rotate, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
    ]).start();

    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 380, useNativeDriver: false }),
        Animated.timing(translateY, { toValue: -60, duration: 380, easing: Easing.in(Easing.cubic), useNativeDriver: false }),
        Animated.timing(scale, { toValue: 0.8, duration: 380, easing: Easing.in(Easing.cubic), useNativeDriver: false }),
      ]).start();
    }, 300);

    return () => clearTimeout(t);
  }, [id, opacity, scale, translateY, rotate]);

  if (!def) return null;
  const color = RARITY_COLOR[def.rarity] ?? theme.accent;
  const iconSource = getCardIcon(def.id);
  const rotation = rotate.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '0deg'] });

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.cardWrap,
          { opacity, transform: [{ scale }, { translateY }, { rotate: rotation }] },
        ]}
      >
        <View style={[styles.card, { backgroundColor: theme.backgroundElement, borderColor: color }]}>
          <View style={[styles.iconWrap, { backgroundColor: color + '22' }]}>
            {iconSource ? (
              <Image source={iconSource} style={styles.icon} contentFit="contain" />
            ) : (
              <ThemedText type="title" style={{ color }}>
                {def.name.charAt(0).toUpperCase()}
              </ThemedText>
            )}
          </View>
          <ThemedText type="smallBold" numberOfLines={1} style={{ color: theme.text }}>
            {def.name}
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <ThemedText type="caption" style={{ color: theme.danger, fontWeight: '700' }}>⚔{def.attack}</ThemedText>
            <ThemedText type="caption" style={{ color: theme.success, fontWeight: '700' }}>♥{def.health}</ThemedText>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1500,
  },
  cardWrap: { padding: 12, borderRadius: Radius.xl },
  card: {
    width: 140,
    height: 180,
    borderRadius: Radius.xl,
    borderWidth: 3,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconWrap: {
    width: 100,
    height: 100,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: '100%', height: '100%' },
});