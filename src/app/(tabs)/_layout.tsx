// src/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';

/** Простая иконка-эмодзи для вкладки — потом заменим на SVG/PNG */
function TabIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  return (
    <ThemedText style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{glyph}</ThemedText>
  );
}

export default function TabsLayout() {
  const theme = useTheme();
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
          tabBarIcon: ({ focused }) => <TabIcon glyph="🃏" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'Колоды',
          tabBarIcon: ({ focused }) => <TabIcon glyph="📚" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: 'Флот',
          tabBarIcon: ({ focused }) => <TabIcon glyph="🚀" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Карта',
          tabBarIcon: ({ focused }) => <TabIcon glyph="🗺" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Магазин',
          tabBarIcon: ({ focused }) => <TabIcon glyph="🛒" focused={focused} />,
        }}
      />
    </Tabs>
  );
}