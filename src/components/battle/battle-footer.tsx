// src/components/battle/battle-footer.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { BattleBaseBar } from './battle-base-bar';
import { BattleHand } from './battle-hand';
import type { CardInstance } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  hand: string[];
  collection: CardInstance[];
  selected: string | null;
  canCast: boolean;
  playerHp: number;
  playerMaxHp: number;
  base: number[];
  phase: 'player_turn' | 'enemy_turn' | 'finished';
  onCardPress: (id: string) => void;
};

export function BattleFooter({
  hand,
  collection,
  selected,
  canCast,
  playerHp,
  playerMaxHp,
  base,
  phase,
  onCardPress,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.footer,
        {
          paddingBottom: insets.bottom + Spacing.two,
          backgroundColor: theme.backgroundElement,
          borderTopColor: theme.border,
        },
      ]}
    >
      <View style={styles.footerInner}>
        <BattleHand
          hand={hand}
          collection={collection}
          selected={selected}
          canCast={canCast}
          onPress={onCardPress}
        />
        <View style={{ flex: 1 }}>
          <ThemedText key={`player-hp-${playerHp}`} type="caption" themeColor="textSecondary">
            База игрока: {playerHp}/{playerMaxHp}
          </ThemedText>
          <BattleBaseBar base={base} fill />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  footerInner: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: Spacing.two,
    gap: Spacing.two,
  },
});