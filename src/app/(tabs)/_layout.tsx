// src/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from '@/components/themed-text';
import { getTabIcon } from '@/game/icon-config';

function TabIcon({
  focused,
  glyph,
  tabKey,
  label,
  color,
}: {
  focused: boolean;
  glyph: string;
  tabKey: string;
  label: string;
  color: string;
}) {
  const iconSource = getTabIcon(tabKey);
  return (
    <View style={styles.tabIconWrap}>
      <View style={[styles.tabIconImageWrap, { opacity: focused ? 1 : 0.55 }]}>
        {iconSource ? (
          <Image source={iconSource} style={{ width: 54, height: 54 }} contentFit="contain" />
        ) : (
          <ThemedText style={{ fontSize: 40 }}>{glyph}</ThemedText>
        )}
      </View>
      <ThemedText style={[styles.tabLabel, { color }]} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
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
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: '#0a1020',
          borderTopColor: '#1f2937',
          borderTopWidth: 1,
          height: 90,
          paddingTop: 8,
          paddingBottom: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Коллекция',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} glyph="🃏" tabKey="collection" label="Коллекция" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="build"
        options={{
          title: 'Строительство',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} glyph="🏗" tabKey="build" label="Строительство" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="fleet"
        options={{
          title: 'Флот',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} glyph="🚀" tabKey="fleet" label="Флот" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Карта',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} glyph="🗺" tabKey="map" label="Карта" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Магазин',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon focused={focused} glyph="🛒" tabKey="shop" label="Магазин" color={color} />
          ),
        }}
      />
      {/* Скрываем старый tab decks — файл decks.tsx остаётся, но не в табах */}
      <Tabs.Screen name="decks" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIconWrap: {
    width: 64,
    height: 74,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  tabIconImageWrap: {
    position: 'absolute',
    top: 0,
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 2,
  },
});