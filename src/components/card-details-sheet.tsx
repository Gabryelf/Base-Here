// src/components/card-details-sheet.tsx
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
import { Icon } from '@/components/ui/icon';
import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CardInstance } from '@/game/types';

type Props = {
  visible: boolean;
  card: CardInstance | null;
  onClose: () => void;
  onUpgrade?: () => void;
  canUpgrade?: boolean;
};

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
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
    case 'base': return 'база противника';
    case 'strongest_avatar': return 'сильнейший аватар врага';
    case 'weakest_avatar': return 'слабейший аватар врага';
    case 'random_avatar': return 'случайный аватар врага';
    default: return p;
  }
}

export function CardDetailsSheet({ visible, card, onClose, onUpgrade, canUpgrade }: Props) {
  const theme = useTheme();
  if (!card) return null;
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const color = RARITY_COLOR[def.rarity] ?? theme.accent;
  const iconSource = getCardIcon(def.id);
  const hints: string[] = [];
  if (def.onSummon !== 'none') hints.push(`При появлении: ${describeTrigger(def.onSummon)}`);
  if (def.onDeath !== 'none') hints.push(`При гибели: ${describeTrigger(def.onDeath)}`);
  if (def.spell !== 'none') hints.push(`Спел: ${describeTrigger(def.spell)}`);
  if (def.skill !== 'none') hints.push(`Навык: ${describeTrigger(def.skill)}`);
  hints.push(`Цель атаки: ${describePriority(def.priority)}`);
  if (def.alternative !== def.priority) hints.push(`Иначе: ${describePriority(def.alternative)}`);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <View style={[styles.iconWrap, { backgroundColor: color + '22', borderColor: color }]}>
          {iconSource ? (
            <Image source={iconSource} style={styles.icon} contentFit="contain" />
          ) : (
            <ThemedText type="title" style={{ color }}>
              {def.name.charAt(0).toUpperCase()}
            </ThemedText>
          )}
        </View>
        <ThemedText key={`cd-name-${def.id}`} type="subtitle" numberOfLines={1} style={{ textAlign: 'center' }}>
          {def.name}
        </ThemedText>
        <View style={styles.statsRow}>
          <View style={[styles.statPill, { backgroundColor: theme.danger + '22' }]}>
            <Icon name="attack" size={20} color={theme.danger} />
            <ThemedText type="title" style={{ color: theme.danger, fontWeight: '700' }}>
              {def.attack}
            </ThemedText>
          </View>
          <View style={[styles.statPill, { backgroundColor: theme.success + '22' }]}>
            <Icon name="health" size={20} color={theme.success} />
            <ThemedText type="title" style={{ color: theme.success, fontWeight: '700' }}>
              {def.health}
            </ThemedText>
          </View>
        </View>
        <ThemedText key={`cd-desc-${def.id}`} type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
          {def.description}
        </ThemedText>
        <View style={styles.hintsBox}>
          {hints.map((h, i) => (
            <ThemedText key={`cd-hint-${def.id}-${i}`} type="caption" themeColor="textSecondary">
              • {h}
            </ThemedText>
          ))}
        </View>
        {card.stars > 0 && (
          <ThemedText key={`cd-stars-${card.stars}`} type="smallBold" style={{ color: theme.warning }}>
            ★ {card.stars}
          </ThemedText>
        )}
        {onUpgrade && (
          <Button
            key={`cd-upgrade-${canUpgrade ? 'on' : 'off'}`}
            label={canUpgrade ? 'Улучшить ✦1' : 'Улучшить нельзя'}
            disabled={!canUpgrade}
            onPress={onUpgrade}
            style={{ alignSelf: 'stretch' }}
          />
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: Spacing.three,
    alignItems: 'center',
  },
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
  statsRow: { flexDirection: 'row', gap: Spacing.three },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  hintsBox: {
    alignSelf: 'stretch',
    gap: 4,
    padding: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: '#00000022',
  },
});