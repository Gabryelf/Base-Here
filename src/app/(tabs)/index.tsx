// src/app/(tabs)/index.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { CardTile } from '@/components/card-tile';
import { CardDetailsSheet } from '@/components/card-details-sheet';
import { InfoSheet } from '@/components/ui/info-sheet';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS, HERO_DEFS } from '@/game/starter-data';
import { HERO_UNLOCK_COUNT } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CardInstance } from '@/game/types';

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
  const [showInfo, setShowInfo] = useState(false);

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
    <ScreenShell onInfoPress={() => setShowInfo(true)}>
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab('collection')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'collection' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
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
            {
              backgroundColor: tab === 'hero' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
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
          {HERO_DEFS.map((def) => {
            const state = heroes.find((h) => h.heroId === def.id);
            const unlocked = state?.unlocked ?? false;
            const isActive = activeHeroId === def.id;
            const deck = decks.find((d) => d.heroId === def.id);
            const rarityCards = new Set(
              collection
                .map((c) => CARD_DEFS[c.defId])
                .filter((d) => d?.rarity === def.unlockRarity)
                .map((d) => d!.id),
            );
            const progress = Math.min(HERO_UNLOCK_COUNT, rarityCards.size);
            return (
              <Panel key={def.id} style={styles.heroPanel}>
                <View style={styles.heroHeader}>
                  <View style={{ flex: 1 }}>
                    <ThemedText key={`hero-name-${def.id}`} type="smallBold">
                      {def.name}
                      {isActive ? ' · активный' : ''}
                    </ThemedText>
                    <ThemedText
                      key={`hero-desc-${def.id}`}
                      type="caption"
                      themeColor="textSecondary"
                      numberOfLines={1}
                    >
                      {def.description}
                    </ThemedText>
                  </View>
                  {!unlocked && <ThemedText type="caption">🔒</ThemedText>}
                  {isActive && (
                    <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                      <ThemedText type="caption" style={{ color: theme.accentText, fontWeight: '700' }}>
                        В БОЙ
                      </ThemedText>
                    </View>
                  )}
                </View>
                {!unlocked && (
                  <ThemedText
                    key={`hero-progress-${def.id}-${progress}`}
                    type="caption"
                    themeColor="textSecondary"
                  >
                    Синергия ({def.unlockRarity}): {progress}/{HERO_UNLOCK_COUNT}
                  </ThemedText>
                )}
                {unlocked && (
                  <>
                    <ThemedText
                      key={`hero-passive-${def.id}`}
                      type="caption"
                      themeColor="textSecondary"
                    >
                      Пассивка:{' '}
                      {def.passive.type === 'none'
                        ? 'нет'
                        : def.passive.type === 'attack_bonus'
                          ? `+${def.passive.value} атаки`
                          : `+${def.passive.value} hp базы`}
                    </ThemedText>
                    {deck && (
                      <ThemedText
                        key={`hero-deck-${def.id}-${deck.cardInstanceIds.length}`}
                        type="caption"
                        themeColor="textSecondary"
                      >
                        Колода: {deck.cardInstanceIds.length}/30{' '}
                        {deck.cardInstanceIds.length < 10 ? '(не готова)' : '(готова)'}
                      </ThemedText>
                    )}
                    {!isActive && (
                      <Button
                        key={`hero-activate-${def.id}`}
                        label="Выбрать"
                        variant="secondary"
                        onPress={() => handleHeroPress(def.id)}
                      />
                    )}
                  </>
                )}
              </Panel>
            );
          })}
        </>
      )}

      <CardDetailsSheet
        visible={!!selectedCard}
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onUpgrade={canUpgradeSelected ? upgradeSelected : undefined}
        canUpgrade={canUpgradeSelected}
      />

      <InfoSheet visible={showInfo} title="Коллекция" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">
          Тап по карте — открыть увеличенную карту с описанием и триггерами.
        </ThemedText>
        <ThemedText type="small">
          За победы в боях карты получают ★. Улучшай их дублями за экипировку (✦).
        </ThemedText>
        <ThemedText type="small">
          Герои открываются синергией: 5 разных карт одной редкости.
        </ThemedText>
      </InfoSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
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
  heroPanel: {
    gap: Spacing.one,
    padding: Spacing.three,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
    borderRadius: 999,
  },
});