import { BattleGrid } from './BattleGrid.js';
import { Unit } from '../data/Unit.js';
import { generateBattleMap } from './BattleMapGen.js';
import { BattleAI } from './BattleAI.js';
import { pushLog } from '../templates/BattleLog.js';

export class TacticalBattle {
  constructor({
    attackerFaction, defenderFaction, locationKey,
    attackerUnits = [], defenderUnits = [], seed = 1,
    attackerIsAI = false,
  }) {
    this.attackerFaction = attackerFaction;
    this.defenderFaction = defenderFaction;
    this.locationKey = locationKey;
    this.turn = 1;
    this.finished = false;
    this.result = null;
    this.attackerIsAI = attackerIsAI;

    const map = generateBattleMap({ seed });
    this.grid = new BattleGrid(map);

    this._spawn(attackerUnits, defenderUnits);

    // Инициатива: сортируем юнитов по (move + random tie-breaker)
    this.initiativeOrder = [];
    this._rebuildInitiative();

    this.currentFaction = attackerFaction;
    this.currentUnitIndex = 0;

    this.ai = new BattleAI({ battle: this });
    this.log = [];

    // Овервотч: unitId -> true
    this.overwatch = new Set();

    // Реакции (ZOC-атаки) собираются в стек во время движения
    this._pendingReactions = [];

    this._syncBack = null;
    this._turnStartedAt = performance.now();

    this._pushTurnLog();
  }

  _rebuildInitiative() {
    // Инициатива: сначала по move (быстрее — раньше), потом по id для стабильности.
    const all = this.grid.units.slice().sort((a, b) => {
      const diff = b.def.move - a.def.move;
      if (diff !== 0) return diff;
      return a.id - b.id;
    });
    this.initiativeOrder = all.map((u) => u.id);
    // Привязка к юнитам
    this._unitById = new Map(all.map((u) => [u.id, u]));
  }

  getUnit(id) { return this._unitById.get(id) || null; }

  _spawn(attackerUnits, defenderUnits) {
    this._spawnSide(attackerUnits, 0, this.attackerFaction, 'attacker');
    this._spawnSide(defenderUnits, this.grid.width - 1, this.defenderFaction, 'defender');
    // Индекс по id
    this._unitById = new Map(this.grid.units.map((u) => [u.id, u]));
  }

  _spawnSide(units, edgeX, faction, side) {
    const baseY = Math.floor(this.grid.height / 2) - Math.floor(units.length / 2);
    units.forEach((data, i) => {
      let x = edgeX;
      let y = Math.max(0, Math.min(this.grid.height - 1, baseY + i));
      let tries = 0;
      while (!this.grid.isFree(x, y) && tries < this.grid.height) {
        y = (y + 1) % this.grid.height;
        tries++;
      }
      const u = new Unit({
        type: data.type,
        faction,
        x, y,
        locationKey: data.locationKey,
      });
      // Сохраняем оригинальный id, если он был (синхронизация со стратегией)
      if (data.id != null) {
        u.id = data.id;
        // Обновляем глобальный счётчик, чтобы не пересекались id
        // (простой приём: nextUnitId уже инкрементируется в конструкторе)
      }
      if (typeof data.hp === 'number') u.hp = Math.max(1, data.hp);
      if (typeof data.maxHp === 'number') u.maxHp = data.maxHp;
      if (typeof data.morale === 'number') u.morale = data.morale;
      u._side = side;
      this.grid.addUnit(u);
    });
  }

  get isPlayerTurn() { return this.currentFaction === this.attackerFaction; }
  get currentUnitId() {
    if (this.finished) return null;
    const order = this._orderFor(this.currentFaction);
    if (order.length === 0) return null;
    return order[this.currentUnitIndex % order.length];
  }
  get currentUnit() { return this.getUnit(this.currentUnitId); }

  _orderFor(faction) {
    return this.initiativeOrder.filter((id) => {
      const u = this.getUnit(id);
      return u && u.alive && u.faction === faction;
    });
  }

  // ===== Действия =====
  tryMove(unit, tx, ty) {
    if (this.finished) return false;
    if (!unit || !unit.alive) return false;
    if (unit.faction !== this.currentFaction) return false;
    if (unit.movedThisTurn) return false;

    const reach = this.grid.reachableTiles(unit, unit.currentMove);
    if (!reach.has(`${tx},${ty}`)) return false;

    // Реакции ZOC: если выходим из ZOC — враги в ZOC бьют по нам
    const enemyPositions = new Set(
      this.grid.enemiesOf(unit.faction).map((e) => `${e.x},${e.y}`),
    );
    const wasInZoc = this._isInZoc(unit.x, unit.y, enemyPositions);

    unit.x = tx;
    unit.y = ty;
    unit.movedThisTurn = true;
    unit.changeMorale(-1);

    // Реакции: если вошли в ZOC или вышли — триггерим овервотч
    this._triggerOverwatch(unit);

    this._pushLog(`${unit.name} переместился`, 'info');
    this._checkVictory();
    return true;
  }

  tryAttack(attacker, target) {
    if (this.finished) return false;
    if (!attacker || !target) return false;
    if (!attacker.alive || !target.alive) return false;
    if (attacker.faction !== this.currentFaction) return false;
    if (attacker.attackedThisTurn) return false;
    if (attacker.faction === target.faction) return false;
    if (attacker.distanceTo(target) > attacker.def.range) return false;

    let dmg = attacker.attackPower;

    // Фланг: диагональная атака +1
    const diagonal =
      Math.abs(attacker.x - target.x) === 1 &&
      Math.abs(attacker.y - target.y) === 1;
    if (diagonal) dmg += 1;

    // Укрытие защитника
    if (this.grid.isCover(target.x, target.y)) dmg = Math.max(1, dmg - 2);

    // Буст атакующего
    if (this.grid.boostAt(attacker.x, attacker.y) === 'attack') dmg += 2;
    // Буст защиты цели
    if (this.grid.boostAt(target.x, target.y) === 'defense') dmg = Math.max(1, dmg - 1);

    // Мораль атакующего
    if (attacker.morale < 25) dmg = Math.max(1, dmg - 1);

    // Редукция урона цели
    if (target.def.damageReduction) dmg = Math.max(1, dmg - target.def.damageReduction);
    if (target.shield > 0) { dmg = Math.max(0, dmg - target.shield); target.shield = 0; }

    target.takeDamage(dmg);
    attacker.attackedThisTurn = true;
    target.changeMorale(-15);
    this._pushLog(`${attacker.name} → ${target.name}: ${dmg} урона`, 'hit');

    if (!target.alive) {
      this._pushLog(`${target.name} уничтожен`, 'death');
      for (const ally of this.grid.unitsOf(target.faction)) {
        if (ally.distanceTo(target) <= 2) ally.changeMorale(-10);
      }
      this._unitById.delete(target.id);
      this.overwatch.delete(target.id);
    } else if (
      attacker.distanceTo(target) <= 1 &&
      attacker.faction !== target.faction
    ) {
      // Контратака
      const back = Math.max(1, Math.floor(target.attackPower * 0.4));
      attacker.takeDamage(back);
      this._pushLog(`${target.name} контратакует: ${back}`, 'hit');
      if (!attacker.alive) {
        this._pushLog(`${attacker.name} погиб в контратаке`, 'death');
        this._unitById.delete(attacker.id);
      }
    }
    this._checkVictory();
    return true;
  }

  tryAbility(unit, target = null) {
    if (this.finished) return false;
    if (!unit || !unit.alive) return false;
    if (unit.faction !== this.currentFaction) return false;
    if (!unit.def.ability) return false;
    if (!unit.useAbility()) return false;
    const a = unit.def.ability;

    if (a.id === 'volley') {
      if (target && target.alive) {
        target.takeDamage(2);
        this._pushLog(`${unit.name}: Залп (+2)`, 'ability');
        if (!target.alive) {
          this._pushLog(`${target.name} уничтожен`, 'death');
          this._unitById.delete(target.id);
        }
      }
    } else if (a.id === 'shield') {
      unit.heal(4);
      unit.shield = 1;
      this._pushLog(`${unit.name}: Щит (+4 HP)`, 'ability');
    } else if (a.id === 'dash') {
      unit._bonusMove = 3;
      unit.movedThisTurn = false;
      this._pushLog(`${unit.name}: Рывок (+3 движения)`, 'ability');
    } else if (a.id === 'burst') {
      if (target && target.alive) {
        const d1 = unit.attackPower;
        target.takeDamage(d1);
        this._pushLog(`${unit.name}: Залп-1 ${d1}`, 'ability');
        if (target.alive) {
          const d2 = unit.attackPower;
          target.takeDamage(d2);
          this._pushLog(`${unit.name}: Залп-2 ${d2}`, 'ability');
        }
        if (!target.alive) {
          this._pushLog(`${target.name} уничтожен`, 'death');
          this._unitById.delete(target.id);
        }
      }
    } else if (a.id === 'overwatch') {
      this.overwatch.add(unit.id);
      this._pushLog(`${unit.name}: Овервотч`, 'ability');
    }
    this._checkVictory();
    return true;
  }

  toggleOverwatch(unit) {
    if (!unit || !unit.alive) return;
    if (unit.faction !== this.currentFaction) return;
    if (this.overwatch.has(unit.id)) this.overwatch.delete(unit.id);
    else this.overwatch.add(unit.id);
    this._pushLog(`${unit.name}: ${this.overwatch.has(unit.id) ? 'Овервотч' : 'Снят овервотч'}`, 'ability');
  }

  _triggerOverwatch(movedUnit) {
    // Овервотч срабатывает, если юнит вошёл/вышел из ZOC врага с овервотчем.
    // Упрощённо: если movedUnit в радиусе 1 от любого врага с overwatch — удар.
    for (const enemy of this.grid.enemiesOf(movedUnit.faction)) {
      if (!this.overwatch.has(enemy.id)) continue;
      if (movedUnit.distanceTo(enemy) <= enemy.def.range) {
        const dmg = Math.max(1, Math.floor(enemy.attackPower * 0.75));
        movedUnit.takeDamage(dmg);
        this._pushLog(`${enemy.name}: овервотч → ${movedUnit.name} (${dmg})`, 'hit');
        if (!movedUnit.alive) {
          this._pushLog(`${movedUnit.name} уничтожен`, 'death');
          this._unitById.delete(movedUnit.id);
        }
        this.overwatch.delete(enemy.id);
      }
    }
  }

  _isInZoc(x, y, enemyPositions) {
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (enemyPositions.has(`${x + dx},${y + dy}`)) return true;
    }
    return false;
  }

  // ===== Ход =====
  endTurn() {
    if (this.finished) return;

    // Сброс флагов
    for (const u of this.grid.unitsOf(this.currentFaction)) u.resetTurn();
    for (const u of this.grid.units) u.tickCooldowns();
    for (const u of this.grid.units) u._bonusMove = 0;

    this.grid.removeDeadUnits();
    this._rebuildInitiative();
    this._checkVictory();
    if (this.finished) return;

    if (this.currentFaction === this.attackerFaction) {
      // Переход к защитнику
      this.currentFaction = this.defenderFaction;
      this.currentUnitIndex = 0;
      if (this.defenderFaction !== this.attackerFaction) {
        // Если ИИ — запускаем его асинхронно
        if (this.attackerIsAI || this.defenderFaction !== this.attackerFaction) {
          if (this._shouldAIControl(this.defenderFaction)) {
            this.ai.runTurn();
          }
        }
      }
    } else {
      this.currentFaction = this.attackerFaction;
      this.currentUnitIndex = 0;
      this.turn += 1;
      this._pushTurnLog();
    }
  }

  _shouldAIControl(faction) {
    // По умолчанию ИИ управляет защитником, если он не игрок.
    // В этой игре attacker = игрок, defender = ИИ (или наоборот при aiAttacker).
    if (faction === 'player') return false;
    return true;
  }

  nextUnit() {
    const order = this._orderFor(this.currentFaction);
    if (order.length === 0) return;
    this.currentUnitIndex = (this.currentUnitIndex + 1) % order.length;
  }

  _checkVictory() {
    const attackers = this.grid.unitsOf(this.attackerFaction);
    const defenders = this.grid.unitsOf(this.defenderFaction);
    if (attackers.length === 0) {
      this.finished = true;
      this.result = 'defender';
      this._pushLog('Победа защитника', 'turn');
    } else if (defenders.length === 0) {
      this.finished = true;
      this.result = 'attacker';
      this._pushLog('Победа атакующего', 'turn');
    }
  }

  _pushTurnLog() {
    const factionName =
      this.currentFaction === this.attackerFaction ? 'атакующий' : 'защитник';
    this._pushLog(`--- Ход ${this.turn} (${factionName}) ---`, 'turn');
  }

  _pushLog(line, kind = 'info') {
    pushLog(this, line, kind);
  }
}