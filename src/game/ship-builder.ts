// src/game/ship-builder.ts
import * as THREE from 'three';
import { getShipConfig } from './ship-configs';

/**
 * Собрать 3D-модель корабля из примитивов.
 * Модульная: параметры — в ship-configs.ts.
 */
export function buildShipModel(shipId: string, level: number): THREE.Group {
  const cfg = getShipConfig(shipId);
  const group = new THREE.Group();

  // Цвет по уровню
  const levelColor =
    level >= 3
      ? 0xffb300
      : level === 2
        ? 0xa855f7
        : level === 1
          ? 0x3b82f6
          : cfg.hullColor;

  const hullMat = new THREE.MeshStandardMaterial({
    color: levelColor,
    roughness: 0.45,
    metalness: 0.55,
    emissive: levelColor,
    emissiveIntensity: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    roughness: 0.35,
    metalness: 0.7,
    emissive: cfg.accentColor,
    emissiveIntensity: 0.3,
  });
  const engineMat = new THREE.MeshStandardMaterial({
    color: cfg.engineColor,
    roughness: 0.2,
    metalness: 0.8,
    emissive: cfg.engineColor,
    emissiveIntensity: 0.7,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: cfg.glowColor,
    roughness: 0.1,
    metalness: 0.5,
    emissive: cfg.glowColor,
    emissiveIntensity: 1.0,
  });

  // ── Корпус (нижний ярус) ──
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.hull.width, cfg.hull.height, cfg.hull.length),
    hullMat,
  );
  body.position.set(0, 0, 0);
  group.add(body);

  // ── Верхний ярус корпуса ──
  const upperBody = new THREE.Mesh(
    new THREE.BoxGeometry(cfg.upperHull.width, cfg.upperHull.height, cfg.upperHull.length),
    hullMat,
  );
  upperBody.position.set(0, cfg.upperHull.yOffset, cfg.upperHull.zOffset);
  group.add(upperBody);

  // ── Нос (конус). Вершина смотрит ВПЕРЁД (+Z).
  // ConeGeometry: вершина на +Y, основание на -Y. rotation.x = +PI/2: +Y → +Z.
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(cfg.nose.radius, cfg.nose.length, 10),
    hullMat,
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0, cfg.hull.length / 2 + cfg.nose.length / 2);
  group.add(nose);

  // ── Крылья ──
  const wingWidth = cfg.wings.span / 2;
  const wingGeo = new THREE.BoxGeometry(wingWidth, cfg.wings.thickness, cfg.wings.depth);

  const leftWing = new THREE.Mesh(wingGeo, hullMat);
  leftWing.position.set(
    -cfg.hull.width / 2 - wingWidth / 2 + 0.15,
    cfg.wings.yOffset,
    cfg.wings.zOffset,
  );
  leftWing.rotation.z = -cfg.wings.angle;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(
    cfg.hull.width / 2 + wingWidth / 2 - 0.15,
    cfg.wings.yOffset,
    cfg.wings.zOffset,
  );
  rightWing.rotation.z = cfg.wings.angle;
  group.add(rightWing);

  // ── «Перья» на крыльях ──
  if (cfg.wingBlades.enabled) {
    const bladeGeo = new THREE.BoxGeometry(
      cfg.wingBlades.length,
      cfg.wingBlades.thickness,
      cfg.wingBlades.length * 0.5,
    );
    for (let i = 0; i < cfg.wingBlades.count; i++) {
      const zOff = cfg.wings.zOffset + cfg.wingBlades.zStep * i;
      const lBlade = new THREE.Mesh(bladeGeo, accentMat);
      lBlade.position.set(
        -cfg.hull.width / 2 - cfg.wingBlades.length / 2 - 0.25,
        cfg.wings.yOffset + 0.02,
        zOff,
      );
      lBlade.rotation.z = -cfg.wings.angle - cfg.wingBlades.angle;
      group.add(lBlade);

      const rBlade = new THREE.Mesh(bladeGeo, accentMat);
      rBlade.position.set(
        cfg.hull.width / 2 + cfg.wingBlades.length / 2 + 0.25,
        cfg.wings.yOffset + 0.02,
        zOff,
      );
      rBlade.rotation.z = cfg.wings.angle + cfg.wingBlades.angle;
      group.add(rBlade);
    }
  }

  // ── Двигатели ──
  const engineGeo = new THREE.CylinderGeometry(
    cfg.engines.radius,
    cfg.engines.radius,
    cfg.engines.length,
    14,
  );
  const enginePositions: number[] = [];
  if (cfg.engines.count === 1) {
    enginePositions.push(0);
  } else {
    const step = cfg.engines.spread / (cfg.engines.count - 1);
    const startX = -cfg.engines.spread / 2;
    for (let i = 0; i < cfg.engines.count; i++) {
      enginePositions.push(startX + step * i);
    }
  }
  for (const x of enginePositions) {
    const e = new THREE.Mesh(engineGeo, engineMat);
    e.rotation.x = Math.PI / 2;
    e.position.set(x, 0, cfg.engines.zOffset);
    group.add(e);

    // ── Сопло (конус сзади) — вершина назад (в -Z)
    if (cfg.nozzles.enabled) {
      const nozzle = new THREE.Mesh(
        new THREE.ConeGeometry(cfg.nozzles.radius, cfg.nozzles.length, 12),
        glowMat,
      );
      // Вершина на -Z: rotation.x = -PI/2 → +Y → -Z
      nozzle.rotation.x = -Math.PI / 2;
      nozzle.position.set(x, 0, cfg.engines.zOffset - cfg.engines.length / 2 - cfg.nozzles.length / 2);
      group.add(nozzle);
    }
  }

  // ── Хвостовые плавники ──
  if (cfg.fins.enabled) {
    const finGeo = new THREE.BoxGeometry(cfg.fins.width, cfg.fins.height, 0.3);
    // Верхний плавник
    const topFin = new THREE.Mesh(finGeo, accentMat);
    topFin.position.set(0, cfg.fins.height / 2 + 0.4, cfg.fins.zOffset);
    group.add(topFin);
    // Боковые плавники
    const sideFinGeo = new THREE.BoxGeometry(cfg.fins.width, cfg.fins.height, 0.3);
    const leftFin = new THREE.Mesh(sideFinGeo, accentMat);
    leftFin.position.set(-cfg.hull.width / 2 - 0.1, 0, cfg.fins.zOffset);
    leftFin.rotation.z = -cfg.fins.angle;
    group.add(leftFin);
    const rightFin = new THREE.Mesh(sideFinGeo, accentMat);
    rightFin.position.set(cfg.hull.width / 2 + 0.1, 0, cfg.fins.zOffset);
    rightFin.rotation.z = cfg.fins.angle;
    group.add(rightFin);
  }

  // ── Кабина ──
  const cabin = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.cabin.radius, 18, 14),
    accentMat,
  );
  cabin.position.set(0, cfg.cabin.yOffset, cfg.cabin.zOffset);
  cabin.scale.set(1, 0.75, cfg.cabin.scaleZ);
  group.add(cabin);

  // ── Антенна ──
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, cfg.antenna.height, 6),
    accentMat,
  );
  antenna.position.set(0, cfg.antenna.yOffset, cfg.antenna.zOffset);
  group.add(antenna);

  // ── Иллюминаторы (на корпусе) ──
  if (cfg.portholes.enabled) {
    for (let i = 0; i < cfg.portholes.count; i++) {
      const z = cfg.portholes.zStart + cfg.portholes.zStep * i;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(cfg.portholes.radius, 8, 8),
        glowMat,
      );
      dot.position.set(0, cfg.portholes.yOffset, z);
      group.add(dot);
    }
  }

  // ── Светящиеся точки на крыльях (level + 1) ──
  if (cfg.wingDots.enabled) {
    const dots = level + 1;
    for (let i = 0; i < dots; i++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(cfg.wingDots.radius, 8, 8),
        engineMat,
      );
      dot.position.set(
        cfg.wingDots.baseX + cfg.wingDots.stepX * i,
        cfg.wingDots.yOffset,
        cfg.wingDots.zOffset,
      );
      group.add(dot);
    }
  }

  return group;
}