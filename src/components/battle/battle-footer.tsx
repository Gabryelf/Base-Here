// src/components/battle/battle-footer.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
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
  onEndTurn: () => void;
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
  onEndTurn,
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
      {/* Внутренний контейнер: ограничен 520px, центрирован, паддинги как у main */}
      <View style={styles.footerInner}>
        <BattleHand
          hand={hand}
          collection={collection}
          selected={selected}
          canCast={canCast}
          onPress={onCardPress}
        />
        <View style={styles.footerRow}>
          <View style={{ flex: 1 }}>
            <ThemedText
              key={`player-hp-${playerHp}`}
              type="caption"
              themeColor="textSecondary"
            >
              База игрока: {playerHp}/{playerMaxHp}
            </ThemedText>
            {/* fill: true — растягивается на ширину footerInner (520 − 2×8 = 504), совпадает с сеткой поля */}
            <BattleBaseBar base={base} fill />
          </View>
          <Button
            key={`end-turn-${phase}`}
            label={phase === 'player_turn' ? 'Закончить ход' : 'Ход врага…'}
            onPress={onEndTurn}
            disabled={phase !== 'player_turn'}
          />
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
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
});