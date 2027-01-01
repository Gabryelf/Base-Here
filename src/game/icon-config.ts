// src/game/icon-config.ts

export const TAB_ICONS: Record<string, any> = {
    // collection: require('@/../assets/icons/tabs/collection.png'),
    // decks: require('@/../assets/icons/tabs/decks.png'),
    // fleet: require('@/../assets/icons/tabs/fleet.png'),
    // map: require('@/../assets/icons/tabs/map.png'),
    // shop: require('@/../assets/icons/tabs/shop.png'),
  };
  
  export const BOOSTER_ICONS: Record<string, any> = {
    // common: require('@/../assets/icons/boosters/common.png'),
    // rare: require('@/../assets/icons/boosters/rare.png'),
    // epic: require('@/../assets/icons/boosters/epic.png'),
  };
  
  export const UI_ICONS: Record<string, any> = {
    // settings: require('@/../assets/icons/ui/settings.png'),
    // info: require('@/../assets/icons/ui/info.png'),
    // close: require('@/../assets/icons/ui/close.png'),
    // attack: require('@/../assets/icons/ui/attack.png'),
    // health: require('@/../assets/icons/ui/health.png'),
    // fuel: require('@/../assets/icons/ui/fuel.png'),
    // food: require('@/../assets/icons/ui/food.png'),
    // materials: require('@/../assets/icons/ui/materials.png'),
    // equipment: require('@/../assets/icons/ui/equipment.png'),
    // credits: require('@/../assets/icons/ui/credits.png'),
    // shield: require('@/../assets/icons/ui/shield.png'),
  };
  
  export function getTabIcon(tabKey: string): any | null {
    return TAB_ICONS[tabKey] ?? null;
  }
  
  export function getBoosterIcon(id: string): any | null {
    return BOOSTER_ICONS[id] ?? null;
  }
  
  export function getUiIcon(key: string): any | null {
    return UI_ICONS[key] ?? null;
  }
  
  export const UI_EMOJI: Record<string, string> = {
    settings: '⚙',
    info: 'ⓘ',
    close: '✕',
    attack: '⚔',
    health: '♥',
    fuel: '⛽',
    food: '🍖',
    materials: '⚙',
    equipment: '✦',
    credits: '◈',
    shield: '🛡',
  };