// src/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { getTabIcon } from '@/game/icon-config';

function TabIcon({
  focused,
  glyph,
  tabKey,
}: {
  focused: boolean;
  glyph: string;
  tabKey: string;
}) {
  const iconSource = getTabIcon(tabKey);
  if (iconSource) {
    return (
      <Image
        source={iconSource}
        style={{ width: 22, height: 22, opacity: focused ? 1 : 0.5 }}
        contentFit="contain"
      />
    );
  }
  return <ThemedText style={{ fontSize: 18, opacity: focused ? 1 : 0.5 }}>{glyph}</ThemedText>;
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
          backgroundColor: '#0a1020',
          borderTopColor: '#1f2937',
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 9,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Коллекция',
          tabBarLabel: ({ focused, color }) => (
            <ThemedText
              style={{
                fontSize: 9,
                color,
                fontWeight: focused ? '700' : '500',
              }}
            >
              Коллекция
            </ThemedText>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} glyph="🃏" tabKey="collection" />
          ),
        }}
      />
      <Tabs.Screen
        name="decks"
        options={{
          title: 'Колоды',
          tabBarLabel: ({ focused, color }) => (
            <ThemedText
              style={{
                fontSize: 9,
                color,
                fontWeight: focused ? '700' : '500',
              }}
            >
              Колоды
            </ThemedText>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} glyph="📚" tabKey="decks" />
          ),
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: 'Флот',
          tabBarLabel: ({ focused, color }) => (
            <ThemedText
              style={{
                fontSize: 9,
                color,
                fontWeight: focused ? '700' : '500',
              }}
            >
              Флот
            </ThemedText>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} glyph="🚀" tabKey="fleet" />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Карта',
          tabBarLabel: ({ focused, color }) => (
            <ThemedText
              style={{
                fontSize: 9,
                color,
                fontWeight: focused ? '700' : '500',
              }}
            >
              Карта
            </ThemedText>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} glyph="🗺" tabKey="map" />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Магазин',
          tabBarLabel: ({ focused, color }) => (
            <ThemedText
              style={{
                fontSize: 9,
                color,
                fontWeight: focused ? '700' : '500',
              }}
            >
              Магазин
            </ThemedText>
          ),
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} glyph="🛒" tabKey="shop" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({});