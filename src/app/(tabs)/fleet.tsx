// src/app/(tabs)/fleet.tsx
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function FleetScreen() {
  const theme = useTheme();
  const ships = useProfileStore((s) => s.profile.ships);
  const activeShipId = useProfileStore((s) => s.profile.activeShipId);
  const activeFlight = useProfileStore((s) => s.profile.activeFlight);
  const planets = useProfileStore((s) => s.profile.planets);
  const setActiveShip = useProfileStore((s) => s.setActiveShip);
  const cancelFlight = useProfileStore((s) => s.cancelFlight);
  const completeFlightIfDue = useProfileStore((s) => s.completeFlightIfDue);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!activeFlight) return;
    const id = setInterval(() => {
      setNow(Date.now());
      completeFlightIfDue();
    }, 500);
    return () => clearInterval(id);
  }, [activeFlight, completeFlightIfDue]);

  const flyingTo = activeFlight
    ? planets.find((p) => p.id === activeFlight.planetId)
    : null;

  return (
    <ScreenShell title="Флот">
      {/* Активный полёт */}
      {activeFlight && flyingTo && (
        <Panel style={{ gap: Spacing.three }}>
          <ThemedText type="subtitle">Идёт полёт → {flyingTo.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Осталось: {formatDuration(activeFlight.arrivesAt - now)}
          </ThemedText>
          <View style={{ gap: Spacing.two }}>
            <ProgressBar
              progress={
                1 -
                Math.max(0, activeFlight.arrivesAt - now) /
                  Math.max(1, activeFlight.arrivesAt - activeFlight.startedAt)
              }
            />
            <ThemedText type="caption" themeColor="textSecondary">
              Потрачено ⛽ {activeFlight.fuelSpent}. При отмене вернётся 50%.
            </ThemedText>
          </View>
          <Button
            label="Отменить полёт"
            variant="secondary"
            onPress={() => cancelFlight()}
          />
        </Panel>
      )}

      {/* Список кораблей */}
      {ships.map((ship) => {
        const isActive = ship.id === activeShipId;
        return (
          <Panel key={ship.id} style={{ gap: Spacing.two }}>
            <View style={styles.shipHeader}>
              <ThemedText type="subtitle">{ship.name}</ThemedText>
              {isActive && (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <ThemedText
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                  >
                    АКТИВНЫЙ
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Расход топлива: ×{ship.fuelEfficiency.toFixed(2)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Бонус HP базы: +{ship.baseBonusHp} · Резерв колоды: {ship.deckReserve}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Уровень апгрейда: {ship.upgradeLevel}
            </ThemedText>
            {!isActive && !activeFlight && (
              <Button
                label="Сделать активным"
                variant="secondary"
                onPress={() => setActiveShip(ship.id)}
              />
            )}
            {!isActive && activeFlight && (
              <ThemedText type="caption" themeColor="textSecondary">
                Нельзя менять корабль в полёте
              </ThemedText>
            )}
          </Panel>
        );
      })}

      <Panel>
        <ThemedText type="small" themeColor="textSecondary">
          Апгрейд корабля за материалы появится в v0.0.7. Пока доступен один корабль.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}

function ProgressBar({ progress }: { progress: number }) {
  const theme = useTheme();
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={{
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.backgroundSelected,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          height: '100%',
          width: `${p * 100}%`,
          backgroundColor: theme.accent,
          borderRadius: 4,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
  },
});