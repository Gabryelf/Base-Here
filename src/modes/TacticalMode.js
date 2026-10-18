import { Mode } from '../core/Mode.js';
import { TacticalBattle } from '../tactical/TacticalBattle.js';
import { TacticalRenderer } from '../render/TacticalRenderer.js';
import { FACTION_PLAYER } from '../data/Factions.js';
import { collectSynergyEffects } from '../data/Synergies.js';

export class TacticalMode extends Mode {
  constructor(ctx) {
    super(ctx);
    this.renderer = new TacticalRenderer(ctx);
    this._unsubs = [];
    this._finishing = false;
  }

  onEnter() {
    this.ctx.state.mode = 'tactical';
    const cfg = this.ctx.state.tactical.config;
    if (!cfg) {
      this._exitToStrategy();
      return;
    }
    const tile = this.ctx.state.strategy.tiles.get(cfg.locationKey);
    if (!tile) {
      this._exitToStrategy();
      return;
    }

    // Роли: если aiAttacker — игрок защищается
    const playerIsAttacker = !cfg.aiAttacker;

    // Собираем юнитов игрока
    const playerUnits = this.ctx.state
      .getUnitsAt(FACTION_PLAYER, cfg.locationKey)
      .map((u) => ({
        id: u.id, type: u.type, hp: u.hp, maxHp: u.maxHp,
        morale: u.morale, locationKey: u.locationKey,
      }));

    // Юниты противника
    const enemyUnits = this._buildEnemyUnits(cfg, tile);

    // Синергии локации применяем к юнитам игрока
    const synergyFx = tile.location
      ? collectSynergyEffects(tile.location.getBuildings())
      : { hpBonus: {}, recruitDiscount: {}, battleStartMorale: 0 };
    for (const u of playerUnits) {
      const bonusHp = synergyFx.hpBonus?.[u.type] || 0;
      u.maxHp = (u.maxHp || 0) + bonusHp;
      u.hp = (u.hp || 0) + bonusHp;
      if (synergyFx.battleStartMorale) {
        u.morale = Math.min(100, (u.morale ?? 100) + synergyFx.battleStartMorale);
      }
    }

    const seed = (tile.q * 73856093) ^ (tile.r * 19349663) ^ (Date.now() & 0xffff);
    const battle = new TacticalBattle({
      attackerFaction: playerIsAttacker ? FACTION_PLAYER : cfg.defenderFaction,
      defenderFaction: playerIsAttacker ? cfg.defenderFaction : FACTION_PLAYER,
      locationKey: cfg.locationKey,
      attackerUnits: playerIsAttacker ? playerUnits : enemyUnits,
      defenderUnits: playerIsAttacker ? enemyUnits : playerUnits,
      seed,
      attackerIsAI: !playerIsAttacker,
    });

    this.ctx.state.tactical.battle = battle;
    this.ctx.state.tactical.selectedUnit = null;
    this.ctx.state.tactical.playerIsAttacker = playerIsAttacker;

    // Камера
    const s = this.renderer.cellSize;
    this.ctx.camera.x = (battle.grid.width * s) / 2;
    this.ctx.camera.y = (battle.grid.height * s) / 2;
    this.ctx.camera.zoom = Math.min(
      (this.ctx.screen.width - 30) / (battle.grid.width * s),
      (this.ctx.screen.height - 200) / (battle.grid.height * s),
      1.4,
    );

    this._subscribe();
    this.ctx.bus.emit('battle:started', { battle });
    this.ctx.bus.emit('battle:updated');

    // Если ИИ ходит первым — запускаем
    if (!battle.isPlayerTurn && battle.attackerIsAI) {
      setTimeout(() => {
        if (this.ctx.state.tactical.battle === battle && !battle.finished) {
          battle.ai.runTurn();
          this.ctx.bus.emit('battle:updated');
        }
      }, 400);
    }
  }

  _buildEnemyUnits(cfg, tile) {
    if (cfg.defenderFaction === 'neutral') {
      const g = Math.max(1, tile.garrison || 1);
      const arr = [];
      for (let i = 0; i < g; i++) {
        arr.push({ type: i === 0 && g >= 3 ? 'heavy' : 'infantry' });
      }
      return arr;
    }
    const arr = this.ctx.state.getUnitsAt(cfg.defenderFaction, cfg.locationKey)
      .map((u) => ({
        id: u.id, type: u.type, hp: u.hp, maxHp: u.maxHp,
        morale: u.morale, locationKey: u.locationKey,
      }));
    if (arr.length === 0) arr.push({ type: 'infantry' });
    return arr;
  }

  onExit() {
    const battle = this.ctx.state.tactical.battle;
    if (battle?.ai) battle.ai.dispose();
    this.ctx.state.tactical.battle = null;
    this.ctx.state.tactical.config = null;
    this.ctx.state.tactical.locationKey = null;
    this.ctx.state.tactical.selectedUnit = null;
    this._unsubscribe();
    this._finishing = false;
  }

  _subscribe() {
    const onAction = ({ action, payload }) => this._handleBattleAction(action, payload);
    this.ctx.bus.on('battle:action', onAction);
    this._unsubs.push(() => this.ctx.bus.off('battle:action', onAction));

    const onSelect = ({ unitId }) => {
      const b = this.ctx.state.tactical.battle;
      if (!b) return;
      const u = b.getUnit(unitId);
      this.ctx.state.tactical.selectedUnit = u;
      this.renderer.setSelected(u);
      this.ctx.bus.emit('battle:updated');
    };
    this.ctx.bus.on('battle:select', onSelect);
    this._unsubs.push(() => this.ctx.bus.off('battle:select', onSelect));
  }

  _unsubscribe() {
    for (const fn of this._unsubs) fn();
    this._unsubs = [];
  }

  _handleBattleAction(action, payload) {
    const battle = this.ctx.state.tactical.battle;
    if (!battle || battle.finished) return;

    if (action === 'end-turn') {
      if (!battle.isPlayerTurn) return;
      battle.endTurn();
      this.renderer.setSelected(null);
      this.ctx.state.tactical.selectedUnit = null;
      this.ctx.bus.emit('battle:updated');
      return;
    }

    if (action === 'retreat') {
      battle.finished = true;
      battle.result = battle.isPlayerTurn ? 'defender' : 'attacker';
      this._finishBattle();
      return;
    }

    if (action === 'next-unit') {
      battle.nextUnit();
      const u = battle.currentUnit;
      this.ctx.state.tactical.selectedUnit = u;
      this.renderer.setSelected(u);
      this.ctx.bus.emit('battle:updated');
      return;
    }

    if (action === 'ability') {
      const sel = this.renderer.selectedUnit;
      if (!sel || !battle.isPlayerTurn) return;
      // Цель — ближайший враг в радиусе
      let target = null;
      const enemies = battle.grid.enemiesOf(sel.faction)
        .filter((e) => sel.distanceTo(e) <= sel.def.range)
        .sort((a, b) => a.hp - b.hp);
      if (enemies.length > 0) target = enemies[0];
      const ok = battle.tryAbility(sel, target);
      if (ok) {
        this.renderer.flash(sel.x, sel.y, '#d29922');
        this.renderer.setSelected(sel); // пересчёт reachable после dash
        this.ctx.bus.emit('battle:updated');
      }
      return;
    }

    if (action === 'overwatch') {
      const sel = this.renderer.selectedUnit;
      if (!sel || !battle.isPlayerTurn) return;
      battle.toggleOverwatch(sel);
      this.ctx.bus.emit('battle:updated');
    }
  }

  update(dt) {
    this.renderer.update(dt);
    const battle = this.ctx.state.tactical.battle;
    if (battle && battle.finished && !this._finishing) {
      this._finishing = true;
      setTimeout(() => this._finishBattle(), 700);
    }
  }

  render() { this.renderer.render(); }

  onPointerDown(worldPos) {
    const battle = this.ctx.state.tactical.battle;
    if (!battle || battle.finished) return;
    const { x, y } = this.renderer.cellFromWorld(worldPos.x, worldPos.y);
    if (!battle.grid.inBounds(x, y)) return;

    const clicked = battle.grid.unitAt(x, y);
    const selected = this.renderer.selectedUnit;

    // 1) Клик по своему юниту — выбрать
    if (clicked && clicked.faction === battle.attackerFaction && battle.isPlayerTurn) {
      this.renderer.setSelected(clicked);
      this.ctx.state.tactical.selectedUnit = clicked;
      this.ctx.bus.emit('battle:updated');
      return;
    }

    if (!selected || !battle.isPlayerTurn) return;

    // 2) Клик по врагу — атака
    if (clicked && clicked.faction !== battle.attackerFaction) {
      if (battle.tryAttack(selected, clicked)) {
        this.renderer.flash(clicked.x, clicked.y, '#f85149');
        this.renderer.setSelected(selected);
        if (!clicked.alive) this.renderer.flash(clicked.x, clicked.y, '#7a1f1f');
        this.ctx.bus.emit('battle:updated');
      }
      return;
    }

    // 3) Клик по пустой — движение
    if (!clicked) {
      if (battle.tryMove(selected, x, y)) {
        this.renderer.setSelected(selected);
        this.ctx.bus.emit('battle:updated');
      }
    }
  }

  onPointerMove(worldPos) {
    const battle = this.ctx.state.tactical.battle;
    if (!battle || battle.finished) return;
    const { x, y } = this.renderer.cellFromWorld(worldPos.x, worldPos.y);
    if (!battle.grid.inBounds(x, y)) {
      this.renderer.setHover(null);
      return;
    }
    this.renderer.setHover({ x, y });
  }

  _syncBackToStrategy(battle) {
    // Синхронизация по id, а не по индексу
    const isPlayerAttacker = this.ctx.state.tactical.playerIsAttacker;
    const playerFaction = FACTION_PLAYER;

    // Юниты игрока в стратегии на этой локации
    const stratPlayer = this.ctx.state.getUnitsAt(playerFaction, battle.locationKey);
    const battlePlayer = battle.grid.units.filter(
      (u) => u.faction === playerFaction,
    );
    const battlePlayerById = new Map(battlePlayer.map((u) => [u.id, u]));

    for (const su of stratPlayer) {
      const bu = battlePlayerById.get(su.id);
      if (bu) {
        su.hp = bu.alive ? bu.hp : 0;
        su.morale = bu.morale;
        su.locationKey = battle.locationKey;
      } else {
        su.hp = 0;
      }
    }
    // Мораль выживших
    for (const su of stratPlayer) {
      if (su.hp > 0) su.morale = Math.min(100, su.morale + (battle.result === 'attacker' && isPlayerAttacker ? 10 : 0));
    }

    // Юниты противника (если не нейтралы)
    if (battle.defenderFaction !== 'neutral' && battle.defenderFaction !== FACTION_PLAYER) {
      const stratEnemy = this.ctx.state.getUnitsAt(
        battle.defenderFaction, battle.locationKey,
      );
      const battleEnemy = battle.grid.units.filter(
        (u) => u.faction === battle.defenderFaction,
      );
      const battleEnemyById = new Map(battleEnemy.map((u) => [u.id, u]));
      for (const su of stratEnemy) {
        const bu = battleEnemyById.get(su.id);
        if (bu) {
          su.hp = bu.alive ? bu.hp : 0;
          su.morale = bu.morale;
        } else {
          su.hp = 0;
        }
      }
    }

    this.ctx.state.removeDeadUnits();
  }

  _finishBattle() {
    const battle = this.ctx.state.tactical.battle;
    if (!battle) return;
    battle._syncBack?.(battle);
    this._syncBackToStrategy(battle);

    const tile = this.ctx.state.strategy.tiles.get(battle.locationKey);
    if (tile) {
      const playerWon =
        (battle.result === 'attacker' && this.ctx.state.tactical.playerIsAttacker) ||
        (battle.result === 'defender' && !this.ctx.state.tactical.playerIsAttacker);

      if (playerWon) {
        tile.owner = FACTION_PLAYER;
        if (tile.garrison != null) tile.garrison = 0;
        tile.defense = tile.getTotalDefense();
        this.ctx.bus.emit('tile:captured', {
          faction: FACTION_PLAYER, q: tile.q, r: tile.r,
        });
      } else {
        if (tile.owner === 'neutral') {
          const surv = battle.grid.unitsOf(battle.defenderFaction).length;
          tile.garrison = Math.max(0, surv);
        }
        tile.defense = tile.getTotalDefense();
      }
    }
    this.ctx.bus.emit('battle:finished', { result: battle.result });
    setTimeout(() => this._exitToStrategy(), 600);
  }

  _exitToStrategy() {
    this.ctx.bus.emit('mode:requestSwitch', { name: 'strategy' });
  }
}