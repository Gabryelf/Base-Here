// src/components/battle/battle-result-overlay.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  winner: 'player' | 'enemy';
  rewards?: { credits: number; food: number; fuel: number; stars: number };
  onClose: () => void;
};

export function BattleResultOverlay({ winner, rewards, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: '#000000cc',
          justifyContent: 'center',
          alignItems: 'center',
          padding: Spacing.four,
          zIndex: 2000,
        },
      ]}
    >
      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: theme.background,
            borderColor: theme.border,
            paddingBottom: insets.bottom + Spacing.four,
          },
        ]}
      >
        <ThemedText
          key={`result-${winner}`}
          type="title"
          style={{ color: winner === 'player' ? theme.success : theme.danger }}
        >
          {winner === 'player' ? 'Победа!' : 'Поражение'}
        </ThemedText>
        {winner === 'player' && rewards && (
          <View style={{ gap: Spacing.one, alignItems: 'center' }}>
            <ThemedText key="res-credits" type="small">
              ◈ +{rewards.credits} кредитов
            </ThemedText>
            <ThemedText key="res-food" type="small">
              🍖 +{rewards.food} провизии
            </ThemedText>
            <ThemedText key="res-fuel" type="small">
              ⛽ +{rewards.fuel} топлива
            </ThemedText>
          </View>
        )}
        {winner === 'enemy' && (
          <ThemedText key="res-lose" type="small" themeColor="textSecondary">
            Ты потерял бой, но ничего не потеряно. Соберись и попробуй снова.
          </ThemedText>
        )}
        <Button label="В лобби" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  resultCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.five,
    alignItems: 'center',
    gap: Spacing.three,
  },
});