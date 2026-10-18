// Генерация карты боя. Детерминированно по seed.
export function generateBattleMap({ seed = 1 } = {}) {
  const width = 16;
  const height = 12;
  let s = seed >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const obstacles = [];
  const cover = [];
  const boost = [];

  // Скалы-кластеры по центру (2-3 пятна)
  const clusters = 2 + Math.floor(rng() * 2);
  for (let c = 0; c < clusters; c++) {
    const cx = 4 + Math.floor(rng() * (width - 8));
    const cy = 2 + Math.floor(rng() * (height - 4));
    const size = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < size; i++) {
      const ox = cx + Math.floor(rng() * 3) - 1;
      const oy = cy + Math.floor(rng() * 3) - 1;
      if (ox < 2 || ox > width - 3) continue;
      if (oy < 1 || oy > height - 2) continue;
      obstacles.push({ x: ox, y: oy });
    }
  }

  // Укрытия — шахматка ближе к краям + пара в центре
  for (let y = 2; y < height - 2; y += 2) {
    for (let x = 2; x < width - 2; x += 3) {
      if (rng() < 0.55) cover.push({ x, y });
    }
  }
  cover.push({ x: 7, y: 5 });
  cover.push({ x: 8, y: 6 });

  // Бусты — 4-6 точек
  boost.push({ x: 4, y: 6, kind: 'attack' });
  boost.push({ x: width - 5, y: 6, kind: 'attack' });
  boost.push({ x: 8, y: 2, kind: 'defense' });
  boost.push({ x: 8, y: height - 3, kind: 'defense' });
  if (rng() < 0.7) boost.push({ x: 6, y: 9, kind: 'speed' });
  if (rng() < 0.7) boost.push({ x: width - 7, y: 3, kind: 'speed' });

  // Убираем дубли и пересечения obstacle/cover
  const dedup = (arr) => {
    const seen = new Set();
    return arr.filter((o) => {
      const k = `${o.x},${o.y}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  const obsSet = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const cleanCover = dedup(cover).filter((c) => !obsSet.has(`${c.x},${c.y}`));
  const boostKeys = new Set();
  const cleanBoost = dedup(boost).filter((b) => {
    const k = `${b.x},${b.y}`;
    if (obsSet.has(k) || boostKeys.has(k)) return false;
    boostKeys.add(k);
    return true;
  });

  return {
    width, height,
    obstacles: dedup(obstacles),
    cover: cleanCover,
    boost: cleanBoost,
  };
}