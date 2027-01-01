// src/app/(tabs)/index.tsx
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { CardTile } from '@/components/card-tile';
import { CardDetailsSheet } from '@/components/card-details-sheet';
import { HeroDetailsSheet } from '@/components/hero/hero-details-sheet';
import { InfoSheet } from '@/components/ui/info-sheet';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS, HERO_DEFS } from '@/game/starter-data';
import { getHeroIcon } from '@/game/icon-config';
import { HERO_UNLOCK_COUNT } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CardInstance, HeroDef } from '@/game/types';

type SubTab = 'collection' | 'hero';

export default function CollectionScreen() {
  const theme = useTheme();
  const collection = useProfileStore((s) => s.profile.collection);
  const resources = useProfileStore((s) => s.profile.resources);
  const heroes = useProfileStore((s) => s.profile.heroes);
  const activeHeroId = useProfileStore((s) => s.profile.activeHeroId);
  const setActiveHero = useProfileStore((s) => s.setActiveHero);
  const decks = useProfileStore((s) => s.profile.decks);
  const [tab, setTab] = useState<SubTab>('collection');
  const [selectedCard, setSelectedCard] = useState<CardInstance | null>(null);
  const [selectedHero, setSelectedHero] = useState<HeroDef | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const heroShift = useRef(new Animated.Value(0)).current;

  const visibleHeroes = HERO_DEFS.slice(
    Math.max(0, Math.min(heroIdx - 1, HERO_DEFS.length - 3)),
    Math.max(0, Math.min(heroIdx - 1, HERO_DEFS.length - 3)) + 3,
  );

  function animateHero(direction: number, onDone: () => void) {
    Animated.timing(heroShift, {
      toValue: direction * 120,
      duration: 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      onDone();
      heroShift.setValue(-direction * 120);
      Animated.timing(heroShift, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }

  function prevHero() {
    animateHero(-1, () => setHeroIdx((i) => (i - 1 + HERO_DEFS.length) % HERO_DEFS.length));
  }
  function nextHero() {
    animateHero(1, () => setHeroIdx((i) => (i + 1) % HERO_DEFS.length));
  }

  function handleHeroPress(heroId: string) {
    const hero = heroes.find((h) => h.heroId === heroId);
    if (!hero?.unlocked) return;
    setActiveHero(heroId);
  }

  function upgradeSelected() {
    if (!selectedCard) return;
    const inst = collection.find((c) => c.instanceId === selectedCard.instanceId);
    if (!inst) return;
    if (inst.copies < 2 || resources.equipment < 1 || inst.stars >= 5 || inst.stars === 0) return;
    useProfileStore.setState((state) => ({
      profile: {
        ...state.profile,
        resources: {
          ...state.profile.resources,
          equipment: state.profile.resources.equipment - 1,
        },
        collection: state.profile.collection.map((c) =>
          c.instanceId === selectedCard.instanceId
            ? { ...c, copies: c.copies - 1, stars: Math.min(5, c.stars + 1) }
            : c,
        ),
      },
    }));
    setSelectedCard({ ...selectedCard, copies: inst.copies - 1, stars: Math.min(5, inst.stars + 1) });
  }

  const selectedInst = selectedCard
    ? collection.find((c) => c.instanceId === selectedCard.instanceId)
    : null;
  const canUpgradeSelected =
    !!selectedInst &&
    selectedInst.copies >= 2 &&
    resources.equipment >= 1 &&
    selectedInst.stars > 0 &&
    selectedInst.stars < 5;

  return (
    <ScreenShell onInfoPress={() => setShowInfo(true)} tabKey="collection">
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab('collection')}
          style={[
            styles.tabBtn,
            { backgroundColor: tab === 'collection' ? theme.accent : theme.backgroundElement, borderColor: theme.border },
          ]}
        >
          <ThemedText
            key={`tab-coll-${tab}`}
            type="smallBold"
            style={{ color: tab === 'collection' ? theme.accentText : theme.text }}
          >
            Коллекция
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setTab('hero')}
          style={[
            styles.tabBtn,
            { backgroundColor: tab === 'hero' ? theme.accent : theme.backgroundElement, borderColor: theme.border },
          ]}
        >
          <ThemedText
            key={`tab-hero-${tab}`}
            type="smallBold"
            style={{ color: tab === 'hero' ? theme.accentText : theme.text }}
          >
            Герой
          </ThemedText>
        </Pressable>
      </View>

      {tab === 'collection' && (
        <View style={styles.grid}>
          {collection.map((c) => (
            <View key={c.instanceId} style={{ width: '23%' }}>
              <CardTile card={c} onPress={() => setSelectedCard(c)} />
            </View>
          ))}
        </View>
      )}

      {tab === 'hero' && (
        <>
          <Panel style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Герои</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {HERO_DEFS[heroIdx].name} · {HERO_DEFS[heroIdx].description}
            </ThemedText>
          </Panel>

          <View style={styles.carousel}>
            <Pressable
              onPress={prevHero}
              style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
            >
              <ThemedText type="subtitle">‹</ThemedText>
            </Pressable>

            <Animated.View style={[styles.cardsRow, { transform: [{ translateX: heroShift }] }]}>
              {visibleHeroes.map((def) => {
                const state = heroes.find((h) => h.heroId === def.id);
                const unlocked = state?.unlocked ?? false;
                const isActive = activeHeroId === def.id;
                const iconSource = getHeroIcon(def.id);
                return (
                  <Pressable
                    key={def.id}
                    onPress={() => setSelectedHero(def)}
                    style={[
                      styles.heroCard,
                      {
                        borderColor: isActive ? theme.accent : theme.border,
                        opacity: unlocked ? 1 : 0.4,
                      },
                    ]}
                  >
                    <View style={styles.heroIconWrap}>
                      {iconSource ? (
                        <Image
                          source={iconSource}
                          style={[styles.heroIcon, { opacity: unlocked ? 1 : 0.5 }]}
                          contentFit="contain"
                        />
                      ) : (
                        <ThemedText type="title" style={{ fontSize: 40, opacity: unlocked ? 1 : 0.5 }}>
                          {unlocked ? '👤' : '🔒'}
                        </ThemedText>
                      )}
                    </View>
                    <ThemedText type="caption" style={{ fontWeight: '700', textAlign: 'center' }} numberOfLines={1}>
                      {def.name}
                    </ThemedText>
                    {!unlocked && (
                      <ThemedText type="caption" style={{ fontSize: 9, color: theme.warning }}>
                        🔒
                      </ThemedText>
                    )}
                    {isActive && (
                      <View style={[styles.badgeActive, { backgroundColor: theme.accent }]}>
                        <ThemedText type="caption" style={{ fontSize: 8, color: theme.accentText, fontWeight: '700' }}>
                          В БОЙ
                        </ThemedText>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </Animated.View>

            <Pressable
              onPress={nextHero}
              style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}
            >
              <ThemedText type="subtitle">›</ThemedText>
            </Pressable>
          </View>
        </>
      )}

      <CardDetailsSheet
        visible={!!selectedCard}
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onUpgrade={canUpgradeSelected ? upgradeSelected : undefined}
        canUpgrade={canUpgradeSelected}
      />

      <HeroDetailsSheet
        visible={!!selectedHero}
        hero={selectedHero}
        onClose={() => setSelectedHero(null)}
        onActivate={(heroId) => {
          handleHeroPress(heroId);
          setSelectedHero(null);
        }}
      />

      <InfoSheet visible={showInfo} title="Коллекция" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">Тап по карте — открыть увеличенную карту.</ThemedText>
        <ThemedText type="small">Тап по герою — открыть описание, нанять (если открыт).</ThemedText>
        <ThemedText type="small">Герои открываются синергией: 5 разных карт одной редкости.</ThemedText>
      </InfoSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'space-between',
  },
  carousel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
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
  heroCard: {
    flex: 1,
    minHeight: 140,
    borderRadius: Radius.md,
    borderWidth: 2,
    padding: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    position: 'relative',
  },
  heroIconWrap: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIcon: { width: 60, height: 60 },
  badgeActive: {
    position: 'absolute',
    top: 2,
    right: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
  },
});