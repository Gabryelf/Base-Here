// ИИ защитника. Ходит по очереди, может использовать способности и укрытия.
export class BattleAI {
  constructor({ battle }) {
    this.battle = battle;
    this._timers = [];
    this._running = false;
  }

  runTurn() {
    if (this._running) return;
    this._running = true;
    const battle = this.battle;
    const faction = battle.currentFaction;
    const myUnits = battle._orderFor(faction)
      .map((id) => battle.getUnit(id))
      .filter((u) => u && u.alive);

    let i = 0;
    const step = () => {
      if (battle.finished) { this._running = false; return; }
      if (i >= myUnits.length) {
        this._running = false;
        battle.endTurn();
        return;
      }
      const unit = myUnits[i++];
      if (!unit || !unit.alive) { step(); return; }
      this._actUnit(unit);
      this._timers.push(setTimeout(step, 380));
    };
    step();
  }

  _actUnit(unit) {
    const battle = this.battle;
    const enemies = battle.grid.enemiesOf(unit.faction);
    if (enemies.length === 0) return;

    // 1) Способность
    this._maybeUseAbility(unit, enemies);

    // 2) Если в радиусе — атаковать самого раненого
    const inRange = enemies
      .filter((e) => unit.distanceTo(e) <= unit.def.range)
      .sort((a, b) => a.hp - b.hp);
    if (inRange.length > 0) {
      battle.tryAttack(unit, inRange[0]);
      return;
    }

    // 3) Движение: выбираем лучшую клетку (укрытие, дистанция, буст)
    const bestTile = this._chooseBestTile(unit, enemies);
    if (bestTile && (bestTile.x !== unit.x || bestTile.y !== unit.y)) {
      battle.tryMove(unit, bestTile.x, bestTile.y);
    }

    // 4) Атака после движения
    const afterMove = enemies
      .filter((e) => e.alive && unit.distanceTo(e) <= unit.def.range)
      .sort((a, b) => a.hp - b.hp);
    if (afterMove.length > 0) battle.tryAttack(unit, afterMove[0]);
    else if (unit.def.range <= 1) {
      // Ближник без цели — овервотч
      battle.toggleOverwatch(unit);
    }
  }

  _chooseBestTile(unit, enemies) {
    const battle = this.battle;
    const reach = battle.grid.reachableTiles(unit, unit.currentMove);
    const nearest = enemies.slice().sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b))[0];
    if (!nearest) return null;

    let best = null;
    let bestScore = -Infinity;

    for (const key of reach.keys()) {
      const [x, y] = key.split(',').map(Number);
      let score = 0;

      // Дистанция до ближайшего врага
      const d = Math.abs(x - nearest.x) + Math.abs(y - nearest.y);
      // Идеал: на расстоянии range (атаковать) или чуть больше
      if (d <= unit.def.range) score += 30;
      else score -= (d - unit.def.range) * 2;

      // Укрытие
      if (battle.grid.isCover(x, y)) score += 15;
      // Буст
      const boost = battle.grid.boostAt(x, y);
      if (boost === 'attack') score += 20;
      else if (boost === 'defense') score += 10;
      else if (boost === 'speed') score += 5;

      // Избегаем ZOC врага, если можем
      const enemyPositions = new Set(enemies.map((e) => `${e.x},${e.y}`));
      if (battle._isInZoc(x, y, enemyPositions) && d > unit.def.range) score -= 12;

      // Не стоять на линии огня нескольких врагов
      const threats = enemies.filter((e) => Math.abs(e.x - x) + Math.abs(e.y - y) <= e.def.range).length;
      score -= threats * 3;

      // Лёгкий штраф за расстояние от текущей позиции (чтобы не дёргаться)
      const moveCost = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      score -= moveCost * 0.5;

      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
    return best;
  }

  _maybeUseAbility(unit, enemies) {
    const battle = this.battle;
    const a = unit.def.ability;
    if (!a) return;
    if (unit.abilityCooldown > 0) return;

    if (a.id === 'volley') {
      const wounded = enemies.find(
        (e) => e.hp <= e.maxHp * 0.5 && unit.distanceTo(e) <= unit.def.range,
      );
      if (wounded && Math.random() < 0.6) battle.tryAbility(unit, wounded);
      return;
    }
    if (a.id === 'shield') {
      if (unit.hp <= unit.maxHp * 0.6) battle.tryAbility(unit);
      return;
    }
    if (a.id === 'dash') {
      const nearest = enemies
        .slice()
        .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b))[0];
      if (nearest && unit.distanceTo(nearest) > unit.def.move + unit.def.range) {
        battle.tryAbility(unit);
      }
      return;
    }
    if (a.id === 'burst') {
      const tgt = enemies
        .filter((e) => unit.distanceTo(e) <= unit.def.range)
        .sort((a, b) => a.hp - b.hp)[0];
      if (tgt && Math.random() < 0.5) battle.tryAbility(unit, tgt);
    }
    if (a.id === 'overwatch') {
      const nearest = enemies
        .slice()
        .sort((a, b) => unit.distanceTo(a) - unit.distanceTo(b))[0];
      if (nearest && unit.distanceTo(nearest) > unit.def.range) {
        battle.toggleOverwatch(unit);
      }
    }
  }

  dispose() {
    for (const t of this._timers) clearTimeout(t);
    this._timers = [];
    this._running = false;
  }
}