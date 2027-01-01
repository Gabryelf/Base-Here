// src/components/ui/info-button.tsx
import { Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onPress: () => void;
  size?: number;
};

export function InfoButton({ onPress, size = 18 }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.btn,
        { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
      ]}
      hitSlop={8}
    >
      <Icon name="info" size={size} color={theme.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});