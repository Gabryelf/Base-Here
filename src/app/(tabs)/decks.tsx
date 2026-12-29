// src/app/(tabs)/decks.tsx
import { useRouter } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DECK_SIZE, MAX_DECK_COUNT } from '@/game/types';

function confirmDelete(name: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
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
  const createDeck = useProfileStore((s) => s.createDeck);
  const deleteDeck = useProfileStore((s) => s.deleteDeck);
  const setActiveDeck = useProfileStore((s) => s.setActiveDeck);

  const canCreate = decks.length < MAX_DECK_COUNT;

  return (
    <ScreenShell title="Колоды">
      {decks.length === 0 && (
        <Panel>
          <ThemedText type="small" themeColor="textSecondary">
            У тебя пока нет колод. Создай первую — и соберём 10 карт из коллекции.
          </ThemedText>
        </Panel>
      )}

      {decks.map((d) => {
        const isActive = d.id === activeId;
        const ready = d.cardInstanceIds.length === DECK_SIZE;
        return (
          <Panel key={d.id} style={styles.deckPanel}>
            <View style={styles.deckHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText type="subtitle">
                  {d.name}
                  {isActive ? ' · активная' : ''}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {d.cardInstanceIds.length}/{DECK_SIZE} карт
                  {!ready ? ' · не готова' : ready && !isActive ? ' · готова к бою' : ''}
                </ThemedText>
              </View>
              {isActive && (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <ThemedText type="caption" style={{ color: theme.accentText, fontWeight: '700' }}>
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
              <ThemedText type="caption" style={{ color: theme.danger, fontWeight: '700' }}>
                Удалить колоду
              </ThemedText>
            </Pressable>
          </Panel>
        );
      })}

      <Button
        label={canCreate ? '+ Новая колода' : `Лимит колод (${MAX_DECK_COUNT})`}
        disabled={!canCreate}
        onPress={() => {
          const id = createDeck();
          if (id) router.push({ pathname: '/deck-editor', params: { id } });
        }}
      />

      <Panel>
        <ThemedText type="caption" themeColor="textSecondary">
          Правила: колода — ровно {DECK_SIZE} карт. Активной можно сделать только готовую
          колоду. Максимум {MAX_DECK_COUNT} колод.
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