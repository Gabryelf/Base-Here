// src/components/ui/icon.tsx
import { Image } from 'expo-image';
import { Text } from 'react-native';
import { getUiIcon, UI_EMOJI } from '@/game/icon-config';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  size?: number;
  color?: string;
};

/**
 * Иконка: PNG из UI_ICONS (если пользователь положил), иначе — эмодзи-заглушка.
 */
export function Icon({ name, size = 16, color }: Props) {
  const theme = useTheme();
  const src = getUiIcon(name);
  if (src) {
    return <Image source={src} style={{ width: size, height: size }} contentFit="contain" />;
  }
  const emoji = UI_EMOJI[name] ?? '·';
  return (
    <Text style={{ fontSize: size * 0.9, color: color ?? theme.text, lineHeight: size + 4 }}>
      {emoji}
    </Text>
  );
}