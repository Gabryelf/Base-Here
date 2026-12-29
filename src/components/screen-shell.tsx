// src/components/screen-shell.tsx
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ResourceBar } from './ui/resource-bar';
import { ThemedText } from './themed-text';

type Props = {
  title: string;
  children: React.ReactNode;
  scroll?: boolean;
};

export function ScreenShell({ title, children, scroll = true }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const Header = (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.three }]}>
      <ThemedText type="title">{title}</ThemedText>
      <ResourceBar />
    </View>
  );

  if (!scroll) {
    return (
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        {Header}
        <View style={{ flex: 1, padding: Spacing.four }}>{children}</View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: Spacing.seven }}>
        {Header}
        <View style={{ padding: Spacing.four, gap: Spacing.four }}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
});