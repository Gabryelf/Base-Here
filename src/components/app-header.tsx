// src/components/app-header.tsx
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResourceBar } from '@/components/ui/resource-bar';
import { InfoButton } from '@/components/ui/info-button';
import { Spacing } from '@/constants/theme';

type Props = { onInfoPress?: () => void };

export function AppHeader({ onInfoPress }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <ResourceBar />
        </View>
        {onInfoPress && <InfoButton onPress={onInfoPress} size={24} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    backgroundColor: '#0a1020',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
    zIndex: 100,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});