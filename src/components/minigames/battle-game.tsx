// src/components/minigames/battle-game.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onFinish: (outcome: 'win' | 'lose') => void;
};

type Enemy = { id: number; x: number; y: number };

const GAME_DURATION = 15; // сек
const TARGET_KILLS = 8;

export function BattleGame({ onFinish }: Props) {
  const theme = useTheme();
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [kills, setKills] = useState(0);
  const [missed, setMissed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [finished, setFinished] = useState(false);
  const enemyIdRef = useRef(0);
  const spawnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Спавн врагов
    spawnTimerRef.current = setInterval(() => {
      setEnemies((prev) => [
        ...prev,
        {
          id: enemyIdRef.current++,
          x: 10 + Math.random() * 80,
          y: 0,
        },
      ]);
    }, 600);

    // Тик — враги движутся вниз
    tickTimerRef.current = setInterval(() => {
      setEnemies((prev) => {
        const next: Enemy[] = [];
        let newMissed = 0;
        for (const e of prev) {
          const ny = e.y + 4;
          if (ny >= 100) {
            newMissed += 1;
          } else {
            next.push({ ...e, y: ny });
          }
        }
        if (newMissed > 0) setMissed((m) => m + newMissed);
        return next;
      });
    }, 100);

    // Таймер
    const gameTimer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
          if (tickTimerRef.current) clearInterval(tickTimerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(gameTimer);
      if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
      if (tickTimerRef.current) clearInterval(tickTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      if (kills >= TARGET_KILLS) onFinish('win');
      else onFinish('lose');
    }
  }, [timeLeft, kills, finished, onFinish]);

  function shoot(id: number) {
    setEnemies((prev) => prev.filter((e) => e.id !== id));
    setKills((k) => k + 1);
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText key="battle-title" type="subtitle">
        Схватка
      </ThemedText>
      <ThemedText key="battle-hint" type="small" themeColor="textSecondary">
        Тапай по врагам. Сбей {TARGET_KILLS} за {GAME_DURATION} сек.
      </ThemedText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText key={`battle-kills-${kills}`} type="smallBold" style={{ color: theme.success }}>
          Сбито: {kills}/{TARGET_KILLS}
        </ThemedText>
        <ThemedText key={`battle-time-${timeLeft}`} type="smallBold" style={{ color: theme.warning }}>
          ⏱ {timeLeft}с
        </ThemedText>
      </View>

      <View
        style={[
          styles.field,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        {enemies.map((e) => (
          <Pressable
            key={e.id}
            onPress={() => shoot(e.id)}
            style={[
              styles.enemy,
              {
                left: `${e.x}%`,
                top: `${e.y}%`,
                backgroundColor: theme.danger,
              },
            ]}
          />
        ))}
      </View>

      {finished && (
        <ThemedText
          key={`battle-result-${kills}`}
          type="subtitle"
          style={{ color: kills >= TARGET_KILLS ? theme.success : theme.danger, textAlign: 'center' }}
        >
          {kills >= TARGET_KILLS ? 'Победа!' : 'Поражение'}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  enemy: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    marginLeft: -16,
    marginTop: -16,
  },
});