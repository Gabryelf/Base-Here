// src/app/(tabs)/shop.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { MarketTab } from '@/components/shop/market-tab';
import { BoostersTab } from '@/components/shop/boosters-tab';
import { ShipsTab } from '@/components/shop/ships-tab';
import { InfoSheet } from '@/components/ui/info-sheet';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tab = 'market' | 'boosters' | 'ships';

const INFO_BY_TAB: Record<Tab, { title: string; lines: string[] }> = {
  market: {
    title: 'Рынок',
    lines: [
      'Обмен ресурсов. Курс: 1 ресурс → 0.5 кредита (базово).',
      'Скидка +5% за каждую станцию.',
    ],
  },
  boosters: {
    title: 'Бустеры',
    lines: [
      'Паки карт. Чем реже бустер — тем больше шанс на редкие карты.',
      'Обычный (100 кр, 3 карты), Редкий (250 кр, 4 карты), Эпический (600 кр, 5 карт).',
      'Листай стрелками ‹ ›, «Открыть» — купить и открыть.',
    ],
  },
  ships: {
    title: 'Корабли',
    lines: ['Покупка кораблей за кредиты.', 'Уже купленные не показываются.'],
  },
};

export default function ShopScreen() {
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('market');
  const [showInfo, setShowInfo] = useState(false);

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'market', label: 'Рынок' },
    { id: 'boosters', label: 'Бустеры' },
    { id: 'ships', label: 'Корабли' },
  ];

  return (
    <ScreenShell onInfoPress={() => setShowInfo(true)} tabKey="shop">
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

      <InfoSheet visible={showInfo} title={INFO_BY_TAB[tab].title} onClose={() => setShowInfo(false)}>
        {INFO_BY_TAB[tab].lines.map((line, i) => (
          <ThemedText key={`info-${tab}-${i}`} type="small">
            {line}
          </ThemedText>
        ))}
      </InfoSheet>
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
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});