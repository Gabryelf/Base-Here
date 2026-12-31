// src/game/ship-configs.ts

export type ShipPartConfig = {
    hullColor: number;
    accentColor: number;
    engineColor: number;
    glowColor: number;
  
    hull: {
      length: number;
      width: number;
      height: number;
    };
    /** Второй ярус корпуса — приподнятая часть ближе к корме */
    upperHull: {
      length: number;
      width: number;
      height: number;
      yOffset: number;
      zOffset: number;
    };
    nose: {
      length: number;
      radius: number;
    };
    wings: {
      span: number;
      thickness: number;
      depth: number;
      yOffset: number;
      zOffset: number;
      angle: number;
    };
    /** «Перья» на крыльях — тонкие боксы под углом */
    wingBlades: {
      enabled: boolean;
      count: number;
      length: number;
      thickness: number;
      zStep: number;
      xOffset: number;
      angle: number;
    };
    engines: {
      count: number;
      radius: number;
      length: number;
      spread: number;
      zOffset: number;
    };
    /** Сопла двигателей — конусы сзади */
    nozzles: {
      enabled: boolean;
      length: number;
      radius: number;
    };
    /** Хвостовые плавники — треугольные (тонкие боксы под углом) */
    fins: {
      enabled: boolean;
      height: number;
      width: number;
      zOffset: number;
      angle: number;
    };
    cabin: {
      radius: number;
      yOffset: number;
      zOffset: number;
      scaleZ: number;
    };
    antenna: {
      height: number;
      yOffset: number;
      zOffset: number;
    };
    /** Иллюминаторы — светящиеся точки на корпусе */
    portholes: {
      enabled: boolean;
      count: number;
      radius: number;
      yOffset: number;
      zStart: number;
      zStep: number;
    };
    /** Светящиеся точки на крыльях (по уровню + 1) */
    wingDots: {
      enabled: boolean;
      baseX: number;
      stepX: number;
      yOffset: number;
      zOffset: number;
      radius: number;
    };
  };
  
  export type ShipConfigId = 'ship_scout' | 'ship_frigate' | 'ship_dreadnought';
  
  export const SHIP_CONFIGS: Record<ShipConfigId, ShipPartConfig> = {
    ship_scout: {
      hullColor: 0x94a3b8,
      accentColor: 0x5b9dff,
      engineColor: 0xffb300,
      glowColor: 0xffb300,
      hull: { length: 2.6, width: 1.4, height: 0.5 },
      upperHull: { length: 1.4, width: 0.9, height: 0.35, yOffset: 0.35, zOffset: -0.4 },
      nose: { length: 1.2, radius: 0.42 },
      wings: { span: 2.6, thickness: 0.12, depth: 1.0, yOffset: -0.05, zOffset: -0.3, angle: 0.2 },
      wingBlades: {
        enabled: true,
        count: 3,
        length: 0.6,
        thickness: 0.08,
        zStep: -0.25,
        xOffset: -0.1,
        angle: 0.4,
      },
      engines: { count: 2, radius: 0.24, length: 0.8, spread: 0.9, zOffset: -1.7 },
      nozzles: { enabled: true, length: 0.35, radius: 0.2 },
      fins: { enabled: true, height: 0.55, width: 0.12, zOffset: -1.3, angle: 0.5 },
      cabin: { radius: 0.32, yOffset: 0.45, zOffset: 0.4, scaleZ: 1.4 },
      antenna: { height: 0.55, yOffset: 0.9, zOffset: -0.5 },
      portholes: { enabled: true, count: 3, radius: 0.08, yOffset: 0.15, zStart: 0.3, zStep: 0.4 },
      wingDots: { enabled: true, baseX: -1.9, stepX: -0.22, yOffset: 0.05, zOffset: -0.3, radius: 0.1 },
    },
    ship_frigate: {
      hullColor: 0x3b82f6,
      accentColor: 0x5b9dff,
      engineColor: 0x22c55e,
      glowColor: 0x22c55e,
      hull: { length: 3.0, width: 1.6, height: 0.6 },
      upperHull: { length: 1.6, width: 1.0, height: 0.4, yOffset: 0.42, zOffset: -0.5 },
      nose: { length: 1.4, radius: 0.48 },
      wings: { span: 3.0, thickness: 0.14, depth: 1.2, yOffset: -0.06, zOffset: -0.35, angle: 0.24 },
      wingBlades: {
        enabled: true,
        count: 4,
        length: 0.75,
        thickness: 0.09,
        zStep: -0.28,
        xOffset: -0.12,
        angle: 0.45,
      },
      engines: { count: 3, radius: 0.26, length: 0.9, spread: 1.0, zOffset: -1.9 },
      nozzles: { enabled: true, length: 0.4, radius: 0.22 },
      fins: { enabled: true, height: 0.65, width: 0.13, zOffset: -1.4, angle: 0.55 },
      cabin: { radius: 0.36, yOffset: 0.55, zOffset: 0.5, scaleZ: 1.45 },
      antenna: { height: 0.7, yOffset: 1.05, zOffset: -0.55 },
      portholes: { enabled: true, count: 4, radius: 0.09, yOffset: 0.18, zStart: 0.35, zStep: 0.42 },
      wingDots: { enabled: true, baseX: -2.2, stepX: -0.24, yOffset: 0.06, zOffset: -0.35, radius: 0.11 },
    },
    ship_dreadnought: {
      hullColor: 0xa855f7,
      accentColor: 0x5b9dff,
      engineColor: 0xef4444,
      glowColor: 0xef4444,
      hull: { length: 3.6, width: 2.0, height: 0.8 },
      upperHull: { length: 2.0, width: 1.3, height: 0.5, yOffset: 0.5, zOffset: -0.6 },
      nose: { length: 1.6, radius: 0.58 },
      wings: { span: 3.6, thickness: 0.18, depth: 1.5, yOffset: -0.08, zOffset: -0.4, angle: 0.28 },
      wingBlades: {
        enabled: true,
        count: 5,
        length: 0.9,
        thickness: 0.1,
        zStep: -0.3,
        xOffset: -0.14,
        angle: 0.5,
      },
      engines: { count: 4, radius: 0.28, length: 1.0, spread: 1.2, zOffset: -2.2 },
      nozzles: { enabled: true, length: 0.45, radius: 0.24 },
      fins: { enabled: true, height: 0.75, width: 0.14, zOffset: -1.6, angle: 0.6 },
      cabin: { radius: 0.42, yOffset: 0.68, zOffset: 0.6, scaleZ: 1.5 },
      antenna: { height: 0.85, yOffset: 1.25, zOffset: -0.6 },
      portholes: { enabled: true, count: 5, radius: 0.1, yOffset: 0.2, zStart: 0.4, zStep: 0.45 },
      wingDots: { enabled: true, baseX: -2.5, stepX: -0.26, yOffset: 0.07, zOffset: -0.4, radius: 0.12 },
    },
  };
  
  export function getShipConfig(shipId: string): ShipPartConfig {
    return SHIP_CONFIGS[shipId as ShipConfigId] ?? SHIP_CONFIGS.ship_scout;
  }