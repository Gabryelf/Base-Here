// src/components/map/planet-details.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Planet } from '@/game/types';

type Props = {
  planet: Planet;
  onClose: () => void;
};

export function PlanetDetails({ planet, onClose }: Props) {
  const router = useRouter();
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
              if (res.ok) setMessage('Полёт начат. Следи за прогрессом на карте или в разделе «Флот».');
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
              setMessage('Бот побеждён! Колония основана. Доход можно собирать.');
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
        {planet.unlocked && !profile.activeFlight && (
          <Button
            key="pd-battle"
            label="В бой с ботом"
            onPress={() => {
              onClose();
              router.push({ pathname: '/battle', params: { planetId: planet.id, opponent: 'bot' } });
            }}
          />
        )}
      </View>
      <Button label="Закрыть" variant="ghost" onPress={onClose} />
    </ScrollView>
  );
}