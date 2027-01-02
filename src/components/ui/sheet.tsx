// src/components/ui/sheet.tsx
import { Pressable, ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from '@/components/ui/icon';

type SheetProps = ViewProps & {
  visible: boolean;
  onClose?: () => void;
  /** Скрыть верхнюю панель с кнопкой close (по умолчанию показывается) */
  hideClose?: boolean;
  /** Разрешить скролл контента (по умолчанию да) */
  scrollable?: boolean;
};

/**
 * Единое модальное окно для всей игры.
 *
 * Правила:
 * - Бэкдроп на весь экран (затемнённый), клик по нему закрывает.
 * - Карточка — 90% ширины, maxWidth 480, maxHeight 90%.
 * - Верхняя панель с кнопкой close (иконка close.png) — всегда, если не hideClose.
 * - Контент скроллится, если не помещается (стилизованный скролл, без индикатора).
 */
export function Sheet({
  visible,
  onClose,
  hideClose,
  scrollable = true,
  children,
  style,
  ...rest
}: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.backdrop]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View pointerEvents="box-none" style={styles.centerWrap}>
        <View
          pointerEvents="auto"
          style={[
            styles.card,
            {
              backgroundColor: theme.background,
              borderColor: theme.border,
              paddingBottom: insets.bottom + Spacing.two,
            },
            style,
          ]}
          {...rest}
        >
          {!hideClose && (
            <View
              style={[
                styles.topBar,
                { borderBottomColor: theme.border, backgroundColor: theme.backgroundElement },
              ]}
            >
              <View style={{ flex: 1 }} />
              <Pressable
                onPress={onClose}
                hitSlop={10}
                style={[
                  styles.closeBtn,
                  { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
                ]}
              >
                <Icon name="close" size={20} color={theme.text} />
              </Pressable>
            </View>
          )}
          {scrollable ? (
            <ScrollView
              style={{ flexGrow: 0 }}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.scrollContent}>{children}</View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: '#000000cc',
    zIndex: 1000,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  card: {
    width: '90%',
    maxWidth: 480,
    maxHeight: '90%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
});