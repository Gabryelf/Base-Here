// src/components/battle/attack-line-overlay.tsx
import { StyleSheet, View } from 'react-native';
import { FIELD_SIZE } from '@/game/types';
import { useTheme } from '@/hooks/use-theme';

export type AttackLine = {
  /** Откуда (своё поле, визуальный row — 0 сверху, 4 снизу для игрока) */
  from: { row: number; col: number };
  /** Куда (вражеское поле, визуальный row — 0 сверху, 4 снизу для врага) */
  to:
    | { type: 'avatar'; row: number; col: number }
    | { type: 'base'; col: number };
};

type Props = {
  line: AttackLine | null;
};

/**
 * 2D-линия атаки: от своего аватара к цели.
 * Рисуется как цепочка точек (без transformOrigin).
 * Координаты — в процентах от родителя (обёрнут в position: absolute поверх двух BattleCanvas).
 *
 * ВАЖНО: родитель должен охватывать оба поля + divider. Тогда визуальные координаты
 * считаются так:
 * - собственное поле — в нижней половине (визуально)
 * - вражеское поле — в верхней половине
 *
 * Проще: линия идёт от точки в нижней части (свой аватар) к точке в верхней части
 * (вражеская ячейка). Координаты по вертикали — в % от общей высоты (0..100):
 * - своё поле: y = 50 + (row + 0.5) / FIELD_SIZE * 50  (нижняя половина)
 * - вражеское поле: y = (row + 0.5) / FIELD_SIZE * 50  (верхняя половина)
 *
 * Горизонталь: x = (col + 0.5) / FIELD_SIZE * 100.
 */
export function AttackLineOverlay({ line }: Props) {
  const theme = useTheme();
  if (!line) return null;

  // Свой аватар — нижняя половина (50..100)
  const fromX = ((line.from.col + 0.5) / FIELD_SIZE) * 100;
  const fromY = 50 + ((line.from.row + 0.5) / FIELD_SIZE) * 50;

  // Цель — верхняя половина (0..50)
  let toX: number, toY: number;
  if (line.to.type === 'base') {
    // База врага — над верхним полем (в хедере). Упростим: y = 0, x = столбец.
    toX = ((line.to.col + 0.5) / FIELD_SIZE) * 100;
    toY = 0;
  } else {
    toX = ((line.to.col + 0.5) / FIELD_SIZE) * 100;
    toY = ((line.to.row + 0.5) / FIELD_SIZE) * 50;
  }

  const DOTS = 24;
  const dots = [];
  for (let i = 0; i <= DOTS; i++) {
    const t = i / DOTS;
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t;
    dots.push(
      <View
        key={i}
        style={[
          styles.dot,
          {
            left: `${x}%`,
            top: `${y}%`,
            backgroundColor: theme.danger,
            opacity: 0.5 + t * 0.5,
          },
        ]}
      />,
    );
  }

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {dots}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 700,
  },
  dot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: -3,
    marginTop: -3,
  },
});