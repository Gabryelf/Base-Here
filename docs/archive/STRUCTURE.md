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
