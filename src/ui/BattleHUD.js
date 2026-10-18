import { TACTICAL_THEME, UNIT_VISUALS, FACTION_SHORT } from '../templates/VisualTheme.js';
import { formatLogEntry } from '../templates/BattleLog.js';

export class BattleHUD {
  constructor({ bus, state }) {
    this.bus = bus;
    this.state = state;
    this.el = document.createElement('div');
    this.el.id = 'battle-hud';
    Object.assign(this.el.style, {
      position: 'absolute', left: '0', right: '0', bottom: '0',
      padding: '10px 12px',
      paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
      display: 'none', gap: '8px',
      justifyContent: 'space-between', alignItems: 'center',
      background: 'linear-gradient(to top, rgba(0,0,0,0.85), rgba(0,0,0,0))',
      flexWrap: 'wrap',
      fontFamily: 'system-ui, sans-serif',
    });
    document.getElementById('ui-overlay').appendChild(this.el);

    this.bus.on('battle:started', () => this.show());
    this.bus.on('battle:finished', () => this.hide());
    this.bus.on('battle:updated', () => this._render());
    this.bus.on('mode:changed', ({ name }) => { if (name !== 'tactical') this.hide(); });

    this.el.addEventListener('click', (e) => {
      const action = e.target.getAttribute?.('data-action');
      if (action) this.bus.emit('battle:action', { action });
    });
  }

  show() { this.el.style.display = 'flex'; this._render(); }
  hide() { this.el.style.display = 'none'; }

  _render() {
    const b = this.state.tactical.battle;
    if (!b) return;
    const isPlayer = b.isPlayerTurn;
    const attackerCount = b.grid.unitsOf(b.attackerFaction).length;
    const defenderCount = b.grid.unitsOf(b.defenderFaction).length;
    const sel = this.state.tactical.selectedUnit || null;
    const current = b.currentUnit;

    // Инициатива — список юнитов текущей фракции
    const order = b._orderFor(b.currentFaction)
      .map((id) => b.getUnit(id))
      .filter(Boolean);
    const initiativeHtml = order.map((u) => {
      const visual = UNIT_VISUALS[u.type] || UNIT_VISUALS.infantry;
      const isCurrent = current && u.id === current.id;
      const isSel = sel && u.id === sel.id;
      return `
        <span data-action="select" data-unit-id="${u.id}"
          style="display:inline-flex;align-items:center;gap:3px;padding:2px 5px;
          border-radius:4px;font-size:11px;
          background:${isCurrent ? 'rgba(63,185,80,0.25)' : 'rgba(0,0,0,0.3)'};
          border:1px solid ${isSel ? '#e6e6e6' : isCurrent ? '#3fb950' : '#2d333b'};
          color:${visual.color};cursor:pointer">
          <b>${visual.icon}</b>
          <span style="color:#adbac7">${u.hp}/${u.maxHp}</span>
        </span>
      `;
    }).join('');

    let selHtml = '';
    if (sel && sel.alive) {
      const abilityReady = sel.def.ability && sel.abilityCooldown === 0 && !sel.usedAbilityThisTurn;
      const hasOverwatch = b.overwatch.has(sel.id);
      selHtml = `
        <div style="display:flex;gap:8px;align-items:center;font-size:11px;color:#adbac7;flex-wrap:wrap">
          <span>Выбран:
            <b style="color:${(UNIT_VISUALS[sel.type] || {}).color || '#e6e6e6'}">
              ${sel.def.name}
            </b>
          </span>
          <span>HP ${sel.hp}/${sel.maxHp}</span>
          <span>Мораль ${Math.round(sel.morale)}%</span>
          ${sel.def.ability
            ? `<button class="btn" data-action="ability" ${(!abilityReady || !isPlayer) ? 'disabled' : ''}
                title="${sel.def.ability.desc}">
                ✦ ${sel.def.ability.name}${sel.abilityCooldown > 0 ? ` (${sel.abilityCooldown})` : ''}
              </button>`
            : ''}
          <button class="btn" data-action="overwatch" ${!isPlayer ? 'disabled' : ''}
            style="${hasOverwatch ? 'background:#7a5a1f' : ''}">
            ◉ Овервотч
          </button>
        </div>
      `;
    }

    const logs = b.log.slice(-3).map((entry) => {
      const color =
        entry.kind === 'hit' ? '#f85149' :
        entry.kind === 'heal' ? '#3fb950' :
        entry.kind === 'ability' ? '#d29922' :
        entry.kind === 'death' ? '#7a1f1f' :
        entry.kind === 'turn' ? '#58a6ff' : '#8b949e';
      return `<div style="font-size:11px;color:${color}">${formatLogEntry(entry)}</div>`;
    }).join('');

    this.el.innerHTML = `
      <div style="display:flex;gap:10px;align-items:center;font-size:12px;color:#adbac7;flex-wrap:wrap">
        <b style="color:#e6e6e6;font-size:13px">Бой · Ход ${b.turn}</b>
        <span>${FACTION_SHORT[b.attackerFaction] || b.attackerFaction}:
          <b style="color:#58a6ff">${attackerCount}</b></span>
        <span>${FACTION_SHORT[b.defenderFaction] || b.defenderFaction}:
          <b style="color:#f85149">${defenderCount}</b></span>
        <span style="color:${isPlayer ? '#3fb950' : '#d29922'}">
          ${isPlayer ? '● ваш ход' : '● ход противника'}
        </span>
        <div style="display:flex;gap:3px;flex-wrap:wrap">${initiativeHtml}</div>
        ${selHtml}
      </div>
      <div style="display:flex;flex-direction:column;gap:1px;flex:1;min-width:160px;max-width:340px">
        ${logs}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-action="next-unit" ${isPlayer ? '' : 'disabled'}>→ Юнит</button>
        <button class="btn primary" data-action="end-turn" ${isPlayer ? '' : 'disabled'}>Конец хода</button>
        <button class="btn danger" data-action="retreat">Отступить</button>
      </div>
    `;

    // Клик по инициативе — выбор юнита
    this.el.querySelectorAll('[data-action="select"]').forEach((node) => {
      node.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = parseInt(node.getAttribute('data-unit-id'), 10);
        this.bus.emit('battle:select', { unitId: id });
      });
    });
  }
}