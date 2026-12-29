// src/app/(tabs)/index.tsx
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import { Spacing } from '@/constants/theme';

export default function CollectionScreen() {
  const collection = useProfileStore((s) => s.profile.collection);
  const total = collection.reduce((sum, c) => sum + c.copies, 0);

  return (
    <ScreenShell title="Коллекция">
      <Panel>
        <ThemedText type="subtitle">Всего карт: {total}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Здесь будет просмотр коллекции, улучшение дублями и звёзды.
        </ThemedText>
      </Panel>

      <View style={{ gap: Spacing.two }}>
        {collection.map((c) => {
          const def = CARD_DEFS[c.defId];
          if (!def) return null;
          return (
            <Panel key={c.instanceId} style={styles.cardRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">{def.name}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {def.kind === 'avatar'
                    ? `⚔ ${def.attack} / ♥ ${def.health}`
                    : 'Событие'}{' '}
                  · {def.rarity}
                </ThemedText>
              </View>
              <ThemedText type="smallBold">
                ×{c.copies} {c.stars > 0 ? `· ★${c.stars}` : ''}
              </ThemedText>
            </Panel>
          );
        })}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
});