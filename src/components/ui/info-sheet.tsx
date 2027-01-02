// src/components/ui/info-sheet.tsx
import { View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type Props = {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
};

export function InfoSheet({ visible, title, children, onClose }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ gap: Spacing.two }}>
        <ThemedText key={`info-title-${title}`} type="subtitle">
          {title}
        </ThemedText>
        {children}
      </View>
    </Sheet>
  );
}