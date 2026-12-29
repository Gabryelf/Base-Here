// src/components/resource-bar.tsx
import { StyleSheet, View } from 'react-native';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useResources } from '@/game/store';
import { ThemedText } from '../themed-text';

function Chip({ icon, value, color }: { icon: string; value: number; color: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}
    >
      <ThemedText style={{ color }} type="smallBold">
        {icon}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

export function ResourceBar() {
  const r = useResources();
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Chip icon="◈" value={r.credits} color={theme.warning} />
      <Chip icon="⛽" value={r.fuel} color={theme.accent} />
      <Chip icon="🍖" value={r.food} color={theme.success} />
      <Chip icon="⚙" value={r.materials} color={theme.textSecondary} />
      <Chip icon="✦" value={r.equipment} color={theme.danger} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
  },
});