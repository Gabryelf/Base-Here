// src/components/ui/sheet.tsx
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetProps = ViewProps & {
  visible: boolean;
  onClose?: () => void;
  /** Если true — карточка по центру, иначе выезжает снизу */
  centered?: boolean;
};

/**
 * Надёжная замена Modal для RN Web.
 * Рендерит оверлей абсолютно поверх всего, без portal-магии,
 * которая вызывает "removeChild" при закрытии на вебе.
 */
export function Sheet({ visible, onClose, centered, children, style, ...rest }: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!visible) return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: '#000000aa' }]}
      pointerEvents="auto"
    >
      <View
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