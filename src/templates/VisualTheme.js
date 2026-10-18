// Единая визуальная тема для тактического боя.
// Все цвета/размеры — здесь. Рендер и HUD берут только отсюда.
export const TACTICAL_THEME = {
  // Фон арены
  bgOuter: '#0b0d10',
  bgArena: '#11151b',
  bgCellA: '#161b22',
  bgCellB: '#1c2128',

  // Препятствия
  obstacleFill: '#3a3a3a',
  obstacleStroke: '#555',
  coverFill: '#2b3220',
  coverInner: '#4d5a3a',

  // Бусты
  boostAttack: 'rgba(248,81,73,0.55)',
  boostDefense: 'rgba(88,166,255,0.55)',
  boostSpeed: 'rgba(63,185,80,0.55)',

  // Сетка
  gridLine: '#2d333b',

  // Подсветка
  reachable: 'rgba(88,166,255,0.22)',
  reachableHover: 'rgba(88,166,255,0.38)',
  attackZone: 'rgba(248,81,73,0.18)',
  attackZoneStroke: '#f85149',
  selectedStroke: '#e6e6e6',
  pathStroke: '#58a6ff',
  pathFill: 'rgba(88,166,255,0.55)',

  // Юниты
  unitShadow: 'rgba(0,0,0,0.35)',
  hpBg: 'rgba(0,0,0,0.6)',
  hpGood: '#3fb950',
  hpWarn: '#d29922',
  hpBad: '#f85149',
  moraleBg: 'rgba(0,0,0,0.5)',
  shieldRing: '#3fb950',
  abilityReady: '#d29922',
  iconColor: '#0b0d10',

  // Овервотч
  overwatchRing: '#d29922',
  overwatchStroke: '#f0b429',

  // Флеши
  flashHit: '#f85149',
  flashHeal: '#3fb950',
  flashAbility: '#d29922',
  flashDeath: '#7a1f1f',

  // ZOC-подсветка
  zocBorder: 'rgba(210,153,34,0.5)',

  // Размеры (в пикселях мировых)
  cellSize: 48,
  unitRadius: 0.36,   // от cellSize
  iconFontScale: 0.42,
  hpBarHeight: 5,
  moraleBarHeight: 3,
};

// Иконки и цвета по типу юнита (совпадает с UnitTypes, но изолировано).
export const UNIT_VISUALS = {
  infantry: { icon: '●', color: '#58a6ff' },
  heavy:    { icon: '■', color: '#a371f7' },
  scout:    { icon: '▲', color: '#3fb950' },
  drone:    { icon: '✦', color: '#d29922' },
};

// Короткие имена фракций для HUD (цвет берётся из Factions).
export const FACTION_SHORT = {
  player: 'Вы',
  hegemon: 'Гегемон',
  corp_a: 'Корп. A',
  corp_b: 'Корп. B',
  neutral: 'Нейтралы',
};