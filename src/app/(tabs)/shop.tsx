// src/app/(tabs)/shop.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { MarketTab } from '@/components/shop/market-tab';
import { BoostersTab } from '@/components/shop/boosters-tab';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tab = 'market' | 'boosters';

export default function ShopScreen() {
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('market');

  return (
    <ScreenShell title="Магазин">
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab('market')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'market' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <ThemedText
            key={`tab-market-${tab}`}
            type="smallBold"
            style={{ color: tab === 'market' ? theme.accentText : theme.text }}
          >
            Рынок
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setTab('boosters')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'boosters' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <ThemedText
            key={`tab-boosters-${tab}`}
            type="smallBold"
            style={{ color: tab === 'boosters' ? theme.accentText : theme.text }}
          >
            Бустеры
          </ThemedText>
        </Pressable>
      </View>
      {tab === 'market' && <MarketTab />}
      {tab === 'boosters' && <BoostersTab />}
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
});