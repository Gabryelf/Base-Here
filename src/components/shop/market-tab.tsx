// src/components/shop/market-tab.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';
import {
  MARKET_DISCOUNT_PER_STATION,
  MARKET_EXCHANGE_RATE,
  type Resources,
} from '@/game/types';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const RESOURCE_LABELS: Record<keyof Resources, string> = {
  credits: '◈ Кредиты',
  fuel: '⛽ Топливо',
  food: '🍖 Провизия',
  materials: '⚙ Материалы',
  equipment: '✦ Экипировка',
};

export function MarketTab() {
  const theme = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const resources = profile.resources;
  const exchange = useProfileStore((s) => s.exchangeResource);

  const [exchangeFrom, setExchangeFrom] = useState<keyof Resources>('credits');
  const [exchangeTo, setExchangeTo] = useState<keyof Resources>('fuel');
  const [amount, setAmount] = useState(10);
  const [message, setMessage] = useState<string | null>(null);

  const totalStations = profile.planets.reduce(
    (sum, p) => sum + (p.stationLevel ?? 0),
    0,
  );
  const discount = 1 + totalStations * MARKET_DISCOUNT_PER_STATION;

  let rate = 0;
  if (exchangeTo === 'credits') rate = MARKET_EXCHANGE_RATE * discount;
  else if (exchangeFrom === 'credits') rate = MARKET_EXCHANGE_RATE / discount;
  else rate = MARKET_EXCHANGE_RATE * MARKET_EXCHANGE_RATE;

  const preview = Math.floor(amount * rate);

  function doExchange() {
    const res = exchange(exchangeFrom, exchangeTo, amount);
    if (res.ok) {
      setMessage(`Обменяно: ${amount} ${RESOURCE_LABELS[exchangeFrom]} → ${preview} ${RESOURCE_LABELS[exchangeTo]}`);
    } else {
      setMessage(res.reason ?? 'Ошибка обмена');
    }
  }

  return (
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

      {message ? (
        <Panel>
          <ThemedText key={`market-msg-${message}`} type="small" themeColor="textSecondary">
            {message}
          </ThemedText>
        </Panel>
      ) : null}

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
                  backgroundColor: exchangeFrom === key ? theme.accent : theme.backgroundSelected,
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
                  backgroundColor: exchangeTo === key ? theme.accent : theme.backgroundSelected,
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
                  backgroundColor: amount === v ? theme.accent : theme.backgroundSelected,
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
                resources[exchangeFrom] < amount || exchangeFrom === exchangeTo ? 0.4 : 1,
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
  );
}

const styles = StyleSheet.create({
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
});