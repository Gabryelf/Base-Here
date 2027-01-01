// src/components/screen-shell.tsx
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/app-header';
import { Spacing } from '@/constants/theme';

type Props = {
  children: React.ReactNode;
  noScroll?: boolean;
  /** Колбэк для инфо-кнопки в хедере. Если задан — в хедере появится ⓘ */
  onInfoPress?: () => void;
};

export function ScreenShell({ children, noScroll, onInfoPress }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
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
  root: { flex: 1 },
  content: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
});