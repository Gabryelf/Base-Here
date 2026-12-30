// src/app/(tabs)/shop.tsx
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { Button } from '@/components/ui/button';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import { BOOSTER_DEFS, CARD_DEFS } from '@/game/starter-data';
import {
  MARKET_DISCOUNT_PER_STATION,
  MARKET_EXCHANGE_RATE,
  type BoosterRarity,
  type Resources,
} from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tab = 'market' | 'boosters';

const RESOURCE_LABELS: Record<keyof Resources, string> = {
  credits: '◈ Кредиты',
  fuel: '⛽ Топливо',
  food: '🍖 Провизия',
  materials: '⚙ Материалы',
  equipment: '✦ Экипировка',
};

export default function ShopScreen() {
  const theme = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;
  const exchange = useProfileStore((s) => s.exchangeResource);
  const openBooster = useProfileStore((s) => s.openBooster);

  const [tab, setTab] = useState<Tab>('market');
  const [exchangeFrom, setExchangeFrom] = useState<keyof Resources>('credits');
  const [exchangeTo, setExchangeTo] = useState<keyof Resources>('fuel');
  const [amount, setAmount] = useState(10);
  const [message, setMessage] = useState<string | null>(null);

  // Бустер
  const [openedBooster, setOpenedBooster] = useState<{
    rarity: BoosterRarity;
    cards: string[];
    id: number;
  } | null>(null);
  const [boosterAnimating, setBoosterAnimating] = useState(false);

  const totalStations = profile.planets.reduce(
    (sum, p) => sum + (p.stationLevel ?? 0),
    0,
  );
  const discount = 1 + totalStations * MARKET_DISCOUNT_PER_STATION;

  // Курс обмена
  let rate = 0;
  if (exchangeTo === 'credits') {
    rate = MARKET_EXCHANGE_RATE * discount;
  } else if (exchangeFrom === 'credits') {
    rate = (MARKET_EXCHANGE_RATE) / discount;
  } else {
    rate = MARKET_EXCHANGE_RATE * MARKET_EXCHANGE_RATE;
  }
  const preview = Math.floor(amount * rate);

  function doExchange() {
    const res = exchange(exchangeFrom, exchangeTo, amount);
    if (res.ok) {
      setMessage(`Обменяно: ${amount} ${RESOURCE_LABELS[exchangeFrom]} → ${preview} ${RESOURCE_LABELS[exchangeTo]}`);
    } else {
      setMessage(res.reason ?? 'Ошибка обмена');
    }
  }

  function buyBooster(id: BoosterRarity) {
    setBoosterAnimating(true);
    const res = openBooster(id);
    setBoosterAnimating(false);
    if (res.ok && res.cards) {
      setOpenedBooster({ rarity: id, cards: res.cards, id: Date.now() });
      setMessage(null);
    } else {
      setMessage(res.reason ?? 'Ошибка покупки');
    }
  }

  return (
    <ScreenShell title="Магазин">
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab('market')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'market' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <ThemedText
            key={`tab-market-${tab}`}
            type="smallBold"
            style={{ color: tab === 'market' ? theme.accentText : theme.text }}
          >
            Рынок
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setTab('boosters')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'boosters' ? theme.accent : theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <ThemedText
            key={`tab-boosters-${tab}`}
            type="smallBold"
            style={{ color: tab === 'boosters' ? theme.accentText : theme.text }}
          >
            Бустеры
          </ThemedText>
        </Pressable>
      </View>

      {message ? (
        <Panel>
          <ThemedText key={`shop-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

      {tab === 'market' && (
        <>
          <Panel>
            <ThemedText key="market-title" type="subtitle">
              Рынок ресурсов
            </ThemedText>
            <ThemedText key="market-info" type="small" themeColor="textSecondary">
              Открытые станции: {totalStations} · Скидка: +{Math.round((discount - 1) * 100)}%
            </ThemedText>
            <ThemedText key="market-rates" type="caption" themeColor="textSecondary">
              Курс обмена: 1 ед. ресурса → {MARKET_EXCHANGE_RATE.toFixed(2)} кредита (базово).
              Чем больше станций, тем выгоднее курс.
            </ThemedText>
          </Panel>

          <Panel style={{ gap: Spacing.two }}>
            <ThemedText key="from-label" type="smallBold">
              Отдать
            </ThemedText>
            <View style={styles.rowWrap}>
              {(Object.keys(RESOURCE_LABELS) as Array<keyof Resources>).map((key) => (
                <Pressable
                  key={`from-${key}`}
                  onPress={() => setExchangeFrom(key)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor:
                        exchangeFrom === key ? theme.accent : theme.backgroundSelected,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    key={`from-label-${key}-${exchangeFrom === key}`}
                    type="caption"
                    style={{
                      color: exchangeFrom === key ? theme.accentText : theme.text,
                      fontWeight: '700',
                    }}
                  >
                    {RESOURCE_LABELS[key]} ({resources[key]})
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <ThemedText key="to-label" type="smallBold">
              Получить
            </ThemedText>
            <View style={styles.rowWrap}>
              {(Object.keys(RESOURCE_LABELS) as Array<keyof Resources>).map((key) => (
                <Pressable
                  key={`to-${key}`}
                  onPress={() => setExchangeTo(key)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor:
                        exchangeTo === key ? theme.accent : theme.backgroundSelected,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    key={`to-label-${key}-${exchangeTo === key}`}
                    type="caption"
                    style={{
                      color: exchangeTo === key ? theme.accentText : theme.text,
                      fontWeight: '700',
                    }}
                  >
                    {RESOURCE_LABELS[key]} ({resources[key]})
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <ThemedText key="amount-label" type="smallBold">
              Количество: {amount}
            </ThemedText>
            <View style={styles.rowWrap}>
              {[1, 5, 10, 25, 50].map((v) => (
                <Pressable
                  key={`amt-${v}`}
                  onPress={() => setAmount(v)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor:
                        amount === v ? theme.accent : theme.backgroundSelected,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <ThemedText
                    key={`amt-label-${v}-${amount === v}`}
                    type="caption"
                    style={{
                      color: amount === v ? theme.accentText : theme.text,
                      fontWeight: '700',
                    }}
                  >
                    {v}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <Panel>
              <ThemedText key={`preview-${preview}`} type="smallBold">
                Получишь: {preview} {RESOURCE_LABELS[exchangeTo]}
              </ThemedText>
              <ThemedText key={`rate-${rate.toFixed(4)}`} type="caption" themeColor="textSecondary">
                Курс: 1 → {rate.toFixed(3)}
              </ThemedText>
            </Panel>

            <Pressable
              key={`exchange-btn-${exchangeFrom}-${exchangeTo}-${amount}`}
              onPress={doExchange}
              disabled={resources[exchangeFrom] < amount || exchangeFrom === exchangeTo}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: theme.accent,
                  opacity:
                    resources[exchangeFrom] < amount || exchangeFrom === exchangeTo
                      ? 0.4
                      : 1,
                },
              ]}
            >
              <ThemedText
                key={`exchange-btn-label-${exchangeFrom}-${exchangeTo}`}
                type="smallBold"
                style={{ color: theme.accentText }}
              >
                Обменять
              </ThemedText>
            </Pressable>
          </Panel>
        </>
      )}

      {tab === 'boosters' && (
        <>
          <Panel>
            <ThemedText key="boosters-title" type="subtitle">
              Бустеры
            </ThemedText>
            <ThemedText key="boosters-info" type="small" themeColor="textSecondary">
              Покупай паки с картами. Чем реже бустер — тем больше шанс на редкие карты.
            </ThemedText>
          </Panel>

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
                  disabled={!canAfford || boosterAnimating}
                  onPress={() => buyBooster(b.id)}
                />
              </Panel>
            );
          })}
        </>
      )}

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
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  pill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  actionBtn: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});