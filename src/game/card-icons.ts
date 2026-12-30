// src/game/card-icons.ts

/**
 * Статический реестр иконок карт.
 *
 * ВАЖНО: Metro не резолвит динамические require (типа `require(\`...${id}.png\`)`).
 * Поэтому иконки подключаются ЯВНО, по одной, когда файл появляется в assets/cards/.
 *
 * Как добавить иконку:
 * 1. Положи PNG в `assets/cards/{defId}.png` (например, `assets/cards/scout_drone.png`).
 * 2. Раскомментируй строку для этого defId ниже.
 *
 * Если иконки нет в реестре — CardTile рендерит fallback (цветной кружок с буквой).
 */
 export const CARD_ICONS: Record<string, any> = {
    // ── Раскомментируй, когда положишь PNG в assets/cards/ ──
    // scout_drone: require('@/../assets/cards/scout_drone.png'),
    // marine_grunt: require('@/../assets/cards/marine_grunt.png'),
    // shield_bearer: require('@/../assets/cards/shield_bearer.png'),
    // twin_blade: require('@/../assets/cards/twin_blade.png'),
    // field_medic: require('@/../assets/cards/field_medic.png'),
    // veteran_marine: require('@/../assets/cards/veteran_marine.png'),
    // heavy_gunner: require('@/../assets/cards/heavy_gunner.png'),
    // assassin: require('@/../assets/cards/assassin.png'),
    // colossus: require('@/../assets/cards/colossus.png'),
    // drone_swarm: require('@/../assets/cards/drone_swarm.png'),
    // medic_drone: require('@/../assets/cards/medic_drone.png'),
    // guardian: require('@/../assets/cards/guardian.png'),
    // berserker: require('@/../assets/cards/berserker.png'),
    // engineer: require('@/../assets/cards/engineer.png'),
    // shadow: require('@/../assets/cards/shadow.png'),
    // sniper: require('@/../assets/cards/sniper.png'),
    // commando: require('@/../assets/cards/commando.png'),
    // titan: require('@/../assets/cards/titan.png'),
    // drone_mother: require('@/../assets/cards/drone_mother.png'),
    // medic_veteran: require('@/../assets/cards/medic_veteran.png'),
    // iron_wall: require('@/../assets/cards/iron_wall.png'),
    // stormtrooper: require('@/../assets/cards/stormtrooper.png'),
  };
  
  /** Получить иконку карты (или null, если нет) */
  export function getCardIcon(defId: string): any | null {
    return CARD_ICONS[defId] ?? null;
  }