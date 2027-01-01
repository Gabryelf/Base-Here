// src/app/(tabs)/decks.tsx
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { InfoSheet } from '@/components/ui/info-sheet';
import { useProfileStore } from '@/game/store';
import { HERO_DEFS } from '@/game/starter-data';
import { DECK_MAX_SIZE, DECK_SIZE } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function DecksScreen() {
  const router = useRouter();
  const theme = useTheme();
  const decks = useProfileStore((s) => s.profile.decks);
  const activeId = useProfileStore((s) => s.profile.activeDeckId);
  const setActiveDeck = useProfileStore((s) => s.setActiveDeck);
  const [showInfo, setShowInfo] = useState(false);

  return (
    <ScreenShell onInfoPress={() => setShowInfo(true)}>
      {decks.length === 0 && (
        <Panel>
          <ThemedText key="no-decks" type="small" themeColor="textSecondary">
            У тебя пока нет колод. Открой героя синергией — он получит свою колоду.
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
                <ThemedText key={`name-${d.id}-${isActive}`} type="smallBold">
                  {d.name}
                  {isActive ? ' · активная' : ''}
                </ThemedText>
                <ThemedText key={`hero-${d.id}`} type="caption" themeColor="textSecondary">
                  Герой: {heroDef?.name ?? d.heroId}
                </ThemedText>
                <ThemedText
                  key={`count-${d.id}-${size}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  {size}/{DECK_MAX_SIZE} карт
                  {!ready ? ` · нужно ≥${DECK_SIZE}` : ready && !isActive ? ' · готова' : ''}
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
          </Panel>
        );
      })}
      <InfoSheet visible={showInfo} title="Колоды" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">
          В колоде от {DECK_SIZE} до {DECK_MAX_SIZE} карт. Активной можно сделать колоду,
          где ≥ {DECK_SIZE} карт.
        </ThemedText>
        <ThemedText type="small">
          У каждого героя — своя колода (создаётся автоматически при открытии героя).
        </ThemedText>
        <ThemedText type="small">«Редактировать» — изменить состав колоды.</ThemedText>
      </InfoSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  deckPanel: {
    gap: Spacing.two,
  },
  deckHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
    borderRadius: 999,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});