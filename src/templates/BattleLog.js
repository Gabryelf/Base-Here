// Утилиты форматирования боевого лога. Чистые функции.
const MAX_LINES = 60;

export function pushLog(battle, line, kind = 'info') {
  battle.log.push({ line, kind, turn: battle.turn });
  while (battle.log.length > MAX_LINES) battle.log.shift();
}

export function lastLog(battle, n = 3) {
  return battle.log.slice(-n);
}

// Формат: { line, kind, turn }
// kind: 'info' | 'hit' | 'heal' | 'death' | 'ability' | 'turn'
export function formatLogEntry(entry) {
  return entry.line;
}