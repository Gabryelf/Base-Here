// src/components/ui/resource-bar.tsx
import { StyleSheet, View } from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useResources } from '@/game/store';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';

function Chip({ icon, value, color }: { icon: string; value: number; color: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}
    >
      <Icon name={icon} size={28} color={color} />
      <ThemedText type="smallBold" style={{ fontWeight: '700' }}>
        {value}
      </ThemedText>
    </View>
  );
}

export function ResourceBar() {
  const r = useResources();
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Chip icon="credits" value={r.credits} color={theme.warning} />
      <Chip icon="fuel" value={r.fuel} color={theme.accent} />
      <Chip icon="food" value={r.food} color={theme.success} />
      <Chip icon="materials" value={r.materials} color={theme.textSecondary} />
      <Chip icon="equipment" value={r.equipment} color={theme.danger} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.one,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
});