// src/components/shop/boosters-tab.tsx
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { BOOSTER_DEFS, CARD_DEFS } from '@/game/starter-data';
import { getBoosterIcon } from '@/game/icon-config';
import type { BoosterRarity } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BOOSTER_EMOJI: Record<string, string> = { common: '📦', rare: '💎', epic: '✨' };
const BOOSTER_COLOR: Record<string, string> = {
  common: '#94a3b8',
  rare: '#3b82f6',
  epic: '#a855f7',
};

export function BoostersTab() {
  const theme = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;
  const openBooster = useProfileStore((s) => s.openBooster);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [openedBooster, setOpenedBooster] = useState<{
    rarity: BoosterRarity;
    cards: string[];
    id: number;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const shift = useRef(new Animated.Value(0)).current;

  function animateShift(direction: number, onDone: () => void) {
    Animated.timing(shift, {
      toValue: direction * 120,
      duration: 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      onDone();
      shift.setValue(-direction * 120);
      Animated.timing(shift, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }

  function prev() {
    animateShift(-1, () => {
      setCurrentIdx((i) => (i - 1 + BOOSTER_DEFS.length) % BOOSTER_DEFS.length);
      setMessage(null);
    });
  }
  function next() {
    animateShift(1, () => {
      setCurrentIdx((i) => (i + 1) % BOOSTER_DEFS.length);
      setMessage(null);
    });
  }

  function buyBooster(id: BoosterRarity) {
    const res = openBooster(id);
    if (res.ok && res.cards) {
      setOpenedBooster({ rarity: id, cards: res.cards, id: Date.now() });
      setMessage(null);
    } else {
      setMessage(res.reason ?? 'Ошибка покупки');
    }
  }

  const current = BOOSTER_DEFS[currentIdx];
  const prevBooster = BOOSTER_DEFS[(currentIdx - 1 + BOOSTER_DEFS.length) % BOOSTER_DEFS.length];
  const nextBooster = BOOSTER_DEFS[(currentIdx + 1) % BOOSTER_DEFS.length];

  const canAfford = resources.credits >= current.price;
  const currentColor = BOOSTER_COLOR[current.id] ?? theme.accent;
  const currentIcon = getBoosterIcon(current.id);
  const prevIcon = getBoosterIcon(prevBooster.id);
  const nextIcon = getBoosterIcon(nextBooster.id);

  return (
    <>
      <Panel>
        <ThemedText key="boosters-title" type="smallBold">
          Бустеры
        </ThemedText>
        <ThemedText key="boosters-info" type="caption" themeColor="textSecondary">
          {current.description}
        </ThemedText>
      </Panel>

      {message ? (
        <Panel>
          <ThemedText key={`boosters-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      <View style={styles.carousel}>
        <Pressable
          onPress={prev}
          style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
        >
          <ThemedText type="subtitle">‹</ThemedText>
        </Pressable>

        <Animated.View style={[styles.cardsRow, { transform: [{ translateX: shift }] }]}>
          <View style={[styles.smallCard, { borderColor: BOOSTER_COLOR[prevBooster.id] ?? theme.border, opacity: 0.6 }]}>
            {prevIcon ? (
              <Image source={prevIcon} style={styles.smallIcon} contentFit="contain" />
            ) : (
              <ThemedText type="title" style={{ fontSize: 28 }}>
                {BOOSTER_EMOJI[prevBooster.id]}
              </ThemedText>
            )}
          </View>

          <View style={[styles.bigCard, { backgroundColor: currentColor + '22', borderColor: currentColor }]}>
            {currentIcon ? (
              <Image source={currentIcon} style={styles.bigIcon} contentFit="contain" />
            ) : (
              <ThemedText type="title" style={{ fontSize: 48 }}>
                {BOOSTER_EMOJI[current.id]}
              </ThemedText>
            )}
            <ThemedText type="caption" style={{ color: currentColor, fontWeight: '700' }}>
              {current.name}
            </ThemedText>
            <ThemedText type="smallBold" style={{ color: theme.text }}>
              ◈ {current.price}
            </ThemedText>
          </View>

          <View style={[styles.smallCard, { borderColor: BOOSTER_COLOR[nextBooster.id] ?? theme.border, opacity: 0.6 }]}>
            {nextIcon ? (
              <Image source={nextIcon} style={styles.smallIcon} contentFit="contain" />
            ) : (
              <ThemedText type="title" style={{ fontSize: 28 }}>
                {BOOSTER_EMOJI[nextBooster.id]}
              </ThemedText>
            )}
          </View>
        </Animated.View>

        <Pressable
          onPress={next}
          style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
        >
          <ThemedText type="subtitle">›</ThemedText>
        </Pressable>
      </View>

      <Button
        key={`b-buy-${current.id}-${canAfford ? 'on' : 'off'}`}
        label={canAfford ? `Открыть (◈ ${current.price})` : `Не хватает (нужно ${current.price})`}
        disabled={!canAfford}
        onPress={() => buyBooster(current.id)}
      />

      {openedBooster && (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText key={`opened-title-${openedBooster.id}`} type="smallBold">
            Открыт: {BOOSTER_DEFS.find((b) => b.id === openedBooster.rarity)?.name}
          </ThemedText>
          {openedBooster.cards.map((defId, i) => {
            const def = CARD_DEFS[defId];
            if (!def) return null;
            return (
              <Panel key={`${defId}-${i}-${openedBooster.id}`} style={styles.rewardRow}>
                <ThemedText type="caption" style={{ fontWeight: '700' }}>
                  {def.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  ⚔{def.attack} ♥{def.health}
                </ThemedText>
              </Panel>
            );
          })}
          <Button
            key={`close-booster-${openedBooster.id}`}
            label="Закрыть"
            variant="ghost"
            onPress={() => setOpenedBooster(null)}
          />
        </Panel>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  carousel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  arrowBtn: {
    width: 36,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  smallCard: {
    width: 60,
    height: 90,
    borderRadius: Radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallIcon: { width: 40, height: 40 },
  bigCard: {
    width: 150,
    height: 190,
    borderRadius: Radius.xl,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
  },
  bigIcon: { width: 80, height: 80 },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.one,
  },
});