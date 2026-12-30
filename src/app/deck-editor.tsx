// src/app/deck-editor.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { CARD_DEFS } from '@/game/starter-data';
import { DECK_MAX_SIZE, DECK_SIZE } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DraftSlot = {
  token: string;      // уникальный ключ слота
  instanceId: string; // ссылка на CardInstance
};

let tokenCounter = 0;
function nextToken(): string {
  tokenCounter += 1;
  return `tok_${Date.now().toString(36)}_${tokenCounter}`;
}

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
      <View
        style={[
          styles.root,
          {
            backgroundColor: theme.background,
            paddingTop: insets.top + Spacing.four,
            padding: Spacing.four,
          },
        ]}
      >
        <Panel>
          <ThemedText key="nf-title" type="subtitle">
            Колода не найдена
          </ThemedText>
          <ThemedText key="nf-desc" type="small" themeColor="textSecondary">
            Возможно, её удалили. Вернись к списку колод.
          </ThemedText>
        </Panel>
        <View style={{ height: Spacing.four }} />
        <Button label="Назад" onPress={() => router.back()} />
      </View>
    );
  }

  // Копии, доступные в коллекции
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
    updateDeck(
      deck!.id,
      draft.map((s) => s.instanceId),
    );
    renameDeck(deck!.id, name);
    router.back();
  }

  function cancel() {
    router.back();
  }

  // Группы для отображения в коллекции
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
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + Spacing.three,
            borderBottomColor: theme.border,
            backgroundColor: theme.backgroundElement,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <ThemedText key="editor-label" type="caption" themeColor="textSecondary">
            Редактор колоды
          </ThemedText>
          <ThemedText key={`deck-name-${name}`} type="subtitle">
            {name}
          </ThemedText>
        </View>
        <ThemedText
          key={`deck-count-${deckCount}`}
          type="subtitle"
          style={{
            color: isReady ? theme.success : theme.warning,
          }}
        >
          {deckCount}/{DECK_MAX_SIZE}
        </ThemedText>
      </View>

      <View style={styles.slotsSection}>
        <ThemedText
          key="slots-title"
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionTitle}
        >
          Колода ({DECK_SIZE}–{DECK_MAX_SIZE})
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.slotsRow}
        >
          {Array.from({ length: DECK_MAX_SIZE }).map((_, i) => {
            const slot = draft[i];
            if (!slot) {
              return (
                <View
                  key={`empty-slot-${i}`}
                  style={[
                    styles.slot,
                    { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                  ]}
                >
                  <ThemedText
                    key={`empty-slot-label-${i}`}
                    type="caption"
                    themeColor="textSecondary"
                  >
                    {i + 1}
                  </ThemedText>
                </View>
              );
            }
            const inst = collection.find((c) => c.instanceId === slot.instanceId);
            const def = inst ? CARD_DEFS[inst.defId] : undefined;
            if (!def) {
              return (
                <View
                  key={`bad-slot-${slot.token}`}
                  style={[
                    styles.slot,
                    { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                  ]}
                />
              );
            }
            return (
              <Pressable
                key={slot.token}
                onPress={() => removeSlot(slot.token)}
                style={styles.slotWrap}
              >
                <View
                  style={[
                    styles.slotFilled,
                    { backgroundColor: theme.accent, borderColor: theme.accent },
                  ]}
                >
                  <ThemedText
                    key={`slot-name-${slot.token}`}
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                    numberOfLines={2}
                  >
                    {def.name}
                  </ThemedText>
                  <ThemedText
                    key={`slot-stats-${slot.token}`}
                    type="caption"
                    style={{ color: theme.accentText }}
                  >
                    ⚔{def.attack} ♥{def.health}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.collectionContent}>
        <ThemedText
          key="collection-title"
          type="caption"
          themeColor="textSecondary"
          style={styles.sectionTitle}
        >
          Коллекция
        </ThemedText>
        {defGroups.length === 0 && (
          <Panel>
            <ThemedText key="empty" type="small" themeColor="textSecondary">
              Коллекция пуста.
            </ThemedText>
          </Panel>
        )}
        {defGroups.map(({ defId, totalCopies, inDeck }) => {
          const def = CARD_DEFS[defId];
          if (!def) return null;
          const canAdd = inDeck < totalCopies && draft.length < DECK_MAX_SIZE;
          return (
            <Pressable
              key={defId}
              onPress={() => addCard(defId)}
              disabled={!canAdd}
              style={({ pressed }) => [
                styles.cardRow,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                  opacity: canAdd ? (pressed ? 0.8 : 1) : 0.5,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <ThemedText key={`c-name-${defId}`} type="smallBold">
                  {def.name}
                </ThemedText>
                <ThemedText
                  key={`c-stats-${defId}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  ⚔{def.attack} ♥{def.health} · {def.rarity} · {def.description}
                </ThemedText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <ThemedText key={`c-count-${defId}-${inDeck}`} type="smallBold">
                  {inDeck}/{totalCopies}
                </ThemedText>
                {canAdd && (
                  <ThemedText
                    key={`c-plus-${defId}`}
                    type="caption"
                    style={{ color: theme.success, fontWeight: '700' }}
                  >
                    +
                  </ThemedText>
                )}
              </View>
            </Pressable>
          );
        })}
        <View style={{ height: Spacing.seven }} />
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
        <Button label="Отмена" variant="ghost" onPress={cancel} style={{ flex: 1 }} />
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
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.three,
  },
  slotsSection: {
    paddingTop: Spacing.three,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    fontWeight: '700',
  },
  slotsRow: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  slot: {
    width: 70,
    height: 90,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotWrap: {},
  slotFilled: {
    width: 70,
    height: 90,
    borderRadius: Radius.md,
    borderWidth: 2,
    padding: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectionContent: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
  },
});