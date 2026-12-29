// src/app/(tabs)/index.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const MAX_STARS = 5;

export default function CollectionScreen() {
  const collection = useProfileStore((s) => s.profile.collection);
  const resources = useProfileStore((s) => s.profile.resources);
  const theme = useTheme();
  const total = collection.reduce((sum, c) => sum + c.copies, 0);

  function upgrade(instanceId: string) {
    const inst = collection.find((c) => c.instanceId === instanceId);
    if (!inst) return;
    if (inst.copies < 2) return;
    if (resources.equipment < 1) return;
    if (inst.stars >= MAX_STARS) return;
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
            ? { ...c, copies: c.copies - 1, stars: Math.min(MAX_STARS, c.stars + 1) }
            : c,
        ),
      },
    }));
  }

  return (
    <ScreenShell title="Коллекция">
      <Panel>
        <ThemedText key="total" type="subtitle">
          Всего карт: {total}
        </ThemedText>
        <ThemedText key="hint" type="small" themeColor="textSecondary">
          За победы в боях карты получают ★. Улучшай их дублями за экипировку (✦).
        </ThemedText>
      </Panel>
      <View style={{ gap: Spacing.two }}>
        {collection.map((c) => {
          const def = CARD_DEFS[c.defId];
          if (!def) return null;
          const canUpgrade =
            c.copies >= 2 && resources.equipment >= 1 && c.stars > 0 && c.stars < MAX_STARS;
          const reason = !canUpgrade
            ? c.copies < 2
              ? 'нужен дубль'
              : c.stars === 0
                ? 'нужны звёзды'
                : c.stars >= MAX_STARS
                  ? 'максимум'
                  : 'нужна экипировка'
            : null;
          return (
            <Panel key={c.instanceId} style={styles.cardRow}>
              <View style={{ flex: 1 }}>
                <ThemedText key={`name-${c.instanceId}`} type="smallBold">
                  {def.name}
                </ThemedText>
                <ThemedText
                  key={`stats-${c.instanceId}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  {def.kind === 'avatar'
                    ? `⚔ ${def.attack} / ♥ ${def.health}`
                    : 'Событие'}{' '}
                  · {def.rarity}
                </ThemedText>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <ThemedText key={`copies-${c.instanceId}`} type="smallBold">
                  ×{c.copies} {c.stars > 0 ? `· ★${c.stars}` : ''}
                </ThemedText>
                {canUpgrade ? (
                  <Pressable
                    onPress={() => upgrade(c.instanceId)}
                    style={[
                      styles.upgradeBtn,
                      { backgroundColor: theme.accent, borderColor: theme.accent },
                    ]}
                  >
                    <ThemedText
                      key={`upg-${c.instanceId}`}
                      type="caption"
                      style={{ color: theme.accentText, fontWeight: '700' }}
                    >
                      Улучшить ✦1
                    </ThemedText>
                  </Pressable>
                ) : (
                  <ThemedText
                    key={`reason-${c.instanceId}`}
                    type="caption"
                    themeColor="textSecondary"
                  >
                    {reason}
                  </ThemedText>
                )}
              </View>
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
  upgradeBtn: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
});