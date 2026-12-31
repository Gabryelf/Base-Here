// src/game/event-engine.ts
import type {
    CheckpointKind,
    EventKind,
    PathCheckpoint,
    Planet,
} from './types';
import { CHECKPOINT_DISTANCE, MAX_CHECKPOINTS } from './types';

/**
 * Сгенерировать транзитный путь от fromPlanet к toPlanet.
 *
 * Логика:
 * - Количество чекпоинтов = ceil(distance / CHECKPOINT_DISTANCE), минимум 2, максимум MAX_CHECKPOINTS.
 * - Тип чекпоинта: на планете — враги, на станции — мирные.
 * - Событие: случайное из 3 для типа.
 * - Позиция: интерполяция между from и to (равномерно).
 */
export function buildPath(from: Planet, to: Planet): PathCheckpoint[] {
    const total = to.distance;
    const count = Math.max(
        2,
        Math.min(MAX_CHECKPOINTS, Math.ceil(total / CHECKPOINT_DISTANCE)),
    );

    const path: PathCheckpoint[] = [];
    const targetKind: CheckpointKind = to.type === 'station' ? 'friendly' : 'enemy';

    for (let i = 0; i < count; i++) {
        const t = (i + 1) / (count + 1);
        const x = from.position.x + (to.position.x - from.position.x) * t;
        const z = from.position.z + (to.position.z - from.position.z) * t;

        // Тип: с вероятностью 70% — целевой, 30% — противоположный
        const kind: CheckpointKind = Math.random() < 0.7 ? targetKind : (targetKind === 'enemy' ? 'friendly' : 'enemy');
        const event = pickEventForKind(kind);

        path.push({
            id: `cp_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            kind,
            event,
            position: { x, z },
            passed: false,
        });
    }

    return path;
}

/** Выбрать случайное событие для типа чекпоинта */
function pickEventForKind(kind: CheckpointKind): EventKind {
    if (kind === 'enemy') {
        const events: EventKind[] = ['race', 'battle', 'negotiation'];
        return events[Math.floor(Math.random() * events.length)];
    } else {
        const events: EventKind[] = ['trade', 'defend', 'escort'];
        return events[Math.floor(Math.random() * events.length)];
    }
}

/** Человекочитаемое описание события */
export function describeEvent(event: EventKind): { title: string; description: string } {
    switch (event) {
        case 'race':
            return {
                title: 'Гонка',
                description: 'Вражеские корабли гонятся за тобой. Успей добраться до финиша!',
            };
        case 'battle':
            return {
                title: 'Схватка',
                description: 'Враги атакуют! Сбей как можно больше кораблей.',
            };
        case 'negotiation':
            return {
                title: 'Переговоры',
                description: 'Враги готовы говорить. Сыграй в игру на память, чтобы договориться.',
            };
        case 'trade':
            return {
                title: 'Торг',
                description: 'Станция готова торговать. Сыграй в игру на память — выиграй ресурсы.',
            };
        case 'defend':
            return {
                title: 'Защита станции',
                description: 'Налётчики атакуют станцию! Сбей их.',
            };
        case 'escort':
            return {
                title: 'Сопровождение',
                description: 'Защити союзные корабли от астероидов и врагов.',
            };
    }
}

/** Цвет чекпоинта (для UI) */
export function checkpointColor(kind: CheckpointKind): string {
    return kind === 'enemy' ? '#ef4444' : '#22c55e';
}