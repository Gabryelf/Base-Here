// src/app/(tabs)/fleet.tsx
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore, shipUpgradeCost } from '@/game/store';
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
  const resources = useProfileStore((s) => s.profile.resources);
  const setActiveShip = useProfileStore((s) => s.setActiveShip);
  const upgradeShip = useProfileStore((s) => s.upgradeShip);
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
      {activeFlight && flyingTo && (
        <Panel style={{ gap: Spacing.three }}>
          <ThemedText key="flight-title" type="subtitle">
            Идёт полёт → {flyingTo.name}
          </ThemedText>
          <ThemedText key="flight-timer" type="small" themeColor="textSecondary">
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
            <ThemedText key="flight-info" type="caption" themeColor="textSecondary">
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

      {ships.map((ship) => {
        const isActive = ship.id === activeShipId;
        const cost = shipUpgradeCost(ship.upgradeLevel);
        const canUpgrade = resources.materials >= cost;
        return (
          <Panel key={ship.id} style={{ gap: Spacing.two }}>
            <View style={styles.shipHeader}>
              <ThemedText key={`ship-${ship.id}`} type="subtitle">
                {ship.name}
              </ThemedText>
              {isActive && (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <ThemedText
                    key={`active-${ship.id}`}
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                  >
                    АКТИВНЫЙ
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText key={`fuel-${ship.id}`} type="small" themeColor="textSecondary">
              Расход топлива: ×{ship.fuelEfficiency.toFixed(2)}
            </ThemedText>
            <ThemedText key={`hp-${ship.id}`} type="small" themeColor="textSecondary">
              Бонус HP базы: +{ship.baseBonusHp} · Резерв колоды: {ship.deckReserve}
            </ThemedText>
            <ThemedText key={`lvl-${ship.id}`} type="caption" themeColor="textSecondary">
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
              <ThemedText key={`no-change-${ship.id}`} type="caption" themeColor="textSecondary">
                Нельзя менять корабль в полёте
              </ThemedText>
            )}
            <View style={{ flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.two }}>
              <Button
                label={canUpgrade ? `Улучшить ⚙${cost}` : `Нужно ⚙${cost}`}
                variant={canUpgrade ? 'primary' : 'ghost'}
                disabled={!canUpgrade}
                onPress={() => upgradeShip(ship.id)}
                style={{ flex: 1 }}
              />
            </View>
            <ThemedText key={`upgrade-desc-${ship.id}`} type="caption" themeColor="textSecondary">
              Апгрейд: +1 HP базы, +2 к резерву колоды, +1 к уровню.
            </ThemedText>
          </Panel>
        );
      })}

      <Panel>
        <ThemedText key="materials-note" type="small" themeColor="textSecondary">
          Материалы (⚙): сейчас {resources.materials}. Их дают за победы в бою.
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