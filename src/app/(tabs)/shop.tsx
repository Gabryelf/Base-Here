// src/app/(tabs)/shop.tsx
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';

export default function ShopScreen() {
  return (
    <ScreenShell title="Магазин">
      <Panel>
        <ThemedText type="subtitle">Товары скоро</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Здесь можно будет покупать карты за кредиты и обменивать кредиты на ресурсы.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}