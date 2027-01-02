// src/components/hero/hero-details-sheet.tsx
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useProfileStore } from '@/game/store';
import { getHeroIcon } from '@/game/icon-config';
import { Spacing, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HeroDef } from '@/game/types';

type Props = {
  visible: boolean;
  hero: HeroDef | null;
  onClose: () => void;
  onActivate: (heroId: string) => void;
};

export function HeroDetailsSheet({ visible, hero, onClose, onActivate }: Props) {
  const theme = useTheme();
  const heroes = useProfileStore((s) => s.profile.heroes);
  const activeHeroId = useProfileStore((s) => s.profile.activeHeroId);
  const decks = useProfileStore((s) => s.profile.decks);

  if (!hero) return null;
  const state = heroes.find((h) => h.heroId === hero.id);
  const unlocked = state?.unlocked ?? false;
  const isActive = activeHeroId === hero.id;
  const deck = decks.find((d) => d.heroId === hero.id);
  const iconSource = getHeroIcon(hero.id);

  const passiveDesc =
    hero.passive.type === 'none'
      ? 'нет'
      : hero.passive.type === 'attack_bonus'
        ? `+${hero.passive.value} атаки всем аватарам`
        : `+${hero.passive.value} hp каждой ячейке базы`;

  return (
    <Sheet visible={visible} onClose={onClose} centered>
      <View style={styles.root}>
        <View style={styles.topBar}>
          <ThemedText type="subtitle" style={{ flex: 1 }} numberOfLines={1}>
            {hero.name}
          </ThemedText>
          <Button label="✕" variant="ghost" onPress={onClose} style={styles.closeBtn} />
        </View>

        <View style={styles.body}>
          <View
            style={[
              styles.iconWrap,
              { borderColor: unlocked ? theme.accent : theme.border, opacity: unlocked ? 1 : 0.45 },
            ]}
          >
            {iconSource ? (
              <Image source={iconSource} style={styles.icon} contentFit="contain" />
            ) : (
              <ThemedText type="title" style={{ fontSize: 64 }}>
                {unlocked ? '👤' : '🔒'}
              </ThemedText>
            )}
          </View>

          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
            {hero.description}
          </ThemedText>

          <View style={styles.infoBox}>
            <ThemedText type="caption" themeColor="textSecondary">
              Пассивка: {passiveDesc}
            </ThemedText>
            {deck && (
              <ThemedText type="caption" themeColor="textSecondary">
                Колода: {deck.cardInstanceIds.length}/30 {deck.cardInstanceIds.length < 10 ? '(не готова)' : ''}
              </ThemedText>
            )}
            {!unlocked && (
              <ThemedText type="caption" style={{ color: theme.warning }}>
                Не открыт. Собери 5 разных карт редкости «{hero.unlockRarity}».
              </ThemedText>
            )}
          </View>

          {unlocked && !isActive && (
            <Button label="Нанять" onPress={() => onActivate(hero.id)} style={{ alignSelf: 'stretch' }} />
          )}
          {isActive && (
            <ThemedText type="smallBold" style={{ color: theme.success }}>
              Активный герой
            </ThemedText>
          )}
          <Button label="Закрыть" variant="ghost" onPress={onClose} style={{ alignSelf: 'stretch' }} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '95%',
    maxWidth: 460,
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: '#00000022',
  },
  closeBtn: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    minWidth: 32,
  },
  body: {
    padding: Spacing.four,
    gap: Spacing.three,
    alignItems: 'center',
  },
  iconWrap: {
    width: 150,
    height: 150,
    borderRadius: Radius.xl,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: '100%', height: '100%' },
  infoBox: {
    alignSelf: 'stretch',
    gap: 4,
    padding: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: '#00000022',
  },
});