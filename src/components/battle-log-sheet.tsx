// src/components/battle-log-sheet.tsx
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import type { BattleLogEntry } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  log: BattleLogEntry[];
  onClose: () => void;
};

const TYPE_COLOR: Record<string, string> = {
  turn_start: '#5b9dff',
  cast: '#a855f7',
  attack_base: '#f59e0b',
  attack_avatar: '#ef4444',
  death: '#ef4444',
  trigger: '#22c55e',
  info: '#94a3b8',
  winner: '#22c55e',
};

export function BattleLogSheet({ visible, log, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView | null>(null);

  // Автоскролл в конец при открытии и при новых записях
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
    }, 50);
    return () => clearTimeout(t);
  }, [visible, log.length]);

  if (!visible) return null;

  // Группировка по ходам
  const grouped = new Map<number, BattleLogEntry[]>();
  for (const e of log) {
    const arr = grouped.get(e.turn) ?? [];
    arr.push(e);
    grouped.set(e.turn, arr);
  }
  const turns = Array.from(grouped.keys()).sort((a, b) => a - b);

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.backdrop,
        { paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.two },
      ]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.background,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Заголовок */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.backgroundElement,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <ThemedText key="log-title" type="subtitle">
            Лог боя
          </ThemedText>
          <Pressable
            onPress={onClose}
            style={[
              styles.closeBtn,
              { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
            ]}
          >
            <ThemedText key="log-close" type="smallBold">
              Закрыть
            </ThemedText>
          </Pressable>
        </View>

        {/* Список */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: Spacing.three, gap: Spacing.two }}
        >
          {turns.length === 0 && (
            <ThemedText key="log-empty" type="small" themeColor="textSecondary">
              Пока пусто. Сделай ход — события появятся.
            </ThemedText>
          )}
          {turns.map((turn) => (
            <View key={`turn-${turn}`} style={{ gap: Spacing.one }}>
              <ThemedText
                key={`turn-header-${turn}`}
                type="smallBold"
                style={{ color: theme.accent, marginTop: Spacing.two }}
              >
                Ход {turn}
              </ThemedText>
              {grouped.get(turn)!.map((entry) => (
                <View
                  key={entry.id}
                  style={[
                    styles.entryRow,
                    {
                      backgroundColor:
                        entry.side === 'player'
                          ? theme.accent + '11'
                          : theme.danger + '11',
                      borderLeftColor:
                        TYPE_COLOR[entry.type] ?? theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    key={`entry-text-${entry.id}`}
                    type="small"
                    style={{ color: theme.text }}
                  >
                    {entry.text}
                  </ThemedText>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: '#000000cc',
    paddingHorizontal: Spacing.four,
    zIndex: 1800,
  },
  card: {
    flex: 1,
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderBottomWidth: 1,
  },
  closeBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  entryRow: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: 6,
    borderLeftWidth: 3,
  },
});