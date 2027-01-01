// src/components/ui/icon.tsx
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { getUiIcon, UI_EMOJI } from '@/game/icon-config';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  size?: number;
  color?: string;
};

/**
 * Иконка: если PNG в реестре — рендерит, иначе — эмодзи-заглушку.
 */
export function Icon({ name, size = 16, color }: Props) {
  const theme = useTheme();
  const src = getUiIcon(name);
  if (src) {
    return <Image source={src} style={{ width: size, height: size }} contentFit="contain" />;
  }
  const emoji = UI_EMOJI[name] ?? '·';
  return (
    <Text style={{ fontSize: size, color: color ?? theme.text, lineHeight: size + 2 }}>
      {emoji}
    </Text>
  );
}