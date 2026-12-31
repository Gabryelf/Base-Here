// src/components/minigames/escort-game.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onFinish: (outcome: 'win' | 'lose') => void;
};

type Ally = { id: number; y: number; hp: number };
type Threat = { id: number; x: number; y: number };

const GAME_DURATION = 15;
const ALLY_HP = 30;
const THREAT_DAMAGE = 10;

export function EscortGame({ onFinish }: Props) {
  const theme = useTheme();
  const [allies, setAllies] = useState<Ally[]>([
    { id: 0, y: 30, hp: ALLY_HP },
    { id: 1, y: 50, hp: ALLY_HP },
    { id: 2, y: 70, hp: ALLY_HP },
  ]);
  const [threats, setThreats] = useState<Threat[]>([]);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [finished, setFinished] = useState(false);
  const threatIdRef = useRef(0);

  useEffect(() => {
    const spawnTimer = setInterval(() => {
      setThreats((prev) => [
        ...prev,
        {
          id: threatIdRef.current++,
          x: 100,
          y: 20 + Math.random() * 60,
        },
      ]);
    }, 700);

    const tickTimer = setInterval(() => {
      setThreats((prev) => {
        const next: Threat[] = [];
        let hits: number[] = [];
        for (const t of prev) {
          const nx = t.x - 4;
          if (nx <= 10) {
            // Долетел до союзников — урон
            hits.push(t.y);
          } else {
            next.push({ ...t, x: nx });
          }
        }
        if (hits.length > 0) {
          setAllies((prevAllies) =>
            prevAllies.map((a) => {
              const hitY = hits.find((hy) => Math.abs(hy - a.y) < 15);
              return hitY !== undefined ? { ...a, hp: Math.max(0, a.hp - THREAT_DAMAGE) } : a;
            }),
          );
        }
        return next;
      });
    }, 100);

    const gameTimer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(spawnTimer);
          clearInterval(tickTimer);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(gameTimer);
      clearInterval(spawnTimer);
      clearInterval(tickTimer);
    };
  }, []);

  useEffect(() => {
    if (finished) return;
    const alive = allies.filter((a) => a.hp > 0).length;
    if (timeLeft <= 0) {
      setFinished(true);
      onFinish(alive > 0 ? 'win' : 'lose');
    } else if (alive === 0) {
      setFinished(true);
      onFinish('lose');
    }
  }, [timeLeft, allies, finished, onFinish]);

  function shoot(id: number) {
    setThreats((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText key="escort-title" type="subtitle">
        Сопровождение
      </ThemedText>
      <ThemedText key="escort-hint" type="small" themeColor="textSecondary">
        Сбивай угрозы. Не дай союзникам погибнуть.
      </ThemedText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText key={`escort-allies-${allies.filter((a) => a.hp > 0).length}`} type="smallBold" style={{ color: theme.success }}>
          Союзники: {allies.filter((a) => a.hp > 0).length}/3
        </ThemedText>
        <ThemedText key={`escort-time-${timeLeft}`} type="smallBold" style={{ color: theme.warning }}>
          ⏱ {timeLeft}с
        </ThemedText>
      </View>

      <View
        style={[
          styles.field,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}
      >
        {allies.map((a) => (
          <View
            key={a.id}
            style={[
              styles.ally,
              {
                top: `${a.y}%`,
                backgroundColor: a.hp > 0 ? theme.success : theme.backgroundSelected,
                borderColor: theme.success,
              },
            ]}
          >
            <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
              {a.hp}
            </ThemedText>
          </View>
        ))}
        {threats.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => shoot(t.id)}
            style={[
              styles.threat,
              { left: `${t.x}%`, top: `${t.y}%`, backgroundColor: theme.danger },
            ]}
          />
        ))}
      </View>

      {finished && (
        <ThemedText
          key={`escort-result-${allies.filter((a) => a.hp > 0).length}`}
          type="subtitle"
          style={{
            color: allies.filter((a) => a.hp > 0).length > 0 ? theme.success : theme.danger,
            textAlign: 'center',
          }}
        >
          {allies.filter((a) => a.hp > 0).length > 0 ? 'Союзники живы!' : 'Все погибли'}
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
  ally: {
    position: 'absolute',
    left: '10%',
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -15,
  },
  threat: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    marginLeft: -12,
    marginTop: -12,
  },
});