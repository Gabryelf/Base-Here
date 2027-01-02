// src/components/map/checkpoint-event-sheet.tsx
import { StyleSheet, View } from 'react-native';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { describeEvent, checkpointColor } from '@/game/event-engine';
import type { PathCheckpoint } from '@/game/types';
import { Spacing } from '@/constants/theme';

type Props = {
  visible: boolean;
  checkpoint: PathCheckpoint | null;
  onStartGame: () => void;
  onSkip: () => void;
};

export function CheckpointEventSheet({ visible, checkpoint, onStartGame, onSkip }: Props) {
  if (!checkpoint) return null;
  const info = describeEvent(checkpoint.event);
  const color = checkpointColor(checkpoint.kind);
  return (
    <Sheet visible={visible} onClose={onSkip}>
      <View style={{ gap: Spacing.three }}>
        <ThemedText key={`cp-title-${checkpoint.id}`} type="title" style={{ color }}>
          {info.title}
        </ThemedText>
        <ThemedText key={`cp-desc-${checkpoint.id}`} type="small" themeColor="textSecondary">
          {info.description}
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          <Button
            key="cp-skip"
            label="Пропустить"
            variant="ghost"
            onPress={onSkip}
            style={{ flex: 1 }}
          />
          <Button
            key="cp-start"
            label="Начать"
            onPress={onStartGame}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({});