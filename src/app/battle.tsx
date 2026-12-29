// src/app/battle.tsx
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';

export default function BattleScreen() {
  const router = useRouter();
  const theme = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Panel style={{ alignItems: 'center', gap: Spacing.three }}>
        <ThemedText type="title">Поле боя</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Здесь будет 3D-поле 5×5, базы, рука карт и пошаговая механика.{'\n'}
          Пока что это заглушка для проверки навигации.
        </ThemedText>
      </Panel>
      <Button label="Вернуться в лобби" onPress={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: Spacing.five,
    justifyContent: 'center',
    gap: Spacing.five,
  },
});