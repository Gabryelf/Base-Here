## versions 0.0.1 - 0.0.9

```text
Base-Here/
├── src/
│   ├── app/                    # маршруты (expo-router)
│   │   ├── _layout.tsx         # корневой Stack
│   │   ├── (tabs)/             # вкладки лобби
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx       # Коллекция
│   │   │   ├── decks.tsx       # Колоды
│   │   │   ├── fleet.tsx       # Флот
│   │   │   ├── map.tsx         # Карта
│   │   │   └── shop.tsx        # Магазин
│   │   ├── battle.tsx          # бой
│   │   └── deck-editor.tsx     # редактор колоды
│   ├── components/             # UI-кит
│   │   ├── themed-text.tsx
│   │   ├── screen-shell.tsx
│   │   ├── battle-canvas.tsx   # 2D-сетка боя
│   │   ├── avatar-preview-3d.tsx  # 3D-превью (изолировано)
│   │   ├── avatar-detail-sheet.tsx # модалка с превью
│   │   └── ui/
│   │       ├── button.tsx
│   │       ├── panel.tsx
│   │       ├── resource-bar.tsx
│   │       └── sheet.tsx       # замена Modal
│   ├── constants/
│   │   └── theme.ts
│   ├── game/
│   │   ├── types.ts            # типы + константы
│   │   ├── starter-data.ts     # каталог карт, стартовый профиль
│   │   ├── battle-engine.ts    # движок боя (триггеры, цели, атаки)
│   │   └── store.ts            # zustand + AsyncStorage
│   └── hooks/
│       └── use-theme.ts
├── assets/
├── app.json
├── babel.config.js
└── package.json
```

## versions 0.1.0 - 0.1.3

```text
src/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx           # тонкий — только рендер
│   │   ├── decks.tsx
│   │   ├── fleet.tsx
│   │   ├── map.tsx
│   │   ├── shop.tsx
│   │   └── _layout.tsx         # с иконками из assets
│   ├── battle.tsx               # тонкий — только композиция
│   └── deck-editor.tsx
├── components/
│   ├── battle/
│   │   ├── battle-header.tsx         # хедер с базой врага + кнопки
│   │   ├── battle-footer.tsx         # футер с рукой + база игрока
│   │   ├── battle-hand.tsx           # рука карт (3 карты)
│   │   ├── battle-base-bar.tsx       # полоска базы (5 ячеек)
│   │   ├── battle-result-overlay.tsx # оверлей результата
│   │   ├── battle-cast-overlay.tsx   # анимация каста
│   │   ├── battle-hint-overlay.tsx   # подсказка по триггерам
│   │   └── battle-log-sheet.tsx      # лог (уже есть)
│   ├── battle-canvas.tsx
│   ├── avatar-detail-sheet.tsx
│   └── ... (остальное как есть)
├── hooks/
│   ├── use-theme.ts
│   └── use-battle.ts                  # вся логика боя (state + actions)
├── game/
│   ├── types.ts
│   ├── starter-data.ts
│   ├── battle-engine.ts
│   └── store.ts
└── constants/
    └── theme.ts
```
