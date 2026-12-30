// src/app/(tabs)/map.tsx
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { PlanetDetails } from '@/components/map/planet-details';
import { useProfileStore } from '@/game/store';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Planet } from '@/game/types';

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function MapScreen() {
  const theme = useTheme();
  const planets = useProfileStore((s) => s.profile.planets);
  const currentId = useProfileStore((s) => s.profile.currentPlanetId);
  const activeFlight = useProfileStore((s) => s.profile.activeFlight);
  const completeFlightIfDue = useProfileStore((s) => s.completeFlightIfDue);
  const [selected, setSelected] = useState<Planet | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!activeFlight) return;
    const id = setInterval(() => {
      setNow(Date.now());
      completeFlightIfDue();
    }, 500);
    return () => clearInterval(id);
  }, [activeFlight, completeFlightIfDue]);

  return (
    <ScreenShell title="Карта">
      {activeFlight && (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText key="flight-title" type="subtitle">
            В полёте
          </ThemedText>
          <ThemedText key="flight-planet" type="small" themeColor="textSecondary">
            {planets.find((p) => p.id === activeFlight.planetId)?.name}
          </ThemedText>
          <View style={styles.progressRow}>
            <ThemedText key={`flight-time-${Math.floor((activeFlight.arrivesAt - now) / 1000)}`} type="smallBold">
              {formatDuration(activeFlight.arrivesAt - now)}
            </ThemedText>
            <ThemedText key="flight-until" type="caption" themeColor="textSecondary">
              до прибытия
            </ThemedText>
          </View>
        </Panel>
      )}
      <View style={{ gap: Spacing.three }}>
        {planets.map((p) => {
          const isCurrent = p.id === currentId;
          const isFlyingTo = activeFlight?.planetId === p.id;
          return (
            <Pressable key={p.id} onPress={() => setSelected(p)}>
              <Panel>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <ThemedText key={`p-name-${p.id}`} type="subtitle">
                      {p.name}
                      {isCurrent ? ' · вы здесь' : ''}
                      {isFlyingTo ? ' · в полёте' : ''}
                    </ThemedText>
                    <ThemedText key={`p-desc-${p.id}`} type="small" themeColor="textSecondary">
                      {p.unlocked
                        ? p.description
                        : `🔒 Не исследована · топливо: ${p.distance}`}
                    </ThemedText>
                    <ThemedText key={`p-colony-${p.id}`} type="caption" themeColor="textSecondary">
                      {p.colonyOwned
                        ? `🏛 Колония: +${p.colonyIncomePerHour} кр/ч`
                        : p.botDefeated
                          ? '· Бот побеждён'
                          : p.unlocked
                            ? '· Доступен бот'
                            : ''}
                    </ThemedText>
                  </View>
                  {p.unlocked ? (
                    <View style={[styles.badge, { backgroundColor: theme.success }]}>
                      <ThemedText
                        key={`p-open-${p.id}`}
                        type="caption"
                        style={{ color: '#fff', fontWeight: '700' }}
                      >
                        ОТКРЫТА
                      </ThemedText>
                    </View>
                  ) : (
                    <View style={[styles.badge, { backgroundColor: theme.textSecondary }]}>
                      <ThemedText
                        key={`p-locked-${p.id}`}
                        type="caption"
                        style={{ color: '#fff', fontWeight: '700' }}
                      >
                        🔒
                      </ThemedText>
                    </View>
                  )}
                </View>
              </Panel>
            </Pressable>
          );
        })}
      </View>
      <Panel>
        <ThemedText key="map-hint" type="small" themeColor="textSecondary">
          Нажми на планету, чтобы увидеть детали и полететь. Полёт тратит топливо
          и занимает время. После победы над ботом планета приносит доход.
        </ThemedText>
      </Panel>
      <Sheet visible={!!selected} onClose={() => setSelected(null)}>
        {selected && <PlanetDetails planet={selected} onClose={() => setSelected(null)} />}
      </Sheet>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
});