// src/app/deck-editor.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { CardTile } from '@/components/card-tile';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import { getCardIcon } from '@/game/card-icons';
import { DECK_MAX_SIZE, DECK_SIZE } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DraftSlot = {
  token: string;
  instanceId: string;
};
let tokenCounter = 0;
function nextToken(): string {
  tokenCounter += 1;
  return `tok_${Date.now().toString(36)}_${tokenCounter}`;
}

const RARITY_COLOR: Record<string, string> = {
  legendary: '#ffb300',
  epic: '#a855f7',
  rare: '#3b82f6',
  common: '#94a3b8',
};

export default function DeckEditorScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const deck = useProfileStore((s) => s.profile.decks.find((d) => d.id === id));
  const collection = useProfileStore((s) => s.profile.collection);
  const updateDeck = useProfileStore((s) => s.updateDeck);
  const renameDeck = useProfileStore((s) => s.renameDeck);

  const [draft, setDraft] = useState<DraftSlot[]>(() =>
    (deck?.cardInstanceIds ?? []).map((instanceId) => ({
      token: nextToken(),
      instanceId,
    })),
  );
  const [name, setName] = useState(deck?.name ?? '');

  const dirty = useMemo(() => {
    if (!deck) return false;
    const draftIds = draft.map((d) => d.instanceId);
    const sameCards =
      draftIds.length === deck.cardInstanceIds.length &&
      draftIds.every((v, i) => v === deck.cardInstanceIds[i]);
    return !sameCards || name.trim() !== deck.name;
  }, [draft, name, deck]);

  if (!deck) {
    return (
      <View style={[styles.root, { padding: Spacing.four }]}>
        <Panel>
          <ThemedText type="subtitle">Колода не найдена</ThemedText>
        </Panel>
        <Button label="Назад" onPress={() => router.back()} />
      </View>
    );
  }

  const availableByDef: Record<string, number> = {};
  for (const inst of collection) {
    availableByDef[inst.defId] = (availableByDef[inst.defId] ?? 0) + inst.copies;
  }

  function usedInDraft(defId: string): number {
    let n = 0;
    for (const slot of draft) {
      const inst = collection.find((c) => c.instanceId === slot.instanceId);
      if (inst?.defId === defId) n++;
    }
    return n;
  }

  function addCard(defId: string) {
    if (draft.length >= DECK_MAX_SIZE) return;
    const used = usedInDraft(defId);
    const avail = availableByDef[defId] ?? 0;
    if (used >= avail) return;
    const inst = collection.find((c) => c.defId === defId);
    if (!inst) return;
    setDraft((prev) => [...prev, { token: nextToken(), instanceId: inst.instanceId }]);
  }

  function removeSlot(token: string) {
    setDraft((prev) => prev.filter((s) => s.token !== token));
  }

  function save() {
    updateDeck(deck!.id, draft.map((s) => s.instanceId));
    renameDeck(deck!.id, name);
    router.back();
  }

  const defGroups = useMemo(() => {
    const map = new Map<string, { defId: string; totalCopies: number; inDeck: number }>();
    for (const inst of collection) {
      const existing = map.get(inst.defId);
      if (existing) existing.totalCopies += inst.copies;
      else map.set(inst.defId, { defId: inst.defId, totalCopies: inst.copies, inDeck: 0 });
    }
    for (const slot of draft) {
      const inst = collection.find((c) => c.instanceId === slot.instanceId);
      if (!inst) continue;
      const g = map.get(inst.defId);
      if (g) g.inDeck += 1;
    }
    return Array.from(map.values()).sort((a, b) =>
      (CARD_DEFS[a.defId]?.name ?? '').localeCompare(CARD_DEFS[b.defId]?.name ?? ''),
    );
  }, [collection, draft]);

  const deckCount = draft.length;
  const isReady = deckCount >= DECK_SIZE && deckCount <= DECK_MAX_SIZE;

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + Spacing.two,
            borderBottomColor: theme.border,
            backgroundColor: theme.backgroundElement,
          },
        ]}
      >
        <ThemedText key={`deck-name-${name}`} type="subtitle" style={{ flex: 1 }} numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText
          key={`deck-count-${deckCount}`}
          type="subtitle"
          style={{ color: isReady ? theme.success : theme.warning }}
        >
          {deckCount}/{DECK_MAX_SIZE}
        </ThemedText>
      </View>

      {/* Слоты колоды — горизонтальный скролл, карты с иконками */}
      <ScrollView
        horizontal
        style={{ maxHeight: 96 }}
        contentContainerStyle={styles.slotsRow}
        showsHorizontalScrollIndicator={false}
      >
        {Array.from({ length: DECK_MAX_SIZE }).map((_, i) => {
          const slot = draft[i];
          if (!slot) {
            return (
              <View key={`empty-${i}`} style={[styles.slotEmpty, { borderColor: theme.border }]}>
                <ThemedText type="caption" themeColor="textSecondary">
                  {i + 1}
                </ThemedText>
              </View>
            );
          }
          const inst = collection.find((c) => c.instanceId === slot.instanceId);
          const def = inst ? CARD_DEFS[inst.defId] : undefined;
          if (!def) return null;
          const color = RARITY_COLOR[def.rarity] ?? theme.accent;
          const iconSource = getCardIcon(def.id);
          return (
            <Pressable
              key={slot.token}
              onPress={() => removeSlot(slot.token)}
              style={[styles.slotFilled, { borderColor: color }]}
            >
              <View style={[styles.slotIconWrap, { backgroundColor: color + '22' }]}>
                {iconSource ? (
                  <Image source={iconSource} style={styles.slotIcon} contentFit="contain" />
                ) : (
                  <ThemedText type="caption" style={{ color }}>
                    {def.name.charAt(0).toUpperCase()}
                  </ThemedText>
                )}
              </View>
              <ThemedText
                type="caption"
                style={{ fontSize: 8, color: theme.text, fontWeight: '700' }}
                numberOfLines={1}
              >
                {def.name}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Коллекция — сетка CardTile с иконками */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.collectionContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grid}>
          {defGroups.map(({ defId, totalCopies, inDeck }) => {
            const def = CARD_DEFS[defId];
            if (!def) return null;
            const canAdd = inDeck < totalCopies && draft.length < DECK_MAX_SIZE;
            const inst = collection.find((c) => c.defId === defId);
            if (!inst) return null;
            return (
              <View key={defId} style={styles.gridCell}>
                <CardTile
                  card={{ ...inst, copies: totalCopies }}
                  onPress={() => addCard(defId)}
                  disabled={!canAdd}
                />
                <View
                  style={[
                    styles.badgeCount,
                    { backgroundColor: inDeck > 0 ? theme.accent : theme.backgroundSelected },
                  ]}
                >
                  <ThemedText type="caption" style={{ color: '#fff', fontWeight: '700' }}>
                    {inDeck}/{totalCopies}
                  </ThemedText>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: insets.bottom + Spacing.three,
            borderTopColor: theme.border,
            backgroundColor: theme.backgroundElement,
          },
        ]}
      >
        <Button label="Отмена" variant="ghost" onPress={() => router.back()} style={{ flex: 1 }} />
        <Button
          key={`save-${dirty ? 'on' : 'off'}`}
          label="Сохранить"
          onPress={save}
          disabled={!dirty}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  slotsRow: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  slotEmpty: {
    width: 64,
    height: 84,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    width: 64,
    height: 84,
    borderRadius: Radius.md,
    borderWidth: 2,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    backgroundColor: 'transparent',
  },
  slotIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slotIcon: { width: 40, height: 40 },
  collectionContent: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    justifyContent: 'space-between',
  },
  gridCell: { width: '23%', position: 'relative' },
  badgeCount: {
    position: 'absolute',
    top: 2,
    right: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
    minWidth: 26,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
  },
});