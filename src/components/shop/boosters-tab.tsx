// src/components/shop/boosters-tab.tsx
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { BOOSTER_DEFS, CARD_DEFS } from '@/game/starter-data';
import type { BoosterRarity } from '@/game/types';
import { Spacing } from '@/constants/theme';

export function BoostersTab() {
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;
  const openBooster = useProfileStore((s) => s.openBooster);

  const [openedBooster, setOpenedBooster] = useState<{
    rarity: BoosterRarity;
    cards: string[];
    id: number;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function buyBooster(id: BoosterRarity) {
    const res = openBooster(id);
    if (res.ok && res.cards) {
      setOpenedBooster({ rarity: id, cards: res.cards, id: Date.now() });
      setMessage(null);
    } else {
      setMessage(res.reason ?? 'Ошибка покупки');
    }
  }

  return (
    <>
      <Panel>
        <ThemedText key="boosters-title" type="subtitle">
          Бустеры
        </ThemedText>
        <ThemedText key="boosters-info" type="small" themeColor="textSecondary">
          Покупай паки с картами. Чем реже бустер — тем больше шанс на редкие карты.
        </ThemedText>
      </Panel>

      {message ? (
        <Panel>
          <ThemedText key={`boosters-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      {BOOSTER_DEFS.map((b) => {
        const canAfford = resources.credits >= b.price;
        return (
          <Panel key={b.id} style={{ gap: Spacing.two }}>
            <ThemedText key={`b-name-${b.id}`} type="subtitle">
              {b.name}
            </ThemedText>
            <ThemedText key={`b-desc-${b.id}`} type="small" themeColor="textSecondary">
              {b.description}
            </ThemedText>
            <ThemedText key={`b-price-${b.id}`} type="smallBold">
              ◈ {b.price}
            </ThemedText>
            <Button
              key={`b-buy-${b.id}-${canAfford ? 'on' : 'off'}`}
              label={canAfford ? 'Купить и открыть' : 'Не хватает кредитов'}
              disabled={!canAfford}
              onPress={() => buyBooster(b.id)}
            />
          </Panel>
        );
      })}

      {openedBooster && (
        <Panel style={{ gap: Spacing.two }}>
          <ThemedText key={`opened-title-${openedBooster.id}`} type="subtitle">
            Открыт бустер: {BOOSTER_DEFS.find((b) => b.id === openedBooster.rarity)?.name}
          </ThemedText>
          {openedBooster.cards.map((defId, i) => {
            const def = CARD_DEFS[defId];
            if (!def) return null;
            return (
              <Panel key={`${defId}-${i}-${openedBooster.id}`} style={styles.rewardRow}>
                <ThemedText key={`reward-name-${defId}-${i}`} type="smallBold">
                  {def.name}
                </ThemedText>
                <ThemedText
                  key={`reward-rarity-${defId}-${i}`}
                  type="caption"
                  themeColor="textSecondary"
                >
                  ⚔{def.attack} ♥{def.health} · {def.rarity}
                </ThemedText>
              </Panel>
            );
          })}
          <Button
            key={`close-booster-${openedBooster.id}`}
            label="Закрыть"
            variant="ghost"
            onPress={() => setOpenedBooster(null)}
          />
        </Panel>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});