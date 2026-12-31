// src/components/minigames/minigame-sheet.tsx
import { StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { ThemedText } from '@/components/themed-text';
import { RaceGame } from './race-game';
import { BattleGame } from './battle-game';
import { MemoryGame } from './memory-game';
import { DefendGame } from './defend-game';
import { EscortGame } from './escort-game';
import type { EventKind } from '@/game/types';
import { Spacing } from '@/constants/theme';

type Props = {
  visible: boolean;
  event: EventKind | null;
  onFinish: (outcome: 'win' | 'lose') => void;
};

export function MinigameSheet({ visible, event, onFinish }: Props) {
  if (!visible || !event) return null;
  return (
    <Sheet visible={visible} onClose={() => onFinish('lose')} centered>
      <View style={{ padding: Spacing.four, gap: Spacing.three }}>
        {event === 'race' && <RaceGame onFinish={onFinish} />}
        {event === 'battle' && <BattleGame onFinish={onFinish} />}
        {event === 'negotiation' && <MemoryGame onFinish={onFinish} />}
        {event === 'trade' && <MemoryGame onFinish={onFinish} />}
        {event === 'defend' && <DefendGame onFinish={onFinish} />}
        {event === 'escort' && <EscortGame onFinish={onFinish} />}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({});