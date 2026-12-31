// src/components/minigames/defend-game.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onFinish: (outcome: 'win' | 'lose') => void;
};

type Raider = { id: number; angle: number; dist: number };

const GAME_DURATION = 15;
const STATION_HP = 100;
const RAIDER_DAMAGE = 10;

export function DefendGame({ onFinish }: Props) {
  const theme = useTheme();
  const [raiders, setRaiders] = useState<Raider[]>([]);
  const [stationHp, setStationHp] = useState(STATION_HP);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [finished, setFinished] = useState(false);
  const raiderIdRef = useRef(0);
  const spawnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    spawnTimerRef.current = setInterval(() => {
      setRaiders((prev) => [
        ...prev,
        {
          id: raiderIdRef.current++,
          angle: Math.random() * 360,
          dist: 0,
        },
      ]);
    }, 700);

    tickTimerRef.current = setInterval(() => {
      setRaiders((prev) => {
        const next: Raider[] = [];
        let newHits = 0;
        for (const r of prev) {
          const nd = r.dist + 5;
          if (nd >= 100) {
            newHits += 1;
          } else {
            next.push({ ...r, dist: nd });
          }
        }
        if (newHits > 0) {
          setStationHp((hp) => Math.max(0, hp - newHits * RAIDER_DAMAGE));
        }
        return next;
      });
    }, 100);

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
    if (timeLeft <= 0 || stationHp <= 0) {
      setFinished(true);
      onFinish(stationHp > 0 ? 'win' : 'lose');
    }
  }, [timeLeft, stationHp, finished, onFinish]);

  function shoot(id: number) {
    setRaiders((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText key="defend-title" type="subtitle">
        Защита станции
      </ThemedText>
      <ThemedText key="defend-hint" type="small" themeColor="textSecondary">
        Сбивай налётчиков. Не дай станции умереть.
      </ThemedText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText key={`defend-hp-${stationHp}`} type="smallBold" style={{ color: theme.success }}>
          ♥ Станция: {stationHp}/{STATION_HP}
        </ThemedText>
        <ThemedText key={`defend-time-${timeLeft}`} type="smallBold" style={{ color: theme.warning }}>
          ⏱ {timeLeft}с
        </ThemedText>
      </View>

      <View
        style={[
          styles.field,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        {/* Станция в центре */}
        <View
          style={[
            styles.station,
            { backgroundColor: theme.success, borderColor: theme.success },
          ]}
        />
        {/* Налётчики */}
        {raiders.map((r) => {
          const rad = (r.angle * Math.PI) / 180;
          const x = 50 + (Math.cos(rad) * r.dist) / 2;
          const y = 50 + (Math.sin(rad) * r.dist) / 2;
          return (
            <Pressable
              key={r.id}
              onPress={() => shoot(r.id)}
              style={[
                styles.raider,
                {
                  left: `${x}%`,
                  top: `${y}%`,
                  backgroundColor: theme.danger,
                },
              ]}
            />
          );
        })}
      </View>

      {finished && (
        <ThemedText
          key={`defend-result-${stationHp}`}
          type="subtitle"
          style={{ color: stationHp > 0 ? theme.success : theme.danger, textAlign: 'center' }}
        >
          {stationHp > 0 ? 'Станция спасена!' : 'Станция пала'}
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
  station: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    marginLeft: -20,
    marginTop: -20,
  },
  raider: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
    marginTop: -12,
  },
});