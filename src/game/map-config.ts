// src/game/map-config.ts
import type { LocationType } from './types';

export type MapLocation = {
  id: string;
  name: string;
  description: string;
  type: LocationType;
  distance: number;
  position: { x: number; z: number };
  color: number;
  botDifficulty: 'easy' | 'normal' | 'hard';
  colonyIncomePerHour: number;
};

/**
 * Локации разнесены нелинейно (спираль/волна), чтобы 3D-сцена читалась.
 * Дистанция для топлива — `distance`, а позиция на сцене — `position` (не зависит от дистанции).
 */
export const MAP_LOCATIONS: MapLocation[] = [
  {
    id: 'planet_home',
    name: 'Домашняя колония',
    description: 'Родной мир. Тут всё началось.',
    type: 'planet',
    distance: 0,
    position: { x: 0, z: 0 },
    color: 0x22c55e,
    botDifficulty: 'easy',
    colonyIncomePerHour: 10,
  },
  {
    id: 'station_alpha',
    name: 'Станция «Альфа»',
    description: 'Торговая станция на орбите газового гиганта.',
    type: 'station',
    distance: 8,
    position: { x: 10, z: -5 },
    color: 0x5b9dff,
    botDifficulty: 'easy',
    colonyIncomePerHour: 0,
  },
  {
    id: 'planet_kepler',
    name: 'Кеплер-442b',
    description: 'Пустынный мир с ценными рудами.',
    type: 'planet',
    distance: 12,
    position: { x: -12, z: -8 },
    color: 0xf59e0b,
    botDifficulty: 'normal',
    colonyIncomePerHour: 25,
  },
  {
    id: 'planet_ceres',
    name: 'Церера-7',
    description: 'Карликовая планета, богатая льдом.',
    type: 'planet',
    distance: 18,
    position: { x: 16, z: -14 },
    color: 0x94a3b8,
    botDifficulty: 'normal',
    colonyIncomePerHour: 35,
  },
  {
    id: 'station_beta',
    name: 'Станция «Бета»',
    description: 'Военный форпост. Здесь можно получить задания.',
    type: 'station',
    distance: 22,
    position: { x: -18, z: -16 },
    color: 0xa855f7,
    botDifficulty: 'normal',
    colonyIncomePerHour: 0,
  },
  {
    id: 'planet_tycho',
    name: 'Тихо-9',
    description: 'Ледяная станция, забытая корпорацией.',
    type: 'planet',
    distance: 28,
    position: { x: 22, z: -22 },
    color: 0x3b82f6,
    botDifficulty: 'hard',
    colonyIncomePerHour: 50,
  },
  {
    id: 'planet_helios',
    name: 'Гелиос-3',
    description: 'Раскалённый мир рядом с красным гигантом.',
    type: 'planet',
    distance: 38,
    position: { x: -24, z: -24 },
    color: 0xef4444,
    botDifficulty: 'hard',
    colonyIncomePerHour: 70,
  },
  {
    id: 'planet_vela',
    name: 'Вела-X',
    description: 'Радиоактивные пустоши. Только для отчаянных.',
    type: 'planet',
    distance: 50,
    position: { x: 28, z: -30 },
    color: 0xfbbf24,
    botDifficulty: 'hard',
    colonyIncomePerHour: 100,
  },
];