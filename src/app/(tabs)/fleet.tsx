// src/app/(tabs)/fleet.tsx
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { ShipPreview3D } from '@/components/ship-preview-3d';
import { ShipUpgradeSheet } from '@/components/ship/ship-upgrade-sheet';
import { ShipDetailsSheet } from '@/components/ship/ship-details-sheet';
import { InfoSheet } from '@/components/ui/info-sheet';
import { shipUpgradeCost, useProfileStore } from '@/game/store';
import { MAX_SHIP_LEVEL } from '@/game/types';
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
  const cancelFlight = useProfileStore((s) => s.cancelFlight);
  const completeFlightIfDue = useProfileStore((s) => s.completeFlightIfDue);

  const [now, setNow] = useState(Date.now());
  const [message, setMessage] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    if (!activeFlight) return;
    const id = setInterval(() => {
      setNow(Date.now());
      completeFlightIfDue();
    }, 500);
    return () => clearInterval(id);
  }, [activeFlight, completeFlightIfDue]);

  useEffect(() => {
    if (currentIdx >= ships.length) setCurrentIdx(Math.max(0, ships.length - 1));
  }, [ships.length, currentIdx]);

  const flyingTo = activeFlight
    ? planets.find((p) => p.id === activeFlight.planetId)
    : null;

  if (ships.length === 0) {
    return (
      <ScreenShell onInfoPress={() => setShowInfo(true)}>
        <Panel>
          <ThemedText key="no-ships" type="small" themeColor="textSecondary">
            У тебя нет кораблей.
          </ThemedText>
        </Panel>
      </ScreenShell>
    );
  }

  const ship = ships[Math.min(currentIdx, ships.length - 1)];
  const isActive = ship.id === activeShipId;
  const atMax = ship.upgradeLevel >= MAX_SHIP_LEVEL;
  const cost = shipUpgradeCost(ship.upgradeLevel);
  const canAfford = resources.materials >= cost;
  const progress = ship.upgradeLevel / MAX_SHIP_LEVEL;

  function prevShip() {
    setCurrentIdx((i) => (i - 1 + ships.length) % ships.length);
  }
  function nextShip() {
    setCurrentIdx((i) => (i + 1) % ships.length);
  }

  return (
    <ScreenShell onInfoPress={() => setShowInfo(true)}>
      {activeFlight && flyingTo && (
        <Panel style={{ gap: Spacing.three }}>
          <ThemedText key="flight-title" type="subtitle">
            Идёт полёт → {flyingTo.name}
          </ThemedText>
          <ThemedText
            key={`flight-remaining-${Math.floor((activeFlight.arrivesAt - now) / 1000)}`}
            type="small"
            themeColor="textSecondary"
          >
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

      {/* 3D-сцена — фиксированная высота 300, без бейджа внутри */}
      <Panel style={styles.scenePanel}>
        <View style={styles.sceneBox}>
          <ShipPreview3D
            key={`ship-${ship.id}-${ship.upgradeLevel}`}
            shipId={ship.id}
            level={ship.upgradeLevel}
            size={280}
          />
        </View>
        <ThemedText key={`ship-name-${ship.id}`} type="smallBold" numberOfLines={1}>
          {ship.name}
        </ThemedText>
      </Panel>

      {/* Кнопки листания + бейдж «АКТИВНЫЙ» в фиксированной строке */}
      <View style={styles.navRow}>
        <Pressable
          onPress={prevShip}
          disabled={ships.length < 2}
          style={[
            styles.navBtn,
            {
              backgroundColor: theme.backgroundSelected,
              borderColor: theme.border,
              opacity: ships.length < 2 ? 0.3 : 1,
            },
          ]}
        >
          <ThemedText type="subtitle" style={{ color: theme.text }}>
            ‹
          </ThemedText>
        </Pressable>

        <View style={styles.centerSlot}>
          {isActive ? (
            <View style={[styles.badgeActive, { backgroundColor: theme.accent }]}>
              <ThemedText type="caption" style={{ color: theme.accentText, fontWeight: '700' }}>
                АКТИВНЫЙ
              </ThemedText>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                setActiveShip(ship.id);
                setMessage(`Активный корабль: ${ship.name}`);
              }}
              disabled={!!activeFlight}
              style={[
                styles.selectBtn,
                {
                  backgroundColor: theme.accent,
                  borderColor: theme.accent,
                  opacity: activeFlight ? 0.4 : 1,
                },
              ]}
            >
              <ThemedText type="smallBold" style={{ color: theme.accentText }}>
                {activeFlight ? 'В полёте' : 'Выбрать'}
              </ThemedText>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={nextShip}
          disabled={ships.length < 2}
          style={[
            styles.navBtn,
            {
              backgroundColor: theme.backgroundSelected,
              borderColor: theme.border,
              opacity: ships.length < 2 ? 0.3 : 1,
            },
          ]}
        >
          <ThemedText type="subtitle" style={{ color: theme.text }}>
            ›
          </ThemedText>
        </Pressable>
      </View>

      {/* Прогресс апгрейда — фиксированная высота */}
      <Panel style={styles.upgradePanel}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <ThemedText key={`upg-label-${ship.upgradeLevel}`} type="smallBold">
            Уровень {ship.upgradeLevel}/{MAX_SHIP_LEVEL}
          </ThemedText>
          {!atMax && (
            <ThemedText
              key={`upg-cost-${cost}-${resources.materials}`}
              type="caption"
              style={{ color: canAfford ? theme.success : theme.danger }}
            >
              {canAfford ? `⚙ ${cost} (готово)` : `⚙ ${cost} (у тебя ${resources.materials})`}
            </ThemedText>
          )}
          {atMax && (
            <ThemedText key="upg-max-label" type="caption" style={{ color: theme.success }}>
              МАКСИМУМ
            </ThemedText>
          )}
        </View>
        <ProgressBar progress={progress} color={atMax ? theme.success : theme.accent} />
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Button
            key={`fleet-upg-${ship.id}-${atMax ? 'max' : canAfford ? 'on' : 'off'}`}
            label={atMax ? 'Максимум' : `Улучшить (⚙ ${cost})`}
            disabled={atMax || !canAfford || !!activeFlight}
            onPress={() => setShowUpgrade(true)}
            style={{ flex: 1 }}
          />
          <Button
            key={`fleet-details-${ship.id}`}
            label="Параметры"
            variant="secondary"
            onPress={() => setShowDetails(true)}
            style={{ flex: 1 }}
          />
        </View>
      </Panel>

      <ShipUpgradeSheet
        visible={showUpgrade}
        shipId={ship.id}
        onClose={() => setShowUpgrade(false)}
        onUpgraded={() => setMessage(`${ship.name}: апгрейд выполнен!`)}
      />
      <ShipDetailsSheet
        visible={showDetails}
        shipId={ship.id}
        onClose={() => setShowDetails(false)}
        onUpgrade={() => {
          setShowDetails(false);
          setShowUpgrade(true);
        }}
      />

      <InfoSheet visible={showInfo} title="Флот" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">
          Листай корабли стрелками ‹ ›. «Выбрать» — сделать активным.
        </ThemedText>
        <ThemedText type="small">
          Улучшение: +2 hp базы, −0.1 расход топлива, +2 резерв колоды за уровень (до 3).
        </ThemedText>
        <ThemedText type="small">
          «Параметры» — полные характеристики корабля.
        </ThemedText>
      </InfoSheet>
    </ScreenShell>
  );
}

function ProgressBar({ progress, color }: { progress: number; color?: string }) {
  const theme = useTheme();
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={{
        height: 10,
        borderRadius: 5,
        backgroundColor: theme.backgroundSelected,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          height: '100%',
          width: `${p * 100}%`,
          backgroundColor: color ?? theme.accent,
          borderRadius: 5,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scenePanel: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  sceneBox: {
    width: 280,
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 56,
  },
  navBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSlot: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectBtn: {
    width: '100%',
    height: 56,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  upgradePanel: {
    gap: Spacing.two,
    minHeight: 140,
  },
});