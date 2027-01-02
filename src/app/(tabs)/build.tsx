// src/app/(tabs)/build.tsx
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { InfoSheet } from '@/components/ui/info-sheet';
import { useProfileStore } from '@/game/store';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function BuildScreen() {
  const theme = useTheme();
  const planets = useProfileStore((s) => s.profile.planets);
  const currentPlanetId = useProfileStore((s) => s.profile.currentPlanetId);
  const [showInfo, setShowInfo] = useState(false);
  const current = planets.find((p) => p.id === currentPlanetId);

  return (
    <ScreenShell onInfoPress={() => setShowInfo(true)} tabKey="build">
      <Panel style={{ gap: Spacing.two }}>
        <ThemedText type="subtitle">Строительство</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {current ? `Колония: ${current.name}` : 'Колония не выбрана'}
        </ThemedText>
      </Panel>
      <Panel style={styles.stub}>
        <View style={styles.stubIcon}>
          <ThemedText type="title" style={{ fontSize: 64 }}>🏗</ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ textAlign: 'center' }}>
          Раздел в разработке
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          Здесь можно будет строить и улучшать постройки на текущей колонии.
          Появится в следующей версии.
        </ThemedText>
      </Panel>
      <InfoSheet visible={showInfo} title="Строительство" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">
          Строительство доступно для текущей колонии. Пока — заглушка, механику добавим в v0.2.7.
        </ThemedText>
      </InfoSheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  stub: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.six,
  },
  stubIcon: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
});