// src/app/(tabs)/fleet.tsx
import { ScreenShell } from '@/components/screen-shell';
import { Panel } from '@/components/ui/panel';
import { ThemedText } from '@/components/themed-text';
import { useProfileStore } from '@/game/store';

export default function FleetScreen() {
  const ships = useProfileStore((s) => s.profile.ships);
  const activeShipId = useProfileStore((s) => s.profile.activeShipId);

  return (
    <ScreenShell title="Флот">
      {ships.map((ship) => (
        <Panel key={ship.id}>
          <ThemedText type="subtitle">
            {ship.name} {ship.id === activeShipId ? '· активный' : ''}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Расход топлива: ×{ship.fuelEfficiency.toFixed(2)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Бонус HP базы: +{ship.baseBonusHp} · Резерв колоды: {ship.deckReserve}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            Уровень апгрейда: {ship.upgradeLevel}
          </ThemedText>
        </Panel>
      ))}
      <Panel>
        <ThemedText type="small" themeColor="textSecondary">
          В следующих версиях — апгрейд корабля за материалы и выбор активного корабля.
        </ThemedText>
      </Panel>
    </ScreenShell>
  );
}