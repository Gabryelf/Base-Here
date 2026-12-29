// src/app/(tabs)/map.tsx
import { Pressable, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { Spacing } from '@/constants/theme';

export default function MapScreen() {
  const planets = useProfileStore((s) => s.profile.planets);
  const currentId = useProfileStore((s) => s.profile.currentPlanetId);

  return (
    <ScreenShell title="Карта">
      <View style={{ gap: Spacing.three }}>
        {planets.map((p) => (
          <Pressable key={p.id}>
            <Panel>
              <ThemedText type="subtitle">
                {p.name} {p.id === currentId ? '· вы здесь' : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {p.unlocked ? p.description : '🔒 Не исследована'}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Топливо: {p.distance}
                {p.colonyOwned ? ` · Колония: +${p.colonyIncomePerHour} кр/ч` : ''}
                {p.botDefeated ? ' · Бот побеждён' : ''}
              </ThemedText>
            </Panel>
          </Pressable>
        ))}
      </View>
      <Panel>
        <ThemedText type="small" themeColor="textSecondary">
          В v0.0.3 здесь будет полёт на планету с расходом топлива и таймером.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}