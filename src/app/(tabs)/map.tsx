// src/app/(tabs)/map.tsx
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { Radius, Spacing } from '@/constants/theme';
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

  // Обновляем таймер раз в секунду, если есть активный полёт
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
      {/* Активный полёт */}
      {activeFlight && (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText type="subtitle">В полёте</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {planets.find((p) => p.id === activeFlight.planetId)?.name}
          </ThemedText>
          <View style={styles.progressRow}>
            <ThemedText type="smallBold">
              {formatDuration(activeFlight.arrivesAt - now)}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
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
                    <ThemedText type="subtitle">
                      {p.name}
                      {isCurrent ? ' · вы здесь' : ''}
                      {isFlyingTo ? ' · в полёте' : ''}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {p.unlocked
                        ? p.description
                        : `🔒 Не исследована · топливо: ${p.distance}`}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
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
                      <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
                        ОТКРЫТА
                      </ThemedText>
                    </View>
                  ) : (
                    <View style={[styles.badge, { backgroundColor: theme.textSecondary }]}>
                      <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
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
        <ThemedText type="small" themeColor="textSecondary">
          Нажми на планету, чтобы увидеть детали и полететь. Полёт тратит топливо
          и занимает время. После победы над ботом планета приносит доход.
        </ThemedText>
      </Panel>

      {/* Модалка с деталями */}
      <Modal
        visible={!!selected}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.background, borderColor: theme.border },
            ]}
          >
            {selected && (
              <PlanetDetails
                planet={selected}
                onClose={() => setSelected(null)}
              />
            )}
          </View>
        </View>
      </Modal>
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
  const canSimWin = planet.unlocked && !planet.botDefeated;
  const canCollect = planet.colonyOwned;

  return (
    <ScrollView contentContainerStyle={{ gap: Spacing.three, padding: Spacing.four }}>
      <ThemedText type="title">{planet.name}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {planet.description}
      </ThemedText>

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small">
          Статус: {planet.unlocked ? '✅ открыта' : '🔒 не исследована'}
        </ThemedText>
        <ThemedText type="small">
          Бот: {planet.botDefeated ? '✅ побеждён' : '—'}
        </ThemedText>
        <ThemedText type="small">
          Колония: {planet.colonyOwned ? `🏛 +${planet.colonyIncomePerHour} кр/ч` : '—'}
        </ThemedText>
        {!planet.unlocked && (
          <ThemedText type="small">
            Стоимость полёта: ⛽ {fuelCost} (у тебя {profile.resources.fuel})
          </ThemedText>
        )}
      </View>

      {message && (
        <Panel>
          <ThemedText type="small">{message}</ThemedText>
        </Panel>
      )}

      <View style={{ gap: Spacing.two }}>
        {canFly && (
          <Button
            label={profile.resources.fuel < fuelCost ? 'Не хватает топлива' : 'Лететь'}
            disabled={profile.resources.fuel < fuelCost}
            onPress={() => {
              const res = startFlight(planet.id);
              if (res.ok) {
                setMessage('Полёт начат. Следи за прогрессом на карте или в разделе «Флот».');
              } else {
                setMessage(res.reason ?? 'Ошибка');
              }
            }}
          />
        )}
        {canSimWin && (
          <Button
            label="Симулировать победу над ботом (v0.0.3)"
            variant="secondary"
            onPress={() => {
              simulateBotWin(planet.id);
              setMessage('Бот побеждён! Колония основана. Доход можно собирать.');
            }}
          />
        )}
        {canCollect && (
          <Button
            label="Собрать доход"
            onPress={() => {
              const res = collectColonyIncome(planet.id);
              if (res && res.amount > 0) {
                setMessage(`Получено ◈ ${res.amount}`);
              } else {
                setMessage('Доход пока не накопился. Подожди или займись другими делами.');
              }
            }}
          />
        )}
        {planet.unlocked && !profile.activeFlight && (
          <Button
            label="В бой с ботом (v0.0.4)"
            variant="ghost"
            disabled
            onPress={() => {}}
          />
        )}
      </View>

      <Button label="Закрыть" variant="ghost" onPress={onClose} />
    </ScrollView>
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: '#000000aa',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  modalCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    maxHeight: '85%',
    overflow: 'hidden',
  },
});