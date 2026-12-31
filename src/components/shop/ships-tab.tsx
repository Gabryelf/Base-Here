// src/components/shop/ships-tab.tsx
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { SHIP_DEFS } from '@/game/starter-data';
import { Spacing } from '@/constants/theme';

export function ShipsTab() {
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;
  const buyShip = useProfileStore((s) => s.buyShip);
  const [message, setMessage] = useState<string | null>(null);

  function handleBuy(defId: string) {
    const res = buyShip(defId);
    if (res.ok) {
      setMessage('Корабль куплен! Проверь вкладку «Флот».');
    } else {
      setMessage(res.reason ?? 'Ошибка покупки');
    }
  }

  return (
    <>
      <Panel>
        <ThemedText key="ships-title" type="subtitle">
          Корабли
        </ThemedText>
        <ThemedText key="ships-info" type="small" themeColor="textSecondary">
          Покупай корабли за кредиты. Каждый корабль имеет свои характеристики и может
          быть улучшен.
        </ThemedText>
      </Panel>

      {message ? (
        <Panel>
          <ThemedText key={`ships-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      {SHIP_DEFS.map((def) => {
        const owned = profile.ships.some((s) => s.id === def.id);
        if (owned) return null;
        const canAfford = resources.credits >= def.buyPrice;
        return (
          <Panel key={def.id} style={{ gap: Spacing.two }}>
            <ThemedText key={`s-name-${def.id}`} type="subtitle">
              {def.name}
            </ThemedText>
            <ThemedText key={`s-desc-${def.id}`} type="small" themeColor="textSecondary">
              {def.description}
            </ThemedText>
            <View style={{ gap: Spacing.one }}>
              <ThemedText key={`s-stat-1-${def.id}`} type="caption" themeColor="textSecondary">
                Расход топлива: ×{def.baseStats.fuelEfficiency.toFixed(2)}
              </ThemedText>
              <ThemedText key={`s-stat-2-${def.id}`} type="caption" themeColor="textSecondary">
                Бонус hp базы: +{def.baseStats.baseBonusHp} · Резерв: {def.baseStats.deckReserve}
              </ThemedText>
            </View>
            <ThemedText key={`s-price-${def.id}`} type="smallBold">
              ◈ {def.buyPrice}
            </ThemedText>
            <Button
              key={`s-buy-${def.id}-${canAfford ? 'on' : 'off'}`}
              label={canAfford ? 'Купить' : `Не хватает (нужно ${def.buyPrice})`}
              disabled={!canAfford}
              onPress={() => handleBuy(def.id)}
            />
          </Panel>
        );
      })}

      {SHIP_DEFS.every((def) => profile.ships.some((s) => s.id === def.id)) && (
        <Panel>
          <ThemedText key="all-ships-owned" type="small" themeColor="textSecondary">
            Все корабли уже куплены.
          </ThemedText>
        </Panel>
      )}
    </>
  );
}

const styles = StyleSheet.create({});