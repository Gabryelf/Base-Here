// src/app/(tabs)/shop.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { MarketTab } from '@/components/shop/market-tab';
import { BoostersTab } from '@/components/shop/boosters-tab';
import { ShipsTab } from '@/components/shop/ships-tab';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tab = 'market' | 'boosters' | 'ships';

export default function ShopScreen() {
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('market');

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'market', label: 'Рынок' },
    { id: 'boosters', label: 'Бустеры' },
    { id: 'ships', label: 'Корабли' },
  ];

  return (
    <ScreenShell title="Магазин">
      <View style={styles.tabsRow}>
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: active ? theme.accent : theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            >
              <ThemedText
                key={`tab-${t.id}-${active}`}
                type="smallBold"
                style={{ color: active ? theme.accentText : theme.text }}
              >
                {t.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {tab === 'market' && <MarketTab />}
      {tab === 'boosters' && <BoostersTab />}
      {tab === 'ships' && <ShipsTab />}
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
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});