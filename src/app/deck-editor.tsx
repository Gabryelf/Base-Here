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
import { DECK_SIZE } from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function DeckEditorScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const deck = useProfileStore((s) => s.profile.decks.find((d) => d.id === id));
  const collection = useProfileStore((s) => s.profile.collection);
  const updateDeck = useProfileStore((s) => s.updateDeck);
  const renameDeck = useProfileStore((s) => s.renameDeck);

  // Локальный черновик, чтобы можно было отменить правки
  const [draft, setDraft] = useState<string[]>(() => deck?.cardInstanceIds ?? []);
  const [name, setName] = useState(deck?.name ?? '');

  const dirty = useMemo(() => {
    if (!deck) return false;
    const sameCards =
      draft.length === deck.cardInstanceIds.length &&
      draft.every((v, i) => v === deck.cardInstanceIds[i]);
    return !sameCards || name.trim() !== deck.name;
  }, [draft, name, deck]);

  if (!deck) {
    return (
      <View style={[styles.root, { backgroundColor: theme.background, paddingTop: insets.top + Spacing.four, padding: Spacing.four }]}>
        <Panel>
          <ThemedText type="subtitle">Колода не найдена</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Возможно, её удалили. Вернись к списку колод.
          </ThemedText>
        </Panel>
        <View style={{ height: Spacing.four }} />
        <Button label="Назад" onPress={() => router.back()} />
      </View>
    );
  }

  // Сколько копий каждой карты уже в черновике
  const usedByDef: Record<string, number> = {};
  for (const instId of draft) {
    const inst = collection.find((c) => c.instanceId === instId);
    if (!inst) continue;
    usedByDef[inst.defId] = (usedByDef[inst.defId] ?? 0) + 1;
  }

  // Сколько копий каждой карты доступно в коллекции (сумма copies по defId)
  const availableByDef: Record<string, number> = {};
  for (const inst of collection) {
    availableByDef[inst.defId] = (availableByDef[inst.defId] ?? 0) + inst.copies;
  }

  function addCard(defId: string) {
    if (draft.length >= DECK_SIZE) return;
    const used = usedByDef[defId] ?? 0;
    const avail = availableByDef[defId] ?? 0;
    if (used >= avail) return;
    // Берём первый экземпляр этого defId, который ещё не выбран (или можно выбрать несколько)
    // Простая модель: instanceId не важен, храним defId-ы как псевдо-инстансы
    // Но у нас Deck хранит cardInstanceIds. Сделаем так: добавляем копию того instanceId,
    // которого ещё нет в draft, но с учётом copies.
    // Упростим: draft хранит instanceId. Для карты с copies > 1 мы всё равно добавим один instanceId.
    // Чтобы можно было положить 3 копии одного инстанса — используем клонированные id.
    const inst = collection.find((c) => c.defId === defId);
    if (!inst) return;
    // создаём уникальный draft-ключ: instanceId + суффикс копии
    const usedOfInst = draft.filter((x) => x.startsWith(inst.instanceId)).length;
    const maxOfInst = inst.copies;
    if (usedOfInst >= maxOfInst) return;
    const key = usedOfInst === 0 ? inst.instanceId : `${inst.instanceId}#${usedOfInst}`;
    setDraft((prev) => [...prev, key]);
  }

  function removeCardAt(index: number) {
    setDraft((prev) => prev.filter((_, i) => i !== index));
  }

  function save() {
    updateDeck(deck!.id, draft);
    renameDeck(deck!.id, name);
    router.back();
  }

  function cancel() {
    router.back();
  }

  // Группируем коллекцию по defId для отображения
  const defGroups = useMemo(() => {
    const map = new Map<string, { defId: string; totalCopies: number; inDeck: number }>();
    for (const inst of collection) {
      const existing = map.get(inst.defId);
      if (existing) {
        existing.totalCopies += inst.copies;
      } else {
        map.set(inst.defId, {
          defId: inst.defId,
          totalCopies: inst.copies,
          inDeck: 0,
        });
      }
    }
    for (const key of draft) {
      const baseId = key.split('#')[0];
      const inst = collection.find((c) => c.instanceId === baseId);
      if (inst) {
        const g = map.get(inst.defId);
        if (g) g.inDeck += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      (CARD_DEFS[a.defId]?.name ?? '').localeCompare(CARD_DEFS[b.defId]?.name ?? ''),
    );
  }, [collection, draft]);

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      {/* Верхняя панель */}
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
          <ThemedText type="caption" themeColor="textSecondary">
            Редактор колоды
          </ThemedText>
          <Pressable onPress={() => {/* переименование — пока просто текст */}}>
            <ThemedText type="subtitle">{name}</ThemedText>
          </Pressable>
        </View>
        <ThemedText
          type="subtitle"
          style={{
            color: draft.length === DECK_SIZE ? theme.success : theme.warning,
          }}
        >
          {draft.length}/{DECK_SIZE}
        </ThemedText>
      </View>

      {/* Слоты колоды */}
      <View style={styles.slotsSection}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.sectionTitle}>
          Колода
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.slotsRow}
        >
          {Array.from({ length: DECK_SIZE }).map((_, i) => {
            const key = draft[i];
            const baseId = key?.split('#')[0];
            const inst = baseId ? collection.find((c) => c.instanceId === baseId) : undefined;
            const def = inst ? CARD_DEFS[inst.defId] : undefined;
            if (!def) {
              return (
                <View
                  key={i}
                  style={[
                    styles.slot,
                    { borderColor: theme.border, backgroundColor: theme.backgroundElement },
                  ]}
                >
                  <ThemedText type="caption" themeColor="textSecondary">
                    {i + 1}
                  </ThemedText>
                </View>
              );
            }
            return (
              <Pressable key={i} onPress={() => removeCardAt(i)} style={styles.slotWrap}>
                <View
                  style={[
                    styles.slotFilled,
                    { backgroundColor: theme.accent, borderColor: theme.accent },
                  ]}
                >
                  <ThemedText
                    type="caption"
                    style={{ color: theme.accentText, fontWeight: '700' }}
                    numberOfLines={2}
                  >
                    {def.name}
                  </ThemedText>
                  {def.kind === 'avatar' && (
                    <ThemedText type="caption" style={{ color: theme.accentText }}>
                      ⚔{def.attack} ♥{def.health}
                    </ThemedText>
                  )}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Коллекция */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.collectionContent}>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.sectionTitle}>
          Коллекция
        </ThemedText>
        {defGroups.length === 0 && (
          <Panel>
            <ThemedText type="small" themeColor="textSecondary">
              Коллекция пуста.
            </ThemedText>
          </Panel>
        )}
        {defGroups.map(({ defId, totalCopies, inDeck }) => {
          const def = CARD_DEFS[defId];
          if (!def) return null;
          const canAdd = inDeck < totalCopies && draft.length < DECK_SIZE;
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
                <ThemedText type="smallBold">{def.name}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {def.kind === 'avatar' ? `⚔${def.attack} ♥${def.health}` : 'Событие'} ·{' '}
                  {def.rarity} · {def.description}
                </ThemedText>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <ThemedText type="smallBold">
                  {inDeck}/{totalCopies}
                </ThemedText>
                {canAdd && (
                  <ThemedText type="caption" style={{ color: theme.success, fontWeight: '700' }}>
                    +
                  </ThemedText>
                )}
              </View>
            </Pressable>
          );
        })}
        <View style={{ height: Spacing.seven }} />
      </ScrollView>

      {/* Нижняя панель действий */}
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