// src/app/(tabs)/decks.tsx
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';

export default function DecksScreen() {
  const decks = useProfileStore((s) => s.profile.decks);
  const activeId = useProfileStore((s) => s.profile.activeDeckId);

  return (
    <ScreenShell title="Колоды">
      {decks.map((d) => (
        <Panel key={d.id}>
          <ThemedText type="subtitle">
            {d.name} {d.id === activeId ? '· активная' : ''}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Карт в колоде: {d.cardInstanceIds.length}
          </ThemedText>
        </Panel>
      ))}
      <Panel>
        <ThemedText type="small" themeColor="textSecondary">
          В v0.0.2 здесь появится редактор колоды: добавление/удаление карт, выбор активной колоды.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}