// src/components/ui/sheet.tsx
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetProps = ViewProps & {
  visible: boolean;
  onClose?: () => void;
  centered?: boolean;
};

export function Sheet({ visible, onClose, centered, children, style, ...rest }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: '#000000aa' }]}>
      {/* Клик по фону закрывает */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
      {/* Контент — поверх. Не перехватывает клик на фон */}
      <View
        pointerEvents="box-none"
        style={
          centered
            ? styles.center
            : {
                flex: 1,
                justifyContent: 'flex-end',
              }
        }
      >
        <View
          pointerEvents="auto"
          style={[
            styles.card,
            centered ? styles.centerCard : { width: '100%', paddingBottom: insets.bottom },
            { backgroundColor: theme.background, borderColor: theme.border },
            style,
          ]}
          {...rest}
        >
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    justifyContent: 'center',
    zIndex: 1000,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  centerCard: {
    width: '100%',
    maxWidth: 480,
  },
});