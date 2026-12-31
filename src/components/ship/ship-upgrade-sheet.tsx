// src/components/ship/ship-upgrade-sheet.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { shipUpgradeCost, useProfileStore } from '@/game/store';
import { MAX_SHIP_LEVEL } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  shipId: string | null;
  onClose: () => void;
  onUpgraded?: () => void;
};

export function ShipUpgradeSheet({ visible, shipId, onClose, onUpgraded }: Props) {
  const theme = useTheme();
  const ships = useProfileStore((s) => s.profile.ships);
  const resources = useProfileStore((s) => s.profile.resources);
  const upgradeShip = useProfileStore((s) => s.upgradeShip);

  const ship = shipId ? ships.find((s) => s.id === shipId) : null;
  if (!ship) return null;

  const atMax = ship.upgradeLevel >= MAX_SHIP_LEVEL;
  const cost = shipUpgradeCost(ship.upgradeLevel);
  const canAfford = resources.materials >= cost;

  function confirm() {
    const res = upgradeShip(ship!.id);
    if (res.ok) {
      onUpgraded?.();
      onClose();
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={{ padding: Spacing.four, gap: Spacing.three }}>
        <ThemedText key={`upg-title-${ship.id}`} type="subtitle">
          Улучшение: {ship.name}
        </ThemedText>

        {atMax ? (
          <ThemedText key="upg-max" type="small" themeColor="textSecondary">
            Корабль максимального уровня.
          </ThemedText>
        ) : (
          <>
            <View style={{ gap: Spacing.one }}>
              <ThemedText key={`upg-level-${ship.upgradeLevel}`} type="smallBold">
                Уровень {ship.upgradeLevel} → {ship.upgradeLevel + 1}
              </ThemedText>
              <ThemedText key="upg-bonus-1" type="small" themeColor="textSecondary">
                +2 hp базы
              </ThemedText>
              <ThemedText key="upg-bonus-2" type="small" themeColor="textSecondary">
                −0.1 к расходу топлива
              </ThemedText>
              <ThemedText key="upg-bonus-3" type="small" themeColor="textSecondary">
                +2 к резерву колоды
              </ThemedText>
            </View>

            <View
              style={[
                styles.costBox,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}
            >
              <ThemedText key={`cost-need-${cost}`} type="small">
                Стоимость: ⚙ {cost}
              </ThemedText>
              <ThemedText
                key={`cost-have-${resources.materials}`}
                type="small"
                style={{ color: canAfford ? theme.success : theme.danger }}
              >
                У тебя: ⚙ {resources.materials}
              </ThemedText>
            </View>

            <View style={{ flexDirection: 'row', gap: Spacing.two }}>
              <Button
                key="upg-cancel"
                label="Отмена"
                variant="ghost"
                onPress={onClose}
                style={{ flex: 1 }}
              />
              <Button
                key={`upg-confirm-${canAfford ? 'on' : 'off'}`}
                label={canAfford ? 'Подтвердить' : 'Не хватает материалов'}
                disabled={!canAfford}
                onPress={confirm}
                style={{ flex: 1 }}
              />
            </View>
          </>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  costBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.one,
  },
});