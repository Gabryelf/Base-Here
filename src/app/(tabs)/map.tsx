// src/app/(tabs)/map.tsx
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { Sheet } from '@/components/ui/sheet';
import { MapScene3D } from '@/components/map/map-scene-3d';
import { CheckpointEventSheet } from '@/components/map/checkpoint-event-sheet';
import { MinigameSheet } from '@/components/minigames/minigame-sheet';
import { PlanetDetails } from '@/components/map/planet-details';
import { PlanetCard } from '@/components/map/planet-card';
import { InfoSheet } from '@/components/ui/info-sheet';
import { useProfileStore } from '@/game/store';
import { buildPath } from '@/game/event-engine';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Planet, PathCheckpoint } from '@/game/types';

export default function MapScreen() {
  const theme = useTheme();
  const planets = useProfileStore((s) => s.profile.planets);
  const currentId = useProfileStore((s) => s.profile.currentPlanetId);
  const activeFlight = useProfileStore((s) => s.profile.activeFlight);
  const completeFlightIfDue = useProfileStore((s) => s.completeFlightIfDue);
  const cancelFlight = useProfileStore((s) => s.cancelFlight);
  const [selected, setSelected] = useState<Planet | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [previewPath, setPreviewPath] = useState<PathCheckpoint[]>([]);
  const [showEvent, setShowEvent] = useState(false);
  const [showMinigame, setShowMinigame] = useState(false);
  const [eventOutcome, setEventOutcome] = useState<'win' | 'lose' | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [shipProgress, setShipProgress] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const advanceCheckpoint = useProfileStore((s) => s.advanceCheckpoint);
  const resolveCheckpoint = useProfileStore((s) => s.resolveCheckpoint);

  useEffect(() => {
    if (!activeFlight) return;
    const timer = setInterval(() => completeFlightIfDue(), 300);
    return () => clearInterval(timer);
  }, [activeFlight, completeFlightIfDue]);

  // Автопереход на noEvents-полётах (без событий)
  useEffect(() => {
    if (!activeFlight) return;
    if (activeFlight.noEvents && activeFlight.status === 'at_checkpoint') {
      advanceCheckpoint();
    }
  }, [activeFlight, advanceCheckpoint]);

  useEffect(() => {
    if (!activeFlight) { setShipProgress(0); return; }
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

  useEffect(() => {
    if (activeFlight && activeFlight.status === 'at_checkpoint' && !showEvent && !showMinigame && !activeFlight.noEvents) {
      setShowEvent(true);
      setShipProgress(0);
    }
  }, [activeFlight, showEvent, showMinigame]);

  // Предпросмотр пути при выборе планеты (если не в полёте)
  useEffect(() => {
    if (activeFlight) { setPreviewPath([]); return; }
    if (!selected) { setPreviewPath([]); return; }
    const fromPlanet = planets.find((p) => p.id === currentId);
    if (!fromPlanet) { setPreviewPath([]); return; }
    if (selected.id === currentId) { setPreviewPath([]); return; }
    if (selected.unlocked) { setPreviewPath([]); return; }
    if (selected.botDefeated) { setPreviewPath([]); return; }
    setPreviewPath(buildPath(fromPlanet, selected));
  }, [selected, activeFlight, currentId, planets]);

  const flyingTo = activeFlight ? planets.find((p) => p.id === activeFlight.planetId) : null;
  const currentCheckpoint =
    activeFlight && activeFlight.currentCheckpointIdx >= 0 && activeFlight.currentCheckpointIdx < activeFlight.path.length
      ? activeFlight.path[activeFlight.currentCheckpointIdx]
      : null;
  const fromPlanetPosition = planets.find((p) => p.id === currentId)?.position;

  const visiblePlanets = planets.slice(pageIdx, pageIdx + 3);
  const canPrev = pageIdx > 0;
  const canNext = pageIdx + 3 < planets.length;

  function startMinigame() { setShowEvent(false); setShowMinigame(true); }
  function finishMinigame(outcome: 'win' | 'lose') {
    setShowMinigame(false);
    setEventOutcome(outcome);
    resolveCheckpoint(outcome);
    setTimeout(() => { advanceCheckpoint(); setEventOutcome(null); setShipProgress(0); }, 1500);
  }
  function skipEvent() {
    setShowEvent(false);
    resolveCheckpoint('skipped');
    setTimeout(() => { advanceCheckpoint(); setShipProgress(0); }, 500);
  }

  function focusPlanet(p: Planet) {
    setFocusedId(p.id);
    setSelected(p);
  }

  const flightProgress = activeFlight
    ? (() => {
        const total = activeFlight.totalSegments;
        const passed = activeFlight.currentCheckpointIdx + 1;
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
    <ScreenShell noScroll onInfoPress={() => setShowInfo(true)} tabKey="map">
      <View style={{ flex: 1, gap: Spacing.two }}>
        <View style={styles.sceneWrap}>
          <MapScene3D
            planets={planets}
            currentPlanetId={currentId}
            flight={activeFlight}
            shipProgress={shipProgress}
            rotationAngle={rotationAngle}
            onRotationChange={setRotationAngle}
            fromPlanetPosition={fromPlanetPosition}
            focusedPlanetId={focusedId}
            previewPath={previewPath}
            onPlanetPress={(planetId) => {
              const p = planets.find((x) => x.id === planetId);
              if (p) focusPlanet(p);
            }}
          />
        </View>

        {activeFlight && flyingTo && (
          <Panel style={{ gap: Spacing.one }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <ThemedText type="smallBold" numberOfLines={1} style={{ flex: 1 }}>
                ✈ {flyingTo.name}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {activeFlight.noEvents ? 'без событий' : checkpointLabel}
              </ThemedText>
            </View>
            <ProgressBar progress={flightProgress} color={theme.accent} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <ThemedText type="caption" themeColor="textSecondary">
                {Math.round(flightProgress * 100)}% · ⛽ {activeFlight.fuelSpent}
              </ThemedText>
              <Pressable onPress={() => cancelFlight()}>
                <ThemedText type="caption" style={{ color: theme.danger, fontWeight: '700' }}>
                  Отмена (⛽ {fuelRefund})
                </ThemedText>
              </Pressable>
            </View>
          </Panel>
        )}

        <View style={styles.cardsWrap}>
          <Pressable
            onPress={() => setPageIdx((i) => Math.max(0, i - 1))}
            disabled={!canPrev}
            style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border, opacity: canPrev ? 1 : 0.3 }]}
          >
            <ThemedText type="subtitle">‹</ThemedText>
          </Pressable>

          <View style={{ flex: 1, flexDirection: 'row', gap: Spacing.two }}>
            {visiblePlanets.map((p) => (
              <PlanetCard
                key={p.id}
                planet={p}
                isCurrent={p.id === currentId}
                isFlyingTo={activeFlight?.planetId === p.id}
                onPress={() => focusPlanet(p)}
              />
            ))}
          </View>

          <Pressable
            onPress={() => setPageIdx((i) => Math.min(Math.max(0, planets.length - 3), i + 1))}
            disabled={!canNext}
            style={[styles.arrowBtn, { backgroundColor: theme.backgroundSelected, borderColor: theme.border, opacity: canNext ? 1 : 0.3 }]}
          >
            <ThemedText type="subtitle">›</ThemedText>
          </Pressable>
        </View>
      </View>

      <Sheet visible={!!selected} onClose={() => { setSelected(null); setFocusedId(null); }}>
        {selected && <PlanetDetails planet={selected} onClose={() => { setSelected(null); setFocusedId(null); }} />}
      </Sheet>

      <InfoSheet visible={showInfo} title="Карта" onClose={() => setShowInfo(false)}>
        <ThemedText type="small">Потяни сцену — вращение камеры. Тап по планете — фокус.</ThemedText>
        <ThemedText type="small">Возврат на свою колонию — без событий (только ждать). Новый путь — с событиями.</ThemedText>
        <ThemedText type="small">Предпросмотр пути — при выборе новой планеты (до старта полёта).</ThemedText>
      </InfoSheet>

      <CheckpointEventSheet visible={showEvent} checkpoint={currentCheckpoint ?? null} onStartGame={startMinigame} onSkip={skipEvent} />
      <MinigameSheet visible={showMinigame} event={currentCheckpoint?.event ?? null} onFinish={finishMinigame} />

      {eventOutcome && (
        <View pointerEvents="none" style={styles.outcomeOverlay}>
          <Panel>
            <ThemedText key={`outcome-${eventOutcome}`} type="title" style={{ color: eventOutcome === 'win' ? theme.success : theme.danger }}>
              {eventOutcome === 'win' ? 'Успех!' : 'Неудача'}
            </ThemedText>
          </Panel>
        </View>
      )}
    </ScreenShell>
  );
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
  const theme = useTheme();
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.backgroundSelected, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${p * 100}%`, backgroundColor: color, borderRadius: 4 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  sceneWrap: { flex: 1, minHeight: 260 },
  cardsWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, height: 120 },
  arrowBtn: { width: 36, height: 60, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  outcomeOverlay: { position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center', zIndex: 2000 },
});