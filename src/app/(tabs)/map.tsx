// src/app/(tabs)/map.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { MapScene3D } from '@/components/map/map-scene-3d';
import { CheckpointEventSheet } from '@/components/map/checkpoint-event-sheet';
import { MinigameSheet } from '@/components/minigames/minigame-sheet';
import { useProfileStore } from '@/game/store';
import { describeEvent } from '@/game/event-engine';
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
  const cancelFlight = useProfileStore((s) => s.cancelFlight);

  const [selected, setSelected] = useState<Planet | null>(null);
  const [showEvent, setShowEvent] = useState(false);
  const [showMinigame, setShowMinigame] = useState(false);
  const [eventOutcome, setEventOutcome] = useState<'win' | 'lose' | null>(null);

  const [rotationAngle, setRotationAngle] = useState(0);
  const [shipProgress, setShipProgress] = useState(0);
  const rotationDragRef = useRef({ active: false, lastX: 0 });

  const advanceCheckpoint = useProfileStore((s) => s.advanceCheckpoint);
  const resolveCheckpoint = useProfileStore((s) => s.resolveCheckpoint);

  // Проверка на завершение полёта / достижение чекпоинта
  useEffect(() => {
    if (!activeFlight) return;
    const timer = setInterval(() => {
      completeFlightIfDue();
    }, 300);
    return () => clearInterval(timer);
  }, [activeFlight, completeFlightIfDue]);

  // Плавный полёт — обновляем shipProgress
  useEffect(() => {
    if (!activeFlight) {
      setShipProgress(0);
      return;
    }
    const start = activeFlight.startedAt;
    const arrive = activeFlight.arrivesAt;
    const timer = setInterval(() => {
      const now = Date.now();
      const total = Math.max(1, arrive - start);
      const p = Math.min(1, Math.max(0, (now - start) / total));
      setShipProgress(p);
    }, 30);
    return () => clearInterval(timer);
  }, [activeFlight]);

  // Показ события при достижении чекпоинта
  useEffect(() => {
    if (activeFlight && activeFlight.status === 'at_checkpoint' && !showEvent && !showMinigame) {
      setShowEvent(true);
      setShipProgress(0);
    }
  }, [activeFlight, showEvent, showMinigame]);

  const flyingTo = activeFlight ? planets.find((p) => p.id === activeFlight.planetId) : null;
  const currentCheckpoint =
    activeFlight && activeFlight.currentCheckpointIdx >= 0 && activeFlight.currentCheckpointIdx < activeFlight.path.length
      ? activeFlight.path[activeFlight.currentCheckpointIdx]
      : null;
  const fromPlanetPosition = planets.find((p) => p.id === currentId)?.position;

  // ── Мини-игра ──
  function startMinigame() {
    setShowEvent(false);
    setShowMinigame(true);
  }

  function finishMinigame(outcome: 'win' | 'lose') {
    setShowMinigame(false);
    setEventOutcome(outcome);
    resolveCheckpoint(outcome);
    setTimeout(() => {
      advanceCheckpoint();
      setEventOutcome(null);
      setShipProgress(0);
    }, 1500);
  }

  function skipEvent() {
    setShowEvent(false);
    resolveCheckpoint('skipped');
    setTimeout(() => {
      advanceCheckpoint();
      setShipProgress(0);
    }, 500);
  }

  // ── Управление камерой (drag) ──
  function handleSceneTouchStart(e: any) {
    rotationDragRef.current.active = true;
    rotationDragRef.current.lastX = e.nativeEvent.pageX;
  }
  function handleSceneTouchMove(e: any) {
    if (!rotationDragRef.current.active) return;
    const dx = e.nativeEvent.pageX - rotationDragRef.current.lastX;
    rotationDragRef.current.lastX = e.nativeEvent.pageX;
    setRotationAngle((a) => a + dx * 0.01);
  }
  function handleSceneTouchEnd() {
    rotationDragRef.current.active = false;
  }

  // ── Прогресс полёта ──
  const flightProgress = activeFlight
    ? (() => {
        const total = activeFlight.totalSegments;
        const passed = activeFlight.currentCheckpointIdx + 1; // -1 → 0, 0 → 1, ...
        const segmentFraction = activeFlight.status === 'flying' ? shipProgress : 0;
        return Math.min(1, (passed + segmentFraction) / total);
      })()
    : 0;

  const checkpointLabel = activeFlight
    ? (() => {
        const total = activeFlight.path.length;
        const cur = activeFlight.currentCheckpointIdx;
        if (cur < 0) return `Старт → 1/${total}`;
        if (cur >= total) return `Прибытие`;
        return `Чекпоинт ${cur + 1}/${total}`;
      })()
    : '';

  const fuelRefund = activeFlight ? Math.floor(activeFlight.fuelSpent * 0.5) : 0;

  return (
    <ScreenShell title="Карта">
      {/* 3D-сцена */}
      <Panel style={styles.scenePanel}>
        <View
          style={{ width: 340, height: 340, position: 'relative' }}
          onStartShouldSetResponder={() => true}
          onResponderGrant={handleSceneTouchStart}
          onResponderMove={handleSceneTouchMove}
          onResponderRelease={handleSceneTouchEnd}
          onResponderTerminate={handleSceneTouchEnd}
        >
          <MapScene3D
            planets={planets}
            currentPlanetId={currentId}
            flight={activeFlight}
            shipProgress={shipProgress}
            rotationAngle={rotationAngle}
            fromPlanetPosition={fromPlanetPosition}
            onPlanetPress={(planetId) => {
              const p = planets.find((x) => x.id === planetId);
              if (p) setSelected(p);
            }}
            size={340}
          />
        </View>
        <ThemedText key="scene-hint" type="caption" themeColor="textSecondary">
          Потяни для вращения камеры · Тапни планету для выбора
        </ThemedText>
      </Panel>

      {/* Активный полёт */}
      {activeFlight && flyingTo && (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText key="flight-title" type="subtitle">
            В полёте → {flyingTo.name}
          </ThemedText>
          <View style={styles.progressRow}>
            <ThemedText key={`flight-cp-${checkpointLabel}`} type="smallBold">
              {checkpointLabel}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {activeFlight.status === 'at_checkpoint' ? 'ожидает решения' : 'в пути'}
            </ThemedText>
          </View>
          <ProgressBar progress={flightProgress} color={theme.accent} />
          <ThemedText key={`flight-progress-text-${Math.floor(flightProgress * 100)}`} type="caption" themeColor="textSecondary">
            Пройдено: {Math.round(flightProgress * 100)}% · Осталось: {Math.round((1 - flightProgress) * 100)}%
          </ThemedText>
          {currentCheckpoint && (
            <ThemedText key={`flight-next-event-${currentCheckpoint.id}`} type="caption" themeColor="textSecondary">
              Событие: {describeEvent(currentCheckpoint.event).title}
            </ThemedText>
          )}
          <ThemedText key={`flight-fuel-${activeFlight.fuelSpent}`} type="caption" themeColor="textSecondary">
            Потрачено ⛽ {activeFlight.fuelSpent} · Возврат при отмене: 50% = ⛽ {fuelRefund}
          </ThemedText>
          <Button
            key="cancel-flight"
            label={`Отменить полёт (вернут ⛽ ${fuelRefund})`}
            variant="secondary"
            onPress={() => {
              cancelFlight();
              setShipProgress(0);
            }}
          />
        </Panel>
      )}

      {/* Список планет */}
      <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: Spacing.two }}>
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
                      {isFlyingTo ? ' · цель полёта' : ''}
                    </ThemedText>
                    <ThemedText key={`p-type-${p.id}`} type="caption" themeColor="textSecondary">
                      {p.type === 'station' ? '🛰 Станция' : '🌍 Планета'} · дистанция {p.distance}
                    </ThemedText>
                    <ThemedText key={`p-desc-${p.id}`} type="small" themeColor="textSecondary">
                      {p.unlocked ? p.description : '🔒 Не исследована'}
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
      </ScrollView>

      {/* Детали планеты */}
      <Sheet visible={!!selected} onClose={() => setSelected(null)}>
        {selected && <PlanetDetails planet={selected} onClose={() => setSelected(null)} />}
      </Sheet>

      {/* Событие чекпоинта */}
      <CheckpointEventSheet
        visible={showEvent}
        checkpoint={currentCheckpoint ?? null}
        onStartGame={startMinigame}
        onSkip={skipEvent}
      />

      {/* Мини-игра */}
      <MinigameSheet
        visible={showMinigame}
        event={currentCheckpoint?.event ?? null}
        onFinish={finishMinigame}
      />

      {/* Результат события */}
      {eventOutcome && (
        <View pointerEvents="none" style={styles.outcomeOverlay}>
          <Panel>
            <ThemedText
              key={`outcome-${eventOutcome}`}
              type="title"
              style={{ color: eventOutcome === 'win' ? theme.success : theme.danger }}
            >
              {eventOutcome === 'win' ? 'Успех!' : 'Неудача'}
            </ThemedText>
          </Panel>
        </View>
      )}
    </ScreenShell>
  );
}

function PlanetDetails({ planet, onClose }: { planet: Planet; onClose: () => void }) {
  const theme = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const startFlight = useProfileStore((s) => s.startFlight);
  const simulateBotWin = useProfileStore((s) => s.simulateBotWin);
  const collectColonyIncome = useProfileStore((s) => s.collectColonyIncome);
  const [message, setMessage] = useState<string | null>(null);

  const ship = profile.ships.find((s) => s.id === profile.activeShipId) ?? profile.ships[0];
  const fuelCost = ship ? Math.ceil(planet.distance * ship.fuelEfficiency) : planet.distance;
  const canFly = !planet.unlocked && !profile.activeFlight;
  const canSimWin = planet.unlocked && planet.type === 'planet' && !planet.botDefeated;
  const canCollect = planet.colonyOwned;

  return (
    <ScrollView contentContainerStyle={{ gap: Spacing.three, padding: Spacing.four }}>
      <ThemedText key={`pd-title-${planet.id}`} type="title">
        {planet.name}
      </ThemedText>
      <ThemedText key={`pd-desc-${planet.id}`} type="small" themeColor="textSecondary">
        {planet.description}
      </ThemedText>
      <View style={{ gap: Spacing.one }}>
        <ThemedText key="pd-status" type="small">
          Статус: {planet.unlocked ? '✅ открыта' : '🔒 не исследована'}
        </ThemedText>
        <ThemedText key="pd-type" type="small">
          Тип: {planet.type === 'station' ? '🛰 Мирная станция' : '🌍 Планета (враги)'}
        </ThemedText>
        <ThemedText key="pd-bot" type="small">
          Бот: {planet.botDefeated ? '✅ побеждён' : '—'}
        </ThemedText>
        <ThemedText key="pd-colony" type="small">
          Колония: {planet.colonyOwned ? `🏛 +${planet.colonyIncomePerHour} кр/ч` : '—'}
        </ThemedText>
        {!planet.unlocked && (
          <ThemedText key="pd-cost" type="small">
            Стоимость полёта: ⛽ {fuelCost} (у тебя {profile.resources.fuel})
          </ThemedText>
        )}
      </View>
      {message && (
        <Panel>
          <ThemedText key={`pd-msg-${message}`} type="small">
            {message}
          </ThemedText>
        </Panel>
      )}
      <View style={{ gap: Spacing.two }}>
        {canFly && (
          <Button
            key="pd-fly"
            label={profile.resources.fuel < fuelCost ? 'Не хватает топлива' : 'Лететь'}
            disabled={profile.resources.fuel < fuelCost}
            onPress={() => {
              const res = startFlight(planet.id);
              if (res.ok) setMessage('Полёт начат. Топливо списывается по мере пролёта.');
              else setMessage(res.reason ?? 'Ошибка');
            }}
          />
        )}
        {canSimWin && (
          <Button
            key="pd-sim-win"
            label="Симулировать победу над ботом"
            variant="secondary"
            onPress={() => {
              simulateBotWin(planet.id);
              setMessage('Бот побеждён! Колония основана.');
            }}
          />
        )}
        {canCollect && (
          <Button
            key="pd-collect"
            label="Собрать доход"
            onPress={() => {
              const res = collectColonyIncome(planet.id);
              if (res && res.amount > 0) setMessage(`Получено ◈ ${res.amount}`);
              else setMessage('Доход пока не накопился.');
            }}
          />
        )}
      </View>
      <Button label="Закрыть" variant="ghost" onPress={onClose} />
    </ScrollView>
  );
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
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
          backgroundColor: color,
          borderRadius: 5,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scenePanel: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
  },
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
  outcomeOverlay: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2000,
  },
});