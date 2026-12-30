// src/app/(tabs)/shop.tsx
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS, makeId } from '@/game/starter-data';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function ShopScreen() {
  const theme = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;

  // Все карты, которые продаются (все, что есть в каталоге)
  const allCards = Object.values(CARD_DEFS);

  function buy(defId: string) {
    const def = CARD_DEFS[defId];
    if (!def) return;
    if (resources.credits < def.cost) return;
    useProfileStore.setState((state) => {
      const existing = state.profile.collection.find((c) => c.defId === defId);
      const collection = existing
        ? state.profile.collection.map((c) =>
            c.defId === defId ? { ...c, copies: c.copies + 1 } : c,
          )
        : [
            ...state.profile.collection,
            { instanceId: makeId('card'), defId, stars: 0, copies: 1 },
          ];
      return {
        profile: {
          ...state.profile,
          resources: {
            ...state.profile.resources,
            credits: state.profile.resources.credits - def.cost,
          },
          collection,
        },
      };
    });
  }

  return (
    <ScreenShell title="Магазин">
      <Panel>
        <ThemedText key="credits" type="subtitle">
          ◈ {resources.credits} кредитов
        </ThemedText>
        <ThemedText key="hint" type="small" themeColor="textSecondary">
          Покупай новые карты за кредиты. Дубли позволяют улучшать карты в «Коллекции».
        </ThemedText>
      </Panel>
      <View style={{ gap: Spacing.two }}>
        {allCards.map((def) => {
          const owned = profile.collection.find((c) => c.defId === def.id);
          const canAfford = resources.credits >= def.cost;
          return (
            <Panel key={def.id} style={styles.cardRow}>
              <View style={{ flex: 1 }}>
                <ThemedText key={`name-${def.id}`} type="smallBold">
                  {def.name}
                </ThemedText>
                <ThemedText
                  key={`stats-${def.id}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  ⚔ {def.attack} / ♥ {def.health} · {def.rarity}
                  {owned ? ` · в коллекции ×${owned.copies}` : ''}
                </ThemedText>
                <ThemedText
                  key={`desc-${def.id}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  {def.description}
                </ThemedText>
              </View>
              <Pressable
                onPress={() => buy(def.id)}
                disabled={!canAfford}
                style={[
                  styles.buyBtn,
                  {
                    backgroundColor: canAfford ? theme.accent : theme.backgroundSelected,
                    borderColor: theme.border,
                    opacity: canAfford ? 1 : 0.5,
                  },
                ]}
              >
                <ThemedText
                  key={`buy-${def.id}`}
                  type="caption"
                  style={{
                    color: canAfford ? theme.accentText : theme.textSecondary,
                    fontWeight: '700',
                  }}
                >
                  ◈ {def.cost}
                </ThemedText>
              </Pressable>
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
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  buyBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});