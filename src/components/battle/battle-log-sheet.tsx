// src/components/battle/battle-log-sheet.tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import type { BattleLogEntry } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  visible: boolean;
  log: BattleLogEntry[];
  onClose: () => void;
};

type Filter = 'all' | 'player' | 'enemy';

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
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 50);
    return () => clearTimeout(t);
  }, [visible, log.length]);

  if (!visible) return null;

  const filtered = filter === 'all' ? log : log.filter((e) => e.side === filter);
  const grouped = new Map<number, BattleLogEntry[]>();
  for (const e of filtered) {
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
      <View style={[styles.card, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: theme.backgroundElement, borderBottomColor: theme.border },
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

        <View
          style={[
            styles.filtersRow,
            { borderBottomColor: theme.border, backgroundColor: theme.backgroundElement },
          ]}
        >
          {(['all', 'player', 'enemy'] as Filter[]).map((f) => {
            const active = filter === f;
            const label = f === 'all' ? 'Все' : f === 'player' ? 'Мои' : 'Врага';
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[
                  styles.filterBtn,
                  {
                    backgroundColor: active ? theme.accent : theme.backgroundSelected,
                    borderColor: theme.border,
                  },
                ]}
              >
                <ThemedText
                  key={`filter-${f}-${active}`}
                  type="caption"
                  style={{ color: active ? theme.accentText : theme.text, fontWeight: '700' }}
                >
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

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
                        entry.side === 'player' ? theme.accent + '11' : theme.danger + '11',
                      borderLeftColor: TYPE_COLOR[entry.type] ?? theme.border,
                    },
                  ]}
                >
                  <ThemedText key={`entry-text-${entry.id}`} type="small">
                    {entry.text}
                  </ThemedText>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>

        {/* Дублирующая кнопка «Закрыть» внизу — для надёжности */}
        <View style={[styles.footer, { borderTopColor: theme.border }]}>
          <Button label="Закрыть" onPress={onClose} style={{ flex: 1 }} />
        </View>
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
  filtersRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.two,
    borderBottomWidth: 1,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  entryRow: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: 6,
    borderLeftWidth: 3,
  },
  footer: {
    padding: Spacing.three,
    borderTopWidth: 1,
  },
});