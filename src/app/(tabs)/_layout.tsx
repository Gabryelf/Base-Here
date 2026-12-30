// src/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { useTheme } from '@/hooks/use-theme';

/** Иконка таба: пытается загрузить PNG, если нет — эмодзи */
function TabIcon({
  focused,
  glyph,
  source,
}: {
  focused: boolean;
  glyph: string;
  source: any;
}) {
  const tint = focused ? undefined : 'rgba(255,255,255,0.55)';
  return (
    <Image
      source={source}
      style={{
        width: 26,
        height: 26,
        opacity: focused ? 1 : 0.55,
      }}
      contentFit="contain"
      // Если файл не найден — expo-image покажет placeholder, но fallback мы не увидим.
      // Поэтому проще: если файл не найден, рендерим текстом.
    />
  );
}

/** Fallback-иконка на случай, если PNG не найден */
function FallbackIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  const { ThemedText } = require('@/components/themed-text');
  return (
    <ThemedText style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{glyph}</ThemedText>
  );
}

export default function TabsLayout() {
  const theme = useTheme();

  // Требуем иконки. Если файла нет — Metro упадёт с ошибкой.
  // Чтобы этого не было, оборачиваем require в try/catch через helper.
  let icons: Record<string, any> = {};
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    icons = {
      collection: require('@/../assets/icons/tabs/collection.png'),
      decks: require('@/../assets/icons/tabs/decks.png'),
      fleet: require('@/../assets/icons/tabs/fleet.png'),
      map: require('@/../assets/icons/tabs/map.png'),
      shop: require('@/../assets/icons/tabs/shop.png'),
    };
  } catch {
    icons = {};
  }

  const hasIcons = Object.keys(icons).length === 5;

  function makeIcon(glyph: string, key: string) {
    return ({ focused }: { focused: boolean }) =>
      hasIcons && icons[key] ? (
        <Image
          source={icons[key]}
          style={{ width: 26, height: 26, opacity: focused ? 1 : 0.55 }}
          contentFit="contain"
        />
      ) : (
        <FallbackIcon glyph={glyph} focused={focused} />
      );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.backgroundElement,
          borderTopColor: theme.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Коллекция',
          tabBarIcon: makeIcon('🃏', 'collection'),
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'Колоды',
          tabBarIcon: makeIcon('📚', 'decks'),
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: 'Флот',
          tabBarIcon: makeIcon('🚀', 'fleet'),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Карта',
          tabBarIcon: makeIcon('🗺', 'map'),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Магазин',
          tabBarIcon: makeIcon('🛒', 'shop'),
        }}
      />
    </Tabs>
  );
}