// src/components/minigames/memory-game.tsx
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onFinish: (outcome: 'win' | 'lose') => void;
};

type Card = { id: number; symbol: string; matched: boolean; revealed: boolean };

const SYMBOLS = ['◈', '⚔', '♥', '★', '✦', '⚙', '🍖', '⛽'];
const TARGET_PAIRS = 4; // нужно собрать 4 пары
const MAX_ATTEMPTS = 10;

export function MemoryGame({ onFinish }: Props) {
  const theme = useTheme();
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    // Инициализация — 8 карт (4 пары)
    const symbols = SYMBOLS.slice(0, TARGET_PAIRS);
    const deck: Card[] = [];
    symbols.forEach((s, i) => {
      deck.push({ id: i * 2, symbol: s, matched: false, revealed: false });
      deck.push({ id: i * 2 + 1, symbol: s, matched: false, revealed: false });
    });
    // Перемешиваем
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setCards(deck);
  }, []);

  useEffect(() => {
    if (flipped.length === 2) {
      const [a, b] = flipped;
      const cardA = cards.find((c) => c.id === a);
      const cardB = cards.find((c) => c.id === b);
      if (!cardA || !cardB) return;
      if (cardA.symbol === cardB.symbol) {
        // Пара
        setCards((prev) =>
          prev.map((c) => (c.id === a || c.id === b ? { ...c, matched: true, revealed: true } : c)),
        );
        setMatched((m) => m + 1);
      } else {
        // Не пара — через 800 мс закрываем
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) => (c.id === a || c.id === b ? { ...c, revealed: false } : c)),
          );
        }, 800);
      }
      setAttempts((at) => at + 1);
      setFlipped([]);
    }
  }, [flipped, cards]);

  useEffect(() => {
    if (finished) return;
    if (matched >= TARGET_PAIRS) {
      setFinished(true);
      onFinish('win');
    } else if (attempts >= MAX_ATTEMPTS && matched < TARGET_PAIRS) {
      setFinished(true);
      onFinish('lose');
    }
  }, [matched, attempts, finished, onFinish]);

  function flip(id: number) {
    if (flipped.length >= 2) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.matched || card.revealed) return;
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, revealed: true } : c)));
    setFlipped((prev) => [...prev, id]);
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText key="memory-title" type="subtitle">
        Игра на память
      </ThemedText>
      <ThemedText key="memory-hint" type="small" themeColor="textSecondary">
        Открывай по 2 карты. Собери {TARGET_PAIRS} пар за {MAX_ATTEMPTS} попыток.
      </ThemedText>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ThemedText key={`memory-matched-${matched}`} type="smallBold" style={{ color: theme.success }}>
          Пары: {matched}/{TARGET_PAIRS}
        </ThemedText>
        <ThemedText key={`memory-attempts-${attempts}`} type="smallBold" style={{ color: theme.warning }}>
          Попытки: {attempts}/{MAX_ATTEMPTS}
        </ThemedText>
      </View>

      <View style={styles.grid}>
        {cards.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => flip(c.id)}
            style={[
              styles.card,
              {
                backgroundColor: c.matched
                  ? theme.success + '33'
                  : c.revealed
                    ? theme.accent + '33'
                    : theme.backgroundElement,
                borderColor: c.matched ? theme.success : c.revealed ? theme.accent : theme.border,
              },
            ]}
          >
            <ThemedText type="title" style={{ color: theme.text }}>
              {c.revealed || c.matched ? c.symbol : '?'}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      {finished && (
        <ThemedText
          key={`memory-result-${matched}`}
          type="subtitle"
          style={{ color: matched >= TARGET_PAIRS ? theme.success : theme.danger, textAlign: 'center' }}
        >
          {matched >= TARGET_PAIRS ? 'Победа!' : 'Поражение'}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  card: {
    width: 70,
    height: 90,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});