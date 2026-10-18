import { TACTICAL_THEME, UNIT_VISUALS } from '../templates/VisualTheme.js';

export class TacticalRenderer {
  constructor({ screen, camera, state }) {
    this.screen = screen;
    this.camera = camera;
    this.state = state;
    this.cellSize = TACTICAL_THEME.cellSize;
    this.selectedUnit = null;
    this.hoverTile = null;
    this.reachableKeys = new Set();
    this.attackableKeys = new Set();
    this.pathTiles = [];
    this._flash = null;
  }

  setSelected(unit) {
    this.selectedUnit = unit;
    this._recomputeOverlays();
  }

  _recomputeOverlays() {
    this.reachableKeys.clear();
    this.attackableKeys.clear();
    this.pathTiles = [];
    const battle = this.state.tactical.battle;
    if (!battle || !this.selectedUnit || !battle.isPlayerTurn) return;
    const u = this.selectedUnit;
    if (!u.movedThisTurn) {
      const reach = battle.grid.reachableTiles(u, u.currentMove);
      for (const k of reach.keys()) this.reachableKeys.add(k);
    }
    for (const t of battle.grid.tilesInRange(u)) {
      this.attackableKeys.add(`${t.x},${t.y}`);
    }
  }

  setHover(tile) {
    this.hoverTile = tile;
    this.pathTiles = [];
    const battle = this.state.tactical.battle;
    if (!battle || !this.selectedUnit || !this.hoverTile) return;
    if (!this.reachableKeys.has(`${this.hoverTile.x},${this.hoverTile.y}`)) return;
    this.pathTiles = battle.grid.pathTo(this.selectedUnit, this.hoverTile.x, this.hoverTile.y);
  }

  flash(x, y, color) {
    this._flash = { x, y, color, t: 0.6 };
  }

  cellFromWorld(wx, wy) {
    const s = this.cellSize;
    return { x: Math.floor(wx / s), y: Math.floor(wy / s) };
  }

  update(dt) {
    if (this._flash) {
      this._flash.t -= dt;
      if (this._flash.t <= 0) this._flash = null;
    }
  }

  render() {
    const battle = this.state.tactical.battle;
    if (!battle) return;
    const ctx = this.screen.ctx;
    const s = this.cellSize;
    const grid = battle.grid;

    ctx.save();
    this.camera.apply(ctx);

    // 0) Фон арены
    ctx.fillStyle = TACTICAL_THEME.bgArena;
    ctx.fillRect(-40, -40, grid.width * s + 80, grid.height * s + 80);

    // 1) Клетки
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const wx = x * s, wy = y * s;
        let fill = (x + y) % 2 === 0 ? TACTICAL_THEME.bgCellA : TACTICAL_THEME.bgCellB;
        if (grid.isObstacle(x, y)) fill = TACTICAL_THEME.obstacleFill;
        else if (grid.isCover(x, y)) fill = TACTICAL_THEME.coverFill;
        ctx.fillStyle = fill;
        ctx.fillRect(wx, wy, s, s);

        // Укрытие — внутренний квадрат
        if (grid.isCover(x, y) && !grid.isObstacle(x, y)) {
          ctx.fillStyle = TACTICAL_THEME.coverInner;
          ctx.fillRect(wx + s * 0.28, wy + s * 0.28, s * 0.44, s * 0.44);
        }

        // Буст
        const boost = grid.boostAt(x, y);
        if (boost) {
          ctx.beginPath();
          ctx.arc(wx + s / 2, wy + s / 2, s * 0.2, 0, Math.PI * 2);
          ctx.fillStyle =
            boost === 'attack' ? TACTICAL_THEME.boostAttack :
            boost === 'defense' ? TACTICAL_THEME.boostDefense :
            TACTICAL_THEME.boostSpeed;
          ctx.fill();
        }

        // Сетка
        ctx.strokeStyle = TACTICAL_THEME.gridLine;
        ctx.lineWidth = 1 / this.camera.zoom;
        ctx.strokeRect(wx, wy, s, s);

        // Подсветка доступных
        const key = `${x},${y}`;
        if (this.reachableKeys.has(key)) {
          ctx.fillStyle = TACTICAL_THEME.reachable;
          ctx.fillRect(wx, wy, s, s);
        }
        // Подсветка радиуса атаки
        if (this.attackableKeys.has(key) && !this.reachableKeys.has(key)) {
          ctx.fillStyle = TACTICAL_THEME.attackZone;
          ctx.fillRect(wx, wy, s, s);
        }
      }
    }

    // 2) Путь (линия)
    if (this.pathTiles.length > 0) {
      ctx.strokeStyle = TACTICAL_THEME.pathStroke;
      ctx.lineWidth = Math.max(2, 3 / this.camera.zoom);
      ctx.beginPath();
      const startCx = this.selectedUnit.x * s + s / 2;
      const startCy = this.selectedUnit.y * s + s / 2;
      ctx.moveTo(startCx, startCy);
      for (const t of this.pathTiles) {
        ctx.lineTo(t.x * s + s / 2, t.y * s + s / 2);
      }
      ctx.stroke();
      // Точки пути
      for (const t of this.pathTiles) {
        ctx.beginPath();
        ctx.arc(t.x * s + s / 2, t.y * s + s / 2, 3, 0, Math.PI * 2);
        ctx.fillStyle = TACTICAL_THEME.pathFill;
        ctx.fill();
      }
    }

    // 3) ZOC-подсветка (тонкая рамка вокруг врагов)
    for (const enemy of grid.enemiesOf(battle.attackerFaction)) {
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const zx = enemy.x + dx, zy = enemy.y + dy;
        if (!grid.inBounds(zx, zy)) continue;
        ctx.strokeStyle = TACTICAL_THEME.zocBorder;
        ctx.lineWidth = 1.5 / this.camera.zoom;
        ctx.strokeRect(zx * s + 3, zy * s + 3, s - 6, s - 6);
      }
    }

    // 4) Флеш
    if (this._flash) {
      const a = Math.max(0, this._flash.t / 0.6);
      ctx.beginPath();
      ctx.arc(
        this._flash.x * s + s / 2,
        this._flash.y * s + s / 2,
        s * (0.6 + (1 - a) * 0.5), 0, Math.PI * 2,
      );
      ctx.strokeStyle = this._flash.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3 / this.camera.zoom;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5) Юниты
    const currentId = battle.currentUnitId;
    for (const u of grid.units) {
      if (!u.alive) continue;
      this._renderUnit(ctx, u, s, currentId);
    }

    ctx.restore();
  }

  _renderUnit(ctx, u, s, currentId) {
    const battle = this.state.tactical.battle;
    const wx = u.x * s, wy = u.y * s;
    const cx = wx + s / 2, cy = wy + s / 2;
    const r = s * TACTICAL_THEME.unitRadius;
    const visual = UNIT_VISUALS[u.type] || UNIT_VISUALS.infantry;

    // Тень
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.4, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = TACTICAL_THEME.unitShadow;
    ctx.fill();

    // Круг
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = visual.color;
    ctx.fill();

    // Обводка фракции
    const isPlayer = u.faction === battle.attackerFaction;
    ctx.strokeStyle = isPlayer ? '#58a6ff' : '#f85149';
    ctx.lineWidth = Math.max(2, 3 / this.camera.zoom);
    ctx.stroke();

    // Щит
    if (u.shield > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
      ctx.strokeStyle = TACTICAL_THEME.shieldRing;
      ctx.lineWidth = 2 / this.camera.zoom;
      ctx.stroke();
    }

    // Овервотч
    if (battle.overwatch.has(u.id)) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = TACTICAL_THEME.overwatchStroke;
      ctx.setLineDash([4 / this.camera.zoom, 3 / this.camera.zoom]);
      ctx.lineWidth = 2 / this.camera.zoom;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // HP-бар
    const hpFrac = u.hp / u.maxHp;
    ctx.fillStyle = TACTICAL_THEME.hpBg;
    ctx.fillRect(wx + 4, wy + s - 9, s - 8, TACTICAL_THEME.hpBarHeight);
    ctx.fillStyle = hpFrac > 0.5 ? TACTICAL_THEME.hpGood :
                   hpFrac > 0.25 ? TACTICAL_THEME.hpWarn : TACTICAL_THEME.hpBad;
    ctx.fillRect(wx + 4, wy + s - 9, (s - 8) * hpFrac, TACTICAL_THEME.hpBarHeight);

    // Мораль
    ctx.fillStyle = TACTICAL_THEME.moraleBg;
    ctx.fillRect(wx + 4, wy + 4, s - 8, TACTICAL_THEME.moraleBarHeight);
    ctx.fillStyle = u.morale > 70 ? TACTICAL_THEME.hpGood :
                   u.morale > 30 ? TACTICAL_THEME.hpWarn : TACTICAL_THEME.hpBad;
    ctx.fillRect(wx + 4, wy + 4, (s - 8) * (u.morale / 100), TACTICAL_THEME.moraleBarHeight);

    // Иконка
    ctx.fillStyle = TACTICAL_THEME.iconColor;
    ctx.font = `bold ${Math.round(s * TACTICAL_THEME.iconFontScale)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(visual.icon, cx, cy);

    // Готовая способность
    if (u.def.ability && u.abilityCooldown === 0 && !u.usedAbilityThisTurn) {
      ctx.beginPath();
      ctx.arc(wx + s - 8, wy + 8, 4, 0, Math.PI * 2);
      ctx.fillStyle = TACTICAL_THEME.abilityReady;
      ctx.fill();
    }

    // Выделение
    if (this.selectedUnit && u.id === this.selectedUnit.id) {
      ctx.strokeStyle = TACTICAL_THEME.selectedStroke;
      ctx.lineWidth = Math.max(2, 3 / this.camera.zoom);
      ctx.strokeRect(wx + 1, wy + 1, s - 2, s - 2);
    }

    // Активный юнит (чей ход) — пульсирующая рамка
    if (u.id === currentId) {
      ctx.strokeStyle = '#3fb950';
      ctx.lineWidth = Math.max(2, 2.5 / this.camera.zoom);
      ctx.setLineDash([6 / this.camera.zoom, 4 / this.camera.zoom]);
      ctx.strokeRect(wx - 2, wy - 2, s + 4, s + 4);
      ctx.setLineDash([]);
    }
  }
}