// src/app/(tabs)/decks.tsx
import { useRouter } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { HERO_DEFS } from '@/game/starter-data';
import { DECK_MAX_SIZE, DECK_SIZE, MAX_DECK_COUNT } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function confirmDelete(name: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`Удалить колоду «${name}»?`)) onYes();
    return;
  }
  Alert.alert('Удалить колоду?', `«${name}» будет удалена безвозвратно.`, [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: onYes },
  ]);
}

export default function DecksScreen() {
  const router = useRouter();
  const theme = useTheme();
  const decks = useProfileStore((s) => s.profile.decks);
  const activeId = useProfileStore((s) => s.profile.activeDeckId);
  const heroes = useProfileStore((s) => s.profile.heroes);
  const createDeck = useProfileStore((s) => s.createDeck);
  const deleteDeck = useProfileStore((s) => s.deleteDeck);
  const setActiveDeck = useProfileStore((s) => s.setActiveDeck);

  const canCreateMore = decks.length < MAX_DECK_COUNT;

  // Герои, у которых ещё нет колоды
  const availableHeroes = heroes
    .filter((h) => h.unlocked)
    .filter((h) => !decks.some((d) => d.heroId === h.heroId));

  return (
    <ScreenShell title="Колоды">
      {decks.length === 0 && (
        <Panel>
          <ThemedText key="no-decks" type="small" themeColor="textSecondary">
            У тебя пока нет колод. Создай первую — и соберём {DECK_SIZE}–{DECK_MAX_SIZE} карт из коллекции.
          </ThemedText>
        </Panel>
      )}

      {decks.map((d) => {
        const isActive = d.id === activeId;
        const size = d.cardInstanceIds.length;
        const ready = size >= DECK_SIZE && size <= DECK_MAX_SIZE;
        const heroDef = HERO_DEFS.find((h) => h.id === d.heroId);
        return (
          <Panel key={d.id} style={styles.deckPanel}>
            <View style={styles.deckHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText key={`name-${d.id}-${isActive}`} type="subtitle">
                  {d.name}
                  {isActive ? ' · активная' : ''}
                </ThemedText>
                <ThemedText
                  key={`hero-${d.id}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  Герой: {heroDef?.name ?? d.heroId}
                </ThemedText>
                <ThemedText
                  key={`count-${d.id}-${size}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  {size}/{DECK_MAX_SIZE} карт
                  {!ready ? ` · не готова (нужно ≥${DECK_SIZE})` : ready && !isActive ? ' · готова к бою' : ''}
                </ThemedText>
              </View>
              {isActive && (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <ThemedText
                    key={`active-badge-${d.id}`}
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                  >
                    В БОЙ
                  </ThemedText>
                </View>
              )}
            </View>

            <View style={styles.actions}>
              <Button
                label="Редактировать"
                variant="secondary"
                onPress={() => router.push({ pathname: '/deck-editor', params: { id: d.id } })}
                style={{ flex: 1 }}
              />
              {!isActive && ready && (
                <Button
                  key={`activate-${d.id}`}
                  label="Сделать активной"
                  onPress={() => setActiveDeck(d.id)}
                  style={{ flex: 1 }}
                />
              )}
            </View>

            <Pressable
              onPress={() => confirmDelete(d.name, () => deleteDeck(d.id))}
              style={styles.deleteBtn}
            >
              <ThemedText
                key={`del-${d.id}`}
                type="caption"
                style={{ color: theme.danger, fontWeight: '700' }}
              >
                Удалить колоду
              </ThemedText>
            </Pressable>
          </Panel>
        );
      })}

      {/* Кнопки создания колод по героям */}
      {canCreateMore && availableHeroes.length > 0 ? (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText key="create-title" type="smallBold">
            Создать колоду для героя:
          </ThemedText>
          {availableHeroes.map((h) => {
            const def = HERO_DEFS.find((d) => d.id === h.heroId);
            return (
              <Button
                key={`create-${h.heroId}`}
                label={`+ Колода ${def?.name ?? h.heroId}`}
                onPress={() => {
                  const id = createDeck(h.heroId);
                  if (id) router.push({ pathname: '/deck-editor', params: { id } });
                }}
              />
            );
          })}
        </Panel>
      ) : (
        <Panel>
          <ThemedText key="limit" type="caption" themeColor="textSecondary">
            {canCreateMore
              ? 'Нет доступных героев без колоды. Открой нового героя синергией.'
              : `Лимит колод (${MAX_DECK_COUNT}). Удали одну, чтобы создать другую.`}
          </ThemedText>
        </Panel>
      )}

      <Panel>
        <ThemedText key="rules" type="caption" themeColor="textSecondary">
          Правила: в колоде от {DECK_SIZE} до {DECK_MAX_SIZE} карт. Активной можно сделать
          колоду, где ≥ {DECK_SIZE} карт. Каждый герой — одна колода. Максимум {MAX_DECK_COUNT} колод.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  deckPanel: {
    gap: Spacing.three,
  },
  deckHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  deleteBtn: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.one,
  },
});