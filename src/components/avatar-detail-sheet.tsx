// src/components/avatar-detail-sheet.tsx
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
import { Icon } from '@/components/ui/icon';
import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

type Props = {
  visible: boolean;
  defId: string | null;
  currentAtk?: number;
  currentHp?: number;
  onClose: () => void;
};

function describeTrigger(value: string): string {
  const map: Record<string, string> = {
    repair_base: '+3 hp слабейшей ячейке базы',
    summon_drone_if_alone: 'если рядом пусто — призвать дрона',
    shield_self: '+1 щит себе',
    shield_aura: '+1 щит соседям по строке',
    return_to_deck: 'вернуться в колоду',
    draw_random: 'взять случайную карту',
    shuffle_from_discard: 'вернуть карту из сброса в колоду',
    heal_ally: 'вылечить союзника на 2',
    double_strike: 'каждая вторая атака — двойной удар',
    pierce: 'игнорирует 1 защиты',
    aoe_side: 'задевает соседние столбцы',
    heal_self: 'лечится на 1 при атаке',
    snipe_back: 'бьёт в центральный столбец',
    damage_aura: '+1 атаки соседям по строке',
    scavenger: '+1 кредит при победе',
    veteran: 'быстрее получает звёзды',
    unyielding: 'не умирает с первого удара',
  };
  return map[value] ?? value;
}

function describePriority(p: string): string {
  switch (p) {
    case 'base':
      return 'база противника';
    case 'strongest_avatar':
      return 'сильнейший аватар врага';
    case 'weakest_avatar':
      return 'слабейший аватар врага';
    case 'random_avatar':
      return 'случайный аватар врага';
    default:
      return p;
  }
}

export function AvatarDetailSheet({
  visible,
  defId,
  currentAtk,
  currentHp,
  onClose,
}: Props) {
  const theme = useTheme();
  const def = defId ? CARD_DEFS[defId] : null;
  if (!def) return null;
  const color = RARITY_COLOR[def.rarity] ?? theme.accent;
  const iconSource = getCardIcon(def.id);

  const hints: string[] = [];
  if (def.onSummon !== 'none') hints.push(`При появлении: ${describeTrigger(def.onSummon)}`);
  if (def.onDeath !== 'none') hints.push(`При гибели: ${describeTrigger(def.onDeath)}`);
  if (def.spell !== 'none') hints.push(`Спел: ${describeTrigger(def.spell)}`);
  if (def.skill !== 'none') hints.push(`Навык: ${describeTrigger(def.skill)}`);
  hints.push(`Цель атаки: ${describePriority(def.priority)}`);
  if (def.alternative !== def.priority) {
    hints.push(`Иначе: ${describePriority(def.alternative)}`);
  }

  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={{ padding: Spacing.four, gap: Spacing.three, alignItems: 'center' }}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: color + '22', borderColor: color },
          ]}
        >
          {iconSource ? (
            <Image source={iconSource} style={styles.icon} contentFit="contain" />
          ) : (
            <ThemedText type="title" style={{ color }}>
              {def.name.charAt(0).toUpperCase()}
            </ThemedText>
          )}
        </View>
        <ThemedText key={`title-${def.id}`} type="subtitle">
          {def.name}
        </ThemedText>
        <ThemedText key={`rarity-${def.id}`} type="caption" style={{ color }}>
          {def.rarity.toUpperCase()}
        </ThemedText>
        <View style={styles.statsRow}>
          <View style={[styles.statPill, { backgroundColor: theme.danger + '22' }]}>
            <Icon name="attack" size={14} color={theme.danger} />
            <ThemedText type="smallBold" style={{ color: theme.danger }}>
              {currentAtk ?? def.attack}
            </ThemedText>
          </View>
          <View style={[styles.statPill, { backgroundColor: theme.success + '22' }]}>
            <Icon name="health" size={14} color={theme.success} />
            <ThemedText type="smallBold" style={{ color: theme.success }}>
              {currentHp ?? def.health}
            </ThemedText>
          </View>
        </View>
        <ThemedText key={`desc-${def.id}`} type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {def.description}
        </ThemedText>
        <View style={{ alignSelf: 'stretch', gap: 4 }}>
          {hints.map((h, i) => (
            <ThemedText
              key={`hint-${def.id}-${i}`}
              type="caption"
              themeColor="textSecondary"
            >
              • {h}
            </ThemedText>
          ))}
        </View>
        <Pressable
          onPress={onClose}
          style={[
            styles.closeBtn,
            { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
          ]}
        >
          <ThemedText key="close" type="smallBold">
            Закрыть
          </ThemedText>
        </Pressable>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    width: 140,
    height: 140,
    borderRadius: Radius.xl,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: '100%', height: '100%' },
  statsRow: { flexDirection: 'row', gap: Spacing.two },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  closeBtn: {
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
});