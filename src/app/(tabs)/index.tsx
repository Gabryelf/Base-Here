// src/app/(tabs)/index.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { CardTile } from '@/components/card-tile';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS, HERO_DEFS } from '@/game/starter-data';
import { HERO_UNLOCK_COUNT, MAX_STARS } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const MAX_STARS_LOCAL = 5;

type SubTab = 'collection' | 'hero';

export default function CollectionScreen() {
  const theme = useTheme();
  const collection = useProfileStore((s) => s.profile.collection);
  const resources = useProfileStore((s) => s.profile.resources);
  const heroes = useProfileStore((s) => s.profile.heroes);
  const activeHeroId = useProfileStore((s) => s.profile.activeHeroId);
  const setActiveHero = useProfileStore((s) => s.setActiveHero);
  const decks = useProfileStore((s) => s.profile.decks);
  const createDeck = useProfileStore((s) => s.createDeck);

  const [tab, setTab] = useState<SubTab>('collection');
  const [message, setMessage] = useState<string | null>(null);

  const total = collection.reduce((sum, c) => sum + c.copies, 0);

  function upgrade(instanceId: string) {
    const inst = collection.find((c) => c.instanceId === instanceId);
    if (!inst) return;
    if (inst.copies < 2) return;
    if (resources.equipment < 1) return;
    if (inst.stars >= MAX_STARS_LOCAL) return;
    if (inst.stars === 0) return;
    useProfileStore.setState((state) => ({
      profile: {
        ...state.profile,
        resources: {
          ...state.profile.resources,
          equipment: state.profile.resources.equipment - 1,
        },
        collection: state.profile.collection.map((c) =>
          c.instanceId === instanceId
            ? { ...c, copies: c.copies - 1, stars: Math.min(MAX_STARS_LOCAL, c.stars + 1) }
            : c,
        ),
      },
    }));
  }

  function handleHeroPress(heroId: string) {
    const hero = heroes.find((h) => h.heroId === heroId);
    if (!hero) return;
    if (!hero.unlocked) {
      setMessage('Герой ещё не открыт. Собери 5 разных карт его редкости.');
      return;
    }
    // Проверить, есть ли колода у героя
    const deck = decks.find((d) => d.heroId === heroId);
    if (!deck) {
      // Создать колоду автоматически
      const id = createDeck(heroId);
      if (id) {
        setActiveHero(heroId);
        setMessage('Создана колода героя. Отредактируй её в разделе «Колоды».');
      } else {
        setMessage('Не удалось создать колоду.');
      }
      return;
    }
    // Уже есть колода — просто сделать активным
    setActiveHero(heroId);
    setMessage(`Активный герой: ${HERO_DEFS.find((h) => h.id === heroId)?.name ?? heroId}`);
  }

  return (
    <ScreenShell title="Коллекция">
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

      {message ? (
        <Panel>
          <ThemedText key={`msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      {tab === 'collection' && (
        <>
          <Panel>
            <ThemedText key="total" type="subtitle">
              Всего карт: {total}
            </ThemedText>
            <ThemedText key="hint" type="small" themeColor="textSecondary">
              За победы в боях карты получают ★. Улучшай их дублями за экипировку (✦).
            </ThemedText>
          </Panel>
          <View style={styles.grid}>
            {collection.map((c) => (
              <CardTile key={c.instanceId} card={c} />
            ))}
          </View>
          {collection.length === 0 && (
            <Panel>
              <ThemedText key="empty" type="small" themeColor="textSecondary">
                Коллекция пуста. Купи бустеры в магазине.
              </ThemedText>
            </Panel>
          )}
        </>
      )}

      {tab === 'hero' && (
        <>
          <Panel>
            <ThemedText key="hero-info" type="small" themeColor="textSecondary">
              Герой — капитан, чья колода идёт в бой. Каждый герой может создать только
              одну колоду. Открывается синергией: 5 разных карт одной редкости.
            </ThemedText>
          </Panel>
          {HERO_DEFS.map((def) => {
            const state = heroes.find((h) => h.heroId === def.id);
            const unlocked = state?.unlocked ?? false;
            const isActive = activeHeroId === def.id;
            const deck = decks.find((d) => d.heroId === def.id);
            const deckReady = deck ? deck.cardInstanceIds.length >= 10 : false;

            // Сколько уникальных карт нужной редкости у игрока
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
                    <ThemedText key={`hero-name-${def.id}`} type="subtitle">
                      {def.name}
                      {isActive ? ' · активный' : ''}
                    </ThemedText>
                    <ThemedText
                      key={`hero-desc-${def.id}`}
                      type="caption"
                      themeColor="textSecondary"
                    >
                      {def.description}
                    </ThemedText>
                  </View>
                  {!unlocked && (
                    <View style={[styles.lockBadge, { backgroundColor: theme.textSecondary }]}>
                      <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
                        🔒
                      </ThemedText>
                    </View>
                  )}
                  {isActive && (
                    <View style={[styles.lockBadge, { backgroundColor: theme.accent }]}>
                      <ThemedText
                        type="caption"
                        style={{ color: theme.accentText, fontWeight: '700' }}
                      >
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
                    Синергия ({def.unlockRarity}): {progress}/{HERO_UNLOCK_COUNT} разных карт
                  </ThemedText>
                )}

                {unlocked && (
                  <>
                    <ThemedText
                      key={`hero-passive-${def.id}`}
                      type="small"
                      themeColor="textSecondary"
                    >
                      Пассивка:{' '}
                      {def.passive.type === 'none'
                        ? 'нет'
                        : def.passive.type === 'attack_bonus'
                          ? `+${def.passive.value} атаки всем аватарам`
                          : `+${def.passive.value} hp каждой ячейке базы`}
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
                        key={`hero-activate-${def.id}-${deck ? 'has' : 'no'}`}
                        label={deck ? 'Сделать активным' : 'Создать колоду'}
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
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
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
    gap: Spacing.two,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lockBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
});