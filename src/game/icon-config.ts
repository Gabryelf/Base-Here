// src/game/icon-config.ts

/**
 * Конфиг иконок и фонов.
 * Эмодзи — заглушки. PNG подключаются явными require-строками (Metro не резолвит динамические).
 */

// ── Иконки табов (нижняя панель) ──
export const TAB_ICONS: Record<string, any> = {
    // collection: require('@/../assets/icons/tabs/collection.png'),
    // decks: require('@/../assets/icons/tabs/decks.png'),
    // fleet: require('@/../assets/icons/tabs/fleet.png'),
    // map: require('@/../assets/icons/tabs/map.png'),
    // shop: require('@/../assets/icons/tabs/shop.png'),
  };
  
  // ── Фоны вкладок (на весь экран вкладки) ──
  export const TAB_BACKGROUNDS: Record<string, any> = {
    // collection: require('@/../assets/backgrounds/collection.png'),
    // decks: require('@/../assets/backgrounds/decks.png'),
    // fleet: require('@/../assets/backgrounds/fleet.png'),
    // map: require('@/../assets/backgrounds/map.png'),
    // shop: require('@/../assets/backgrounds/shop.png'),
  };
  
  // ── Иконки бустеров ──
  export const BOOSTER_ICONS: Record<string, any> = {
    // common: require('@/../assets/icons/boosters/common.png'),
    // rare: require('@/../assets/icons/boosters/rare.png'),
    // epic: require('@/../assets/icons/boosters/epic.png'),
  };
  
  // ── Иконки героев ──
  export const HERO_ICONS: Record<string, any> = {
    // hero_novice: require('@/../assets/icons/heroes/hero_novice.png'),
    // hero_tactician: require('@/../assets/icons/heroes/hero_tactician.png'),
    // hero_general: require('@/../assets/icons/heroes/hero_general.png'),
    // hero_admiral: require('@/../assets/icons/heroes/hero_admiral.png'),
  };
  
  // ── UI-иконки ──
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
    // log: require('@/../assets/icons/ui/log.png'),
    // surrender: require('@/../assets/icons/ui/surrender.png'),
    // end_turn: require('@/../assets/icons/ui/end_turn.png'),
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
  
  /** Эмодзи-заглушки */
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
  };