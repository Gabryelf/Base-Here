// src/components/battle/battle-hint-overlay.tsx
import { ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { CardDef } from '@/game/types';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  def: CardDef | null;
};

/**
 * Подсказка по выбранной карте.
 * Рендерится в отдельном слое — НЕ перекрывает поле.
 * Прижата к низу, ограничена по высоте (maxHeight: 160), контент скроллится.
 */
export function BattleHintOverlay({ def }: Props) {
  const theme = useTheme();
  if (!def) return null;

  const hints: string[] = [];
  if (def.onSummon !== 'none') hints.push(`При появлении: ${summarizeSummon(def.onSummon)}`);
  if (def.onDeath !== 'none') hints.push(`При гибели: ${summarizeDeath(def.onDeath)}`);
  if (def.spell !== 'none') hints.push(`Спел: ${summarizeSpell(def.spell)}`);
  if (def.skill !== 'none') hints.push(`Навык: ${summarizeSkill(def.skill)}`);
  hints.push(`Цель атаки: ${summarizePriority(def.priority)}`);
  if (def.alternative !== def.priority) {
    hints.push(`Иначе: ${summarizePriority(def.alternative)}`);
  }

  return (
    <View pointerEvents="none" style={styles.hintOverlay}>
      <View
        style={[
          styles.hintBox,
          {
            backgroundColor: theme.background + 'F2',
            borderColor: theme.border,
          },
        ]}
      >
        <ThemedText key={`hint-title-${def.id}`} type="smallBold" numberOfLines={1}>
          {def.name}
        </ThemedText>
        <ScrollView
          style={{ maxHeight: 110 }}
          contentContainerStyle={{ gap: 2 }}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          {hints.map((h, i) => (
            <ThemedText
              key={`hint-${def.id}-${i}`}
              type="caption"
              themeColor="textSecondary"
            >
              • {h}
            </ThemedText>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

function summarizeSummon(v: string): string {
  const map: Record<string, string> = {
    repair_base: '+3 hp слабейшей ячейке базы',
    summon_drone_if_alone: 'если рядом пусто — призвать дрона',
    shield_self: '+1 щит себе',
    shield_aura: '+1 щит соседям по строке',
  };
  return map[v] ?? v;
}
function summarizeDeath(v: string): string {
  const map: Record<string, string> = {
    return_to_deck: 'вернуться в колоду',
    draw_random: 'взять случайную карту',
    shuffle_from_discard: 'вернуть карту из сброса в колоду',
    heal_ally: 'вылечить союзника на 2',
  };
  return map[v] ?? v;
}
function summarizeSpell(v: string): string {
  const map: Record<string, string> = {
    double_strike: 'каждая вторая атака — двойной удар',
    pierce: 'игнорирует 1 защиты',
    aoe_side: 'задевает соседние столбцы',
    heal_self: 'лечится на 1 при атаке',
    snipe_back: 'бьёт в центральный столбец',
    shield_self: '+1 щит при появлении',
  };
  return map[v] ?? v;
}
function summarizeSkill(v: string): string {
  const map: Record<string, string> = {
    damage_aura: '+1 атаки соседям по строке',
    shield_aura: '+1 щит соседям по строке',
    scavenger: '+1 кредит при победе',
    veteran: 'быстрее получает звёзды',
    unyielding: 'не умирает с первого удара',
  };
  return map[v] ?? v;
}
function summarizePriority(v: string): string {
  const map: Record<string, string> = {
    base: 'база противника',
    strongest_avatar: 'сильнейший аватар врага',
    weakest_avatar: 'слабейший аватар врага',
    random_avatar: 'случайный аватар врага',
  };
  return map[v] ?? v;
}

const styles = StyleSheet.create({
  hintOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 800,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
  },
  hintBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: Spacing.two,
    gap: 2,
    maxWidth: 420,
    width: '100%',
    maxHeight: 160,
    overflow: 'hidden',
  },
});