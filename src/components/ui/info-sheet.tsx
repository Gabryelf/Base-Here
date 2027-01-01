// src/components/ui/info-sheet.tsx
import { ScrollView, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';

type Props = {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
};

export function InfoSheet({ visible, title, children, onClose }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={{ padding: Spacing.four, gap: Spacing.three }}>
        <ThemedText key={`info-title-${title}`} type="subtitle">
          {title}
        </ThemedText>
        <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: Spacing.two }}>
          {children}
        </ScrollView>
        <Button label="Понятно" onPress={onClose} />
      </View>
    </Sheet>
  );
}