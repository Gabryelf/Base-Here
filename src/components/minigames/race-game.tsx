// src/components/minigames/race-game.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onFinish: (outcome: 'win' | 'lose') => void;
};

export function RaceGame({ onFinish }: Props) {
  const theme = useTheme();
  const [playerPos, setPlayerPos] = useState(0);
  const [enemyPos, setEnemyPos] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [finished, setFinished] = useState(false);
  const enemySpeedRef = useRef(0.15 + Math.random() * 0.1); // % в секунду
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Соперник движется
    timerRef.current = setInterval(() => {
      setEnemyPos((p) => {
        if (p >= 100) return 100;
        return p + enemySpeedRef.current;
      });
    }, 50);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    // Кулдаун на тап
    if (cooldown > 0) {
      const t = setTimeout(() => setCooldown((c) => c - 1), 100);
      return () => clearTimeout(t);
    }
  }, [cooldown]);

  useEffect(() => {
    if (finished) return;
    if (playerPos >= 100) {
      setFinished(true);
      if (timerRef.current) clearInterval(timerRef.current);
      onFinish('win');
    } else if (enemyPos >= 100 && playerPos < 100) {
      setFinished(true);
      if (timerRef.current) clearInterval(timerRef.current);
      onFinish('lose');
    }
  }, [playerPos, enemyPos, finished, onFinish]);

  function sprint() {
    if (cooldown > 0 || finished) return;
    setPlayerPos((p) => Math.min(100, p + 4));
    setCooldown(3); // 300 мс
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText key="race-title" type="subtitle">
        Гонка
      </ThemedText>
      <ThemedText key="race-hint" type="small" themeColor="textSecondary">
        Тапай «Ускориться», чтобы успеть к финишу.
      </ThemedText>

      {/* Прогресс игрока */}
      <View style={{ gap: Spacing.one }}>
        <ThemedText key="race-player" type="smallBold">
          Ты: {Math.floor(playerPos)}%
        </ThemedText>
        <ProgressBar progress={playerPos / 100} color={theme.accent} />
      </View>

      {/* Прогресс соперника */}
      <View style={{ gap: Spacing.one }}>
        <ThemedText key="race-enemy" type="smallBold">
          Соперник: {Math.floor(enemyPos)}%
        </ThemedText>
        <ProgressBar progress={enemyPos / 100} color={theme.danger} />
      </View>

      <Button
        key={`race-sprint-${cooldown}`}
        label={cooldown > 0 ? `...` : 'Ускориться'}
        disabled={cooldown > 0 || finished}
        onPress={sprint}
      />
    </View>
  );
}

function ProgressBar({ progress, color }: { progress: number; color: string }) {
  const theme = useTheme();
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={{
        height: 12,
        borderRadius: 6,
        backgroundColor: theme.backgroundSelected,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          height: '100%',
          width: `${p * 100}%`,
          backgroundColor: color,
          borderRadius: 6,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({});