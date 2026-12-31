// src/components/ship/ship-details-sheet.tsx
import { Pressable, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { MAX_SHIP_LEVEL } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  shipId: string | null;
  onClose: () => void;
  onUpgrade: () => void;
};

export function ShipDetailsSheet({ visible, shipId, onClose, onUpgrade }: Props) {
  const theme = useTheme();
  const ships = useProfileStore((s) => s.profile.ships);
  const ship = shipId ? ships.find((s) => s.id === shipId) : null;
  if (!ship) return null;
  const atMax = ship.upgradeLevel >= MAX_SHIP_LEVEL;

  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={{ padding: Spacing.four, gap: Spacing.three }}>
        <ThemedText key={`det-title-${ship.id}`} type="subtitle">
          {ship.name}
        </ThemedText>

        <View style={{ gap: Spacing.two }}>
          <Row label="Расход топлива" value={`×${ship.fuelEfficiency.toFixed(2)}`} />
          <Row label="Бонус hp базы" value={`+${ship.baseBonusHp}`} />
          <Row label="Резерв колоды" value={`+${ship.deckReserve}`} />
          <Row label="Уровень апгрейда" value={`${ship.upgradeLevel}/${MAX_SHIP_LEVEL}`} />
        </View>

        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Pressable
            onPress={onClose}
            style={[
              styles.btn,
              { backgroundColor: theme.backgroundSelected, borderColor: theme.border, flex: 1 },
            ]}
          >
            <ThemedText key="det-close" type="smallBold">
              Закрыть
            </ThemedText>
          </Pressable>
          {!atMax && (
            <Pressable
              onPress={onUpgrade}
              style={[
                styles.btn,
                { backgroundColor: theme.accent, borderColor: theme.accent, flex: 1 },
              ]}
            >
              <ThemedText
                key="det-upgrade"
                type="smallBold"
                style={{ color: theme.accentText }}
              >
                Улучшить
              </ThemedText>
            </Pressable>
          )}
        </View>
      </View>
    </Sheet>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <ThemedText key={`lbl-${label}`} type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText key={`val-${label}-${value}`} type="smallBold">
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});