import { TACTICAL_THEME } from '../templates/VisualTheme.js';

const NEIGHBORS_4 = [[1,0],[-1,0],[0,1],[0,-1]];
const NEIGHBORS_8 = [
  [1,0],[-1,0],[0,1],[0,-1],
  [1,1],[1,-1],[-1,1],[-1,-1],
];

export class BattleGrid {
  constructor({ width, height, obstacles = [], cover = [], boost = [] } = {}) {
    this.width = width;
    this.height = height;
    this.obstacles = new Set(obstacles.map((o) => `${o.x},${o.y}`));
    this.cover = new Set(cover.map((o) => `${o.x},${o.y}`));
    this.boost = new Map(boost.map((o) => [`${o.x},${o.y}`, o.kind]));
    this.units = [];
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  isObstacle(x, y) { return this.obstacles.has(`${x},${y}`); }
  isCover(x, y) { return this.cover.has(`${x},${y}`); }
  boostAt(x, y) { return this.boost.get(`${x},${y}`) || null; }

  unitAt(x, y) {
    return this.units.find((u) => u.alive && u.x === x && u.y === y) || null;
  }
  isFree(x, y) {
    return this.inBounds(x, y) && !this.isObstacle(x, y) && !this.unitAt(x, y);
  }
  addUnit(u) { this.units.push(u); return u; }
  removeDeadUnits() { this.units = this.units.filter((u) => u.alive); }
  unitsOf(faction) { return this.units.filter((u) => u.alive && u.faction === faction); }
  enemiesOf(faction) { return this.units.filter((u) => u.alive && u.faction !== faction); }

  // Соседи для движения. Летающие юниты игнорируют препятствия, но не юнитов.
  // Обычные юниты не могут проходить сквозь занятые клетки, но могут атаковать
  // по диагонали. ZOC: выход из клетки рядом с врагом стоит +1 (штраф).
  reachableTiles(unit, maxDistance) {
    const reachable = new Map();
    const start = `${unit.x},${unit.y}`;
    reachable.set(start, 0);
    const flying = !!unit.def.flying;
    const enemyPositions = new Set(
      this.units
        .filter((u) => u.alive && u.faction !== unit.faction)
        .map((u) => `${u.x},${u.y}`),
    );

    // Dijkstra (все рёбра = 1, кроме ZOC)
    const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
    const visited = new Map();
    visited.set(start, 0);

    while (queue.length > 0) {
      queue.sort((a, b) => a.cost - b.cost);
      const cur = queue.shift();
      const curKey = `${cur.x},${cur.y}`;
      if (visited.get(curKey) < cur.cost) continue;
      if (cur.cost >= maxDistance) continue;

      for (const [dx, dy] of NEIGHBORS_4) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const key = `${nx},${ny}`;
        if (!this.inBounds(nx, ny)) continue;
        if (!flying && this.isObstacle(nx, ny)) continue;
        const occ = this.unitAt(nx, ny);
        if (occ && occ.id !== unit.id) continue;

        // ZOC: если текущая клетка в ZOC врага и мы из неё выходим — +1
        const inZoc = this._isInZoc(cur.x, cur.y, enemyPositions, unit.faction);
        const stepCost = inZoc ? 2 : 1;
        const nextCost = cur.cost + stepCost;
        if (nextCost > maxDistance) continue;
        if (visited.has(key) && visited.get(key) <= nextCost) continue;
        visited.set(key, nextCost);
        reachable.set(key, nextCost);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
    reachable.delete(start);
    return reachable;
  }

  _isInZoc(x, y, enemyPositions, myFaction) {
    for (const [dx, dy] of NEIGHBORS_4) {
      if (enemyPositions.has(`${x + dx},${y + dy}`)) return true;
    }
    return false;
  }

  // Клетки, атакуемые юнитом (для подсветки радиуса)
  tilesInRange(unit) {
    const range = unit.def.range;
    const out = [];
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        if (dx === 0 && dy === 0) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (d > range) continue;
        const x = unit.x + dx;
        const y = unit.y + dy;
        if (this.inBounds(x, y)) out.push({ x, y });
      }
    }
    return out;
  }

  // Путь от юнита к клетке (для отрисовки). Возвращает массив клеток.
  pathTo(unit, tx, ty) {
    const reach = this.reachableTiles(unit, unit.currentMove);
    const targetKey = `${tx},${ty}`;
    if (!reach.has(targetKey)) return [];
    // Восстанавливаем путь через BFS от target к unit
    const enemyPositions = new Set(
      this.units
        .filter((u) => u.alive && u.faction !== unit.faction)
        .map((u) => `${u.x},${u.y}`),
    );
    const path = [];
    let cur = { x: tx, y: ty, cost: reach.get(targetKey) };
    const flying = !!unit.def.flying;
    while (!(cur.x === unit.x && cur.y === unit.y)) {
      path.push({ x: cur.x, y: cur.y });
      let best = null;
      let bestCost = Infinity;
      for (const [dx, dy] of NEIGHBORS_4) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const key = `${nx},${ny}`;
        if (!reach.has(key)) continue;
        if (this.unitAt(nx, ny) && !(nx === unit.x && ny === unit.y)) continue;
        if (!flying && this.isObstacle(nx, ny) && !(nx === unit.x && ny === unit.y)) continue;
        const c = reach.get(key);
        if (c < bestCost) { bestCost = c; best = { x: nx, y: ny }; }
      }
      if (!best) break;
      cur = best;
    }
    return path.reverse();
  }
}