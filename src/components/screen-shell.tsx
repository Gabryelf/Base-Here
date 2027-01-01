// src/components/screen-shell.tsx
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/app-header';
import { getTabBackground } from '@/game/icon-config';
import { Spacing } from '@/constants/theme';

type Props = {
  children: React.ReactNode;
  noScroll?: boolean;
  onInfoPress?: () => void;
  /** Ключ фона вкладки (collection, decks, fleet, map, shop) */
  tabKey?: string;
};

export function ScreenShell({ children, noScroll, onInfoPress, tabKey }: Props) {
  const insets = useSafeAreaInsets();
  const bg = tabKey ? getTabBackground(tabKey) : null;
  return (
    <View style={styles.root}>
      {bg ? (
        <Image source={bg} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0a1020' }]} />
      )}
      {/* Тёмная вуаль для читаемости контента поверх фона */}
      {bg ? <View style={[StyleSheet.absoluteFill, { backgroundColor: '#00000088' }]} /> : null}

      <AppHeader onInfoPress={onInfoPress} />
      {noScroll ? (
        <View style={[styles.content, { paddingBottom: insets.bottom }]}>{children}</View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a1020' },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
});