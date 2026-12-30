// src/app/(tabs)/fleet.tsx
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { shipUpgradeCost, useProfileStore } from '@/game/store';
import { MAX_SHIP_LEVEL } from '@/game/types';
import { Spacing } from '@/constants/theme';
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
  const [message, setMessage] = useState<string | null>(null);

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
          <ThemedText key={`flight-remaining-${Math.floor((activeFlight.arrivesAt - now) / 1000)}`} type="small" themeColor="textSecondary">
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
            <ThemedText key="flight-spent" type="caption" themeColor="textSecondary">
              Потрачено ⛽ {activeFlight.fuelSpent}. При отмене вернётся 50%.
            </ThemedText>
          </View>
          <Button
            key="cancel-flight"
            label="Отменить полёт"
            variant="secondary"
            onPress={() => cancelFlight()}
          />
        </Panel>
      )}

      {message ? (
        <Panel>
          <ThemedText key={`fleet-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      {ships.map((ship) => {
        const isActive = ship.id === activeShipId;
        const cost = shipUpgradeCost(ship.upgradeLevel);
        const atMax = ship.upgradeLevel >= MAX_SHIP_LEVEL;
        const canUpgrade = !atMax && resources.materials >= cost;
        return (
          <Panel key={ship.id} style={{ gap: Spacing.two }}>
            <View style={styles.shipHeader}>
              <ThemedText key={`ship-name-${ship.id}`} type="subtitle">
                {ship.name}
              </ThemedText>
              {isActive && (
                <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                  <ThemedText
                    key={`ship-active-${ship.id}`}
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                  >
                    АКТИВНЫЙ
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText
              key={`ship-fuel-${ship.id}-${ship.fuelEfficiency.toFixed(2)}`}
              type="small"
              themeColor="textSecondary"
            >
              Расход топлива: ×{ship.fuelEfficiency.toFixed(2)}
            </ThemedText>
            <ThemedText
              key={`ship-hp-${ship.id}-${ship.baseBonusHp}-${ship.deckReserve}`}
              type="small"
              themeColor="textSecondary"
            >
              Бонус HP базы: +{ship.baseBonusHp} · Резерв колоды: {ship.deckReserve}
            </ThemedText>
            <ThemedText
              key={`ship-level-${ship.id}-${ship.upgradeLevel}`}
              type="caption"
              themeColor="textSecondary"
            >
              Уровень апгрейда: {ship.upgradeLevel}/{MAX_SHIP_LEVEL}
            </ThemedText>

            {!isActive && !activeFlight && (
              <Button
                key={`set-active-${ship.id}`}
                label="Сделать активным"
                variant="secondary"
                onPress={() => setActiveShip(ship.id)}
              />
            )}
            {!isActive && activeFlight && (
              <ThemedText
                key={`flight-lock-${ship.id}`}
                type="caption"
                themeColor="textSecondary"
              >
                Нельзя менять корабль в полёте
              </ThemedText>
            )}

            {atMax ? (
              <ThemedText
                key={`max-level-${ship.id}`}
                type="caption"
                themeColor="textSecondary"
              >
                Максимальный уровень
              </ThemedText>
            ) : (
              <Button
                key={`upgrade-${ship.id}-${canUpgrade ? 'on' : 'off'}`}
                label={
                  canUpgrade
                    ? `Улучшить (⚙ ${cost})`
                    : `Улучшить (⚙ ${cost} — не хватает)`
                }
                disabled={!canUpgrade || !!activeFlight}
                onPress={() => {
                  const res = upgradeShip(ship.id);
                  if (res.ok) setMessage(`${ship.name}: апгрейд выполнен!`);
                  else setMessage(res.reason ?? 'Ошибка апгрейда');
                }}
              />
            )}
          </Panel>
        );
      })}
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