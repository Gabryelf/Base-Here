// src/game/icon-config.ts
export const TAB_ICONS: Record<string, any> = {
  collection: require('@/../assets/icons/tabs/collection.png'),
  decks: require('@/../assets/icons/tabs/decks.png'),
  fleet: require('@/../assets/icons/tabs/fleet.png'),
  map: require('@/../assets/icons/tabs/map.png'),
  shop: require('@/../assets/icons/tabs/shop.png'),
  build: require('@/../assets/icons/tabs/decks.png'),
};
export const TAB_BACKGROUNDS: Record<string, any> = {
  collection: require('@/../assets/backgrounds/1.jpg'),
  decks: require('@/../assets/backgrounds/1.jpg'),
  fleet: require('@/../assets/backgrounds/1.jpg'),
  map: require('@/../assets/backgrounds/1.jpg'),
  shop: require('@/../assets/backgrounds/1.jpg'),
  build: require('@/../assets/backgrounds/1.jpg'),
};
export const BOOSTER_ICONS: Record<string, any> = {
  common: require('@/../assets/icons/boosters/common.png'),
  rare: require('@/../assets/icons/boosters/rare.png'),
  epic: require('@/../assets/icons/boosters/epic.png'),
};
export const HERO_ICONS: Record<string, any> = {
  hero_novice: require('@/../assets/icons/heroes/hero_novice_2.png'),
  hero_tactician: require('@/../assets/icons/heroes/hero_tactician.png'),
  hero_general: require('@/../assets/icons/heroes/hero_general.png'),
  hero_admiral: require('@/../assets/icons/heroes/hero_admiral.png'),
};
export const UI_ICONS: Record<string, any> = {
  settings: require('@/../assets/icons/ui/settings.png'),
  info: require('@/../assets/icons/ui/info.png'),
  heroes: require('@/../assets/icons/ui/heroes.png'),
  units: require('@/../assets/icons/ui/units.png'),
  decks: require('@/../assets/icons/ui/decks.png'),
  close: require('@/../assets/icons/ui/close.png'),
  attack: require('@/../assets/icons/ui/attack-2.png'),
  health: require('@/../assets/icons/ui/health-2.png'),
  fuel: require('@/../assets/icons/ui/fuel.png'),
  food: require('@/../assets/icons/ui/food.png'),
  materials: require('@/../assets/icons/ui/materials.png'),
  equipment: require('@/../assets/icons/ui/equipment.png'),
  credits: require('@/../assets/icons/ui/coin.png'),
  shield: require('@/../assets/icons/ui/shield.png'),
  log: require('@/../assets/icons/ui/log.png'),
  surrender: require('@/../assets/icons/ui/surrender.png'),
  end_turn: require('@/../assets/icons/ui/end_turn.png'),
  build: require('@/../assets/icons/ui/settings.png'),
};
export function getTabIcon(tabKey: string): any | null {
  return TAB_ICONS[tabKey] ?? null;
}
export function getTabBackground(tabKey: string): any | null {
  return TAB_BACKGROUNDS[tabKey] ?? null;
}
export function getBoosterIcon(id: string): any | null {
  return BOOSTER_ICONS[id] ?? null;
}
export function getHeroIcon(id: string): any | null {
  return HERO_ICONS[id] ?? null;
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
  log: '📜',
  surrender: '🏳',
  end_turn: '✓',
  build: '🏗',
};