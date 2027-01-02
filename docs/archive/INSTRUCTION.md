
# Cosmic Colonies — контекст проекта (для продолжения работы в новом диалоге)

> Этот файл — «память» проекта. Если ты (ИИ) начинаешь новый диалог с пользователем — прочитай его целиком. Здесь: идея игры, архитектура, стек, стиль кода, что сделано, что нет, как работать.

## 🎮 Идея игры

**Коллекционная карточная стратегия о борьбе за колонии в космосе.**

- Игрок — командир отряда. У него есть коллекция карт-аватаров, колоды, герои-капитаны, флот, планеты и колонии.
- **Бой** — пошаговый, на поле **5×5** для каждого игрока (нижняя половина — игрок, верхняя — противник). У каждого есть **база** из 5 ячеек (по столбцам, 10 hp каждая).
- **Цель боя** — уничтожить все 5 ячеек базы противника.
- **Рука** — 3 карты в начале хода. Выбирается **одна** карта, кастуется в **доступную ячейку**. Невыбранные возвращаются в колоду.
- **Правила каста**: строка 0 (ближняя к своей базе) — доступна всегда. Строка N доступна, если в строке N-1 занято ≥ 2 ячейки.
- **Ходы**: игрок кастует → «Закончить ход» → аватары игрока бьют → бот кастует → аватары бота бьют → новый ход.
- **Карты — только аватары** (событий нет). У каждой карты:
  - `attack`, `health` — статы
  - `spell` — активный приём при атаке (`double_strike`, `pierce`, `aoe_side`, `heal_self`, `shield_self`, `snipe_back`)
  - `skill` — пассив (`damage_aura`, `shield_aura`, `scavenger`, `veteran`, `unyielding`)
  - `priority` — куда бьёт в приоритете (`base`, `strongest_avatar`, `weakest_avatar`, `random_avatar`)
  - `alternative` — куда бьёт, если приоритет недоступен
  - `onSummon` — триггер при появлении (`repair_base`, `summon_drone_if_alone`, `shield_self`, `shield_aura`)
  - `onDeath` — триггер при гибели (`return_to_deck`, `draw_random`, `shuffle_from_discard`, `heal_ally`)
  - `onMove` — триггер при перемещении (`heal_self`, `buff_atk`, `shield_self`)
- **Герои**: каждый герой — капитан. Один герой — **одна колода**. Герой даёт **пассивку** в бою (`attack_bonus`, `base_hp_bonus`). Открывается синергией: **5 разных карт одной редкости** (по `defId`, не по `instanceId`).
- **Экономика**: кредиты (общая валюта), топливо (полёты), провизия (вход в бой — пока не тратится), материалы (апгрейд корабля/станции), экипировка (улучшение карт дублями).
- **Магазин**: две вкладки — «Рынок» (обмен ресурсов по невыгодному курсу, скидка растёт с числом станций +5% за станцию) и «Бустеры» (паки карт: обычный 100 кр / 3 карты, редкий 250 / 4, эпический 600 / 5, с шансами по редкостям).
- **Планеты**: полёты за топливо (время полёта = distance × 3 сек), открытие, победа над ботом → колония (доход кр/ч до 24ч накопления), станция растёт до 3 уровня (победа над ботом → +1 уровень).
- **Флот**: корабли, апгрейд за материалы (`shipUpgradeCost(level) = 5 + level*3`, до 3 уровня). +2 hp базы, -0.1 к расходу топлива, +2 к резерву колоды за уровень.
- **Улучшение карт**: карта получает ★ за победу в бою (уцелевшие). Улучшение дублями за экипировку (`copies -1`, `stars +1`, `equipment -1`), только если `stars > 0` и `< 5` и есть дубль (`copies >= 2`).

## 🛠 Стек

- **Expo SDK 58**, React Native 0.76, TypeScript 5.
- **expo-router** — файловая маршрутизация.
- **zustand** + `persist` в **AsyncStorage**.
- **react-native-web** + **react-dom** + **@expo/metro-runtime** (веб).
- **expo-image** (иконки табов, карт).
- **expo-gl** + **three@0.160.0** (3D-превью аватара в модалке — `AvatarPreview3D`). **`expo-three` НЕ использовать** (конфликт peer-зависимостей).
- **@react-native-async-storage/async-storage**.
- **babel-plugin-module-resolver** — алиас `@/` → `src/`.
- **react-native-safe-area-context**.
- **expo-status-bar**.

### package.json особенности

- `main: "expo-router/entry"`.
- `overrides: { "react-dom": "19.3.0" }` (иначе ERESOLVE).
- Установка пакетов — с `--legacy-peer-deps` (из-за react 19.x + expo SDK 58).

### tsconfig.json

- `paths: { "@/*": ["src/*"] }`.
- `extends: "expo/tsconfig.base"`.

### babel.config.js

- `presets: ['babel-preset-expo']`.
- `plugins: [['module-resolver', { alias: { '@': './src' }, extensions: ['.ts','.tsx','.js','.jsx','.json'] }]]`.

## 📁 Архитектура (текущая)

```
src/
├── app/
│   ├── _layout.tsx                # корневой Stack (tabs + battle + deck-editor)
│   ├── (tabs)/
│   │   ├── _layout.tsx            # нижние табы (иконки из assets/icons/tabs)
│   │   ├── index.tsx              # Коллекция (2 подвкладки: Коллекция / Герой)
│   │   ├── decks.tsx              # Колоды (создание по героям, 10-30 карт)
│   │   ├── fleet.tsx              # Флот (апгрейд корабля)
│   │   ├── map.tsx                # Карта (полёт, колонии, планеты)
│   │   └── shop.tsx               # Магазин (2 подвкладки: Рынок / Бустеры)
│   ├── battle.tsx                 # бой (тонкий, композиция)
│   └── deck-editor.tsx            # редактор колоды
├── components/
│   ├── themed-text.tsx            # ThemedText с типами
│   ├── themed-view.tsx            # ThemedView
│   ├── screen-shell.tsx           # каркас экрана (шапка + ResourceBar)
│   ├── battle-canvas.tsx          # 2D-сетка 5×5 (визуал + тапы)
│   ├── card-tile.tsx              # карточка для коллекции (4×3)
│   ├── avatar-preview-3d.tsx      # 3D-превью (GLView + three)
│   ├── avatar-detail-sheet.tsx    # модалка с 3D-превью
│   ├── battle/                    # подкомпоненты боя
│   │   ├── battle-header.tsx      # хедер (враг + база + кнопки)
│   │   ├── battle-footer.tsx      # футер (рука + база + кнопка)
│   │   ├── battle-hand.tsx        # рука (3 карты)
│   │   ├── battle-base-bar.tsx    # полоска базы (5 ячеек)
│   │   ├── battle-hint-overlay.tsx # подсказка по выбранной карте
│   │   ├── battle-cast-overlay.tsx # анимация каста (увеличенная карта)
│   │   ├── battle-log-sheet.tsx   # лог боя (фильтры all/player/enemy)
│   │   └── battle-result-overlay.tsx # результат (победа/поражение)
│   ├── map/
│   │   └── planet-details.tsx     # модалка планеты (полёт, колония)
│   ├── shop/
│   │   ├── market-tab.tsx         # рынок (обмен ресурсов)
│   │   └── boosters-tab.tsx       # бустеры (паки)
│   └── ui/
│       ├── button.tsx             # Button (primary/secondary/ghost)
│       ├── panel.tsx              # Panel
│       ├── resource-bar.tsx       # ResourceBar (чипы ресурсов)
│       └── sheet.tsx              # Sheet (замена Modal, без removeChild на вебе)
├── constants/
│   └── theme.ts                   # Colors (light/dark), Fonts, Spacing, Radius
├── game/
│   ├── types.ts                   # все типы, константы, HeroPassive, DamagePopup
│   ├── starter-data.ts            # CARD_DEFS, BOOSTER_DEFS, HERO_DEFS, makeStarterProfile
│   ├── battle-engine.ts           # движок боя (resolveAttacks, pickTarget, refillHand, ...)
│   ├── store.ts                   # zustand + AsyncStorage, экшены
│   └── card-icons.ts              # статический реестр иконок карт (CARD_ICONS)
└── hooks/
    ├── use-theme.ts               # useTheme (light/dark)
    └── use-battle.ts              # вся логика боя (state + actions)
```

### assets/

- `assets/icons/tabs/` — collection.png, decks.png, fleet.png, map.png, shop.png (иконки табов; если нет — fallback-эмодзи).
- `assets/cards/` — PNG иконок карт по `{defId}.png` (подключаются через `card-icons.ts`).
- `assets/icon.png` — иконка приложения.

## 📝 Стиль кода и правила

### Общее

- **Только полные файлы** в ответах — если меняется одна функция, всё равно даём весь файл. Исключение — если функция маленькая и правка точечная (тогда можно указать, что именно заменить, но лучше — полный файл).
- **Никаких «найди строку и замени»** — всегда целый файл или целая функция.
- **TypeScript strict** — все типы явные, без `any` (кроме `require('...')` и `Record<string, any>` для иконок).
- **Функциональные компоненты**, хуки React, без классов.
- **Стили** — `StyleSheet.create` в конце файла.
- **Именование**: `camelCase` для функций и переменных, `PascalCase` для компонентов и типов, `UPPER_SNAKE_CASE` для констант.

### Безопасность от багов

1. **`removeChild` в вебе** — баг `react-native-web@0.21.x` + React 19 при **мутации текста** в `ThemedText` (Text рендерится как `<span>`, React пытается удалить текстовый узел, а RNW уже переставил его).
   - **Решение:** на каждом `ThemedText`, чей текст может измениться (число hp, счётчик, имя, статус и т.д.) — ставить `key={значение}`. React пересоздаёт компонент вместо мутации.
   - **Пример:** `<ThemedText key={`enemy-hp-${enemyHp}`}>База: {enemyHp}/{max}</ThemedText>`.
   - Для `Text` в `Button` — `key` на кнопке, чтобы при смене label кнопка пересоздавалась.
2. **`Modal` в вебе** — не использовать `Modal` из RN (removeChild при закрытии). Использовать `Sheet` (`src/components/ui/sheet.tsx`) — абсолютный оверлей с `position: absolute`.
3. **`useNativeDriver`** — на вебе не поддерживается. Всегда `useNativeDriver: false`. Это даёт warning в консоли, но не ломает.
4. **`Animated.View` с `key`** — не ставить `key` на сам `Animated.View` (ломает анимацию при переключении). Ставить `key` только на дочерний `ThemedText` внутри `Animated.View`.
5. **`GLView` (expo-gl) в динамическом дереве** — не использовать. `GLView` рендерится в отдельный нативный слой, 2D-сетка поверх не совпадает с 3D-проекцией, а тапы через `Pressable` поверх `GLView` вызывают `removeChild`. **Решение:** 3D — только как изолированное превью (`AvatarPreview3D` в модалке). Поле боя — 2D-сетка (`BattleCanvas`).
6. **2D-сетка боя** — разделить **визуал** и **тапы**:
   - `grid` — `View`-ы с условным содержимым (`{cell ? <AvatarShape/> : <emptyDot/>}`), **без** `Pressable`.
   - `touchGrid` — отдельный `View` с пустыми `Pressable` поверх (`pointerEvents: 'box-none'`).
   - Внутри `AvatarShape` — только `View` (кружок + `StatBar` через `opacity`, а не через удаление/добавление точек).
   - Это обходит `removeChild` при касте.
7. **Динамический `require` в Metro** — не работает. `require(\`...${id}.png\`)` падает на трансформации. **Решение:** статический реестр (`card-icons.ts`, `CARD_ICONS: Record<string, any>` с явными `require('...')`). Иконки добавляются вручную по одной.
8. **`require('...png')` без файла** — Metro падает на сборке. `try/catch` не помогает (резолвится на этапе трансформации). Файл должен существовать.
9. **`expo-three`** — не устанавливать (конфликт с `three@0.160.0`). `AvatarPreview3D` работает с `three` напрямую.
10. **`expo-router` presentation `fullScreenModal`** — `router.back()` не работает. Использовать `router.replace('/(tabs)/map')`.
11. **Сохранение колоды** — `updateDeck` обрезает до `DECK_MAX_SIZE` (30), а не до `DECK_SIZE` (10). Активной можно сделать колоду с `length >= DECK_SIZE` (10), а не `=== 10`.
12. **Редактор колоды** — `draft` хранит `DraftSlot { token: string, instanceId: string }` (уникальный `token` на слот). `key={slot.token}` на слоте. При удалении слоты сдвигаются корректно.
13. **Синтаксические ошибки** — если ошибка `Unexpected token` в конце файла — скорее всего лишняя `}`. Проверять конец файла.
14. **Стили на вебе** — не растягивать на всю ширину. Поле боя — `maxWidth: 520`, центрируется. Карты в руке — фиксированный размер (`96×68`). База — `maxWidth: 520, alignSelf: 'center'`.

### Семантика руки (v0.1.4+)

- В начале хода — 3 карты в руке (`refillHand` тянет до `HAND_SIZE`).
- Тап по карте — выбор (`selectedCard`), рука **не меняется**.
- Тап по другой — переключение. Тап по той же — снять выбор.
- **Каст**: выбранная уходит в `playerDiscard`, **невыбранные возвращаются в `drawPile`** (перемешиваются), рука становится пустой.
- **Конец хода**: если карта выбрана, но не поставлена — сбрасывается выбор, карта остаётся в руке.
- В `runEnemyTurn`: рука (3 карты) → в сброс, `refillHand([], drawPile, discardAfter, 3)` → 3 новые.

### Логика боя

- **`getAvailableRows(field)`**: строка 0 всегда, строка N — если в строке N-1 занято ≥ 2 (`ROW_UNLOCK_THRESHOLD`).
- **`canPlaceAt(field, base, row, col)`**: проверяет `base[col] > 0` (столбец базы жив), `field[row][col] === null`, строка доступна.
- **`pickTarget(attackerField, row, col, targetBase, targetField)`**: возвращает `{ type: 'base', col }` или `{ type: 'avatar', row, col }` или `null`. Приоритет → альтернатива. Для `snipe_back` — `baseCol = 2`.
- **`effectiveAttack(field, row, col)`**: `cell.currentAtk` + `+1` за каждого соседа по строке с `skill === 'damage_aura'`.
- **`resolveAttacks(params)`**: возвращает `{ newAttackerField, newTargetField, newTargetBase, newTargetHand, newTargetDrawPile, newTargetDiscard, totalDamage, baseDamageByCol, deaths, newLogEntries }`.
  - `double_strike`: `cell.attackCount++`, чётная атака → `dmg *= 2`.
  - `aoe_side`: +1 урона по соседним столбцам (включая базу).
  - `heal_self`: +1 hp (не выше `def.health`).
  - `shield_self` / `shield_aura`: обрабатываются в `processSummonTrigger` (при появлении) и через `cell.shields`.
  - `unyielding`: если hp ≤ 0 и `skill === 'unyielding'` и не использован — оставить 1 hp.
- **`processSummonTrigger`**: `repair_base` (+3 hp слабейшей живой ячейке базы), `shield_self` (+1 щит), `shield_aura` (+1 щит соседям), `summon_drone_if_alone` (если рядом пусто — призвать `scout_drone`).
- **`processDeathTrigger`**: `return_to_deck`, `draw_random`, `shuffle_from_discard`, `heal_ally` (+2 hp союзнику).

### Герои и синергия

- `HeroDef`: `{ id, name, description, unlockRarity: Rarity, passive: HeroPassive }`.
- `HeroPassive`: `{ type: 'none' } | { type: 'attack_bonus', value } | { type: 'base_hp_bonus', value }`.
- `HeroState` в профиле: `{ heroId, unlocked }`.
- `PlayerProfile.heroes: HeroState[]`, `PlayerProfile.activeHeroId: string`.
- `Deck.heroId` — привязка колоды к герою. Один герой — одна колода.
- `checkHeroUnlock()` в `store.ts`: считает уникальные `defId` по редкостям, при ≥ 5 (`HERO_UNLOCK_COUNT`) открывает героя.
- **Стартовые герои**: `hero_novice` (unlocked), остальные — locked.
- **Пассивка в бою**: `useBattle` берёт `heroPassive = getHeroPassive(activeHeroId)`. В `initBattle` — `base_hp_bonus` к `playerBase`. В `makeCell` — `attackBonus` к `currentAtk`.

## ✅ Что сделано (v0.1.6)

- Каркас, лобби, 5 вкладок, AsyncStorage.
- Редактор колоды (слоты, сохранение, активная колода).
- Карта, полёт, планеты, колонии, станции.
- Боевое поле 2D (5×5), рука, каст, бот, победа/поражение.
- 3D-превью аватара в модалке (`AvatarPreview3D`).
- Спелы, навыки, триггеры (`onSummon`, `onDeath`, `onMove`), приоритеты атак.
- Магазин: рынок + бустеры, скидки от станций.
- Экипировка с побед, улучшение карт дублями.
- Лог боя (вкладка в бою, фильтры).
- Всплывающий урон (по базе и по аватарам).
- Подсветка цели атаки (тап по своему аватару).
- Показ щита в ячейке.
- Коллекция: сетка 4×3 (`CardTile`), 2 подвкладки (Коллекция / Герой).
- Герои: синергия (5 разных карт редкости), пассивки в бою, один герой — одна колода.
- Рефакторинг: `map.tsx` → `planet-details.tsx`, `shop.tsx` → `market-tab.tsx` + `boosters-tab.tsx`, `battle.tsx` → `useBattle` + `components/battle/*`.
- `card-icons.ts` — статический реестр иконок карт (пустой, заполняется вручную).

## ⏳ Что в планах (v0.1.7+)

- Подключить `whoTargetsEnemyCell` — при тапе на вражескую ячейку показывать, кто по ней бьёт.
- Анимация полёта атаки (линия от аватара к цели).
- Раскачка героя (опыт, уровни, +1 к пассивке) — заглушка.
- Иконки карт: пользователь нарисует PNG, положит в `assets/cards/{defId}.png`, раскомментирует строки в `card-icons.ts`.
- Иконки атаки/защиты: `assets/icons/attack.png`, `assets/icons/health.png` (fallback — эмодзи).
- Реальные иконки табов (сейчас fallback-эмодзи, если PNG нет в `assets/icons/tabs/`).
- Подключить анимацию атаки (линия + вспышка).
- Сборка APK (EAS).
- Сервер, БД, онлайн PvP (v0.3.0).

## 📜 История версий

- **v0.0.1** — каркас: навигация, 5 вкладок, хранилище, UI-кит.
- **v0.0.2** — редактор колоды.
- **v0.0.3** — карта, полёт, колонии.
- **v0.0.4** — боевое поле 2D.
- **v0.0.5** — попытка 3D-поля (откатили из-за багов).
- **v0.0.6–0.0.7** — убрали события → триггеры, приоритеты атак, магазин карт, колода до 30.
- **v0.0.8** — раздача руки, анимация каста, всплывающий урон.
- **v0.0.9** — фикс редактора колоды.
- **v0.1.0** — фикс флота, магазин (рынок + бустеры), станции.
- **v0.1.1** — адаптивность, семантика руки (сброс/возврат), слои UI, README.
- **v0.1.2** — лог боя (вкладка).
- **v0.1.3** — рефакторинг (useBattle, components/battle/*), иконки табов, фикс поля/базы.
- **v0.1.4** — семантика руки (одна карта, остальные возвращаются), подсказка не перекрывает поле, BUGFIXES.md.
- **v0.1.5** — подсветка цели атаки, всплывающий урон по аватарам, лог-фильтры, щит визуально.
- **v0.1.6** — коллекция 4×3, герои, синергия, пассивки героев, рефакторинг map/shop.

## 🚀 Как продолжить в новом диалоге

1. Прочитай этот файл.
2. Спроси пользователя: «Какую версию делаем?» — если он не сказал.
3. Перед изменениями:
   - Посмотри текущую структуру проекта (пользователь пришлёт `СТРУКТУРА ПРОЕКТА.txt`).
   - Проверь `BUGFIXES.md` — там журнал известных багов и их решений.
4. **Формат ответа:**
   - **Issue для GitHub** в начале (Title + Body с чек-листом).
   - **Только полные файлы** (или целые функции/методы, если правка мелкая).
   - **Проверка** в конце — что пользователь должен увидеть.
   - **Что дальше** — краткий план на следующую версию.
5. **Если что-то падает** — пользователь пришлёт лог. Не гадать — читать стек, находить конкретную причину, давать фикс.
6. **Известные грабли** — см. «Безопасность от багов» выше.

## 🎨 Визуальный стиль

- Тёмная и светлая тема (через `useColorScheme`).
- Основные цвета: `accent` (синий), `background` (белый/тёмный), `backgroundElement` (панели), `danger` (красный), `success` (зелёный), `warning` (жёлтый).
- Шрифты: системные (`system-ui`), mono для кода.
- Скругления: `Radius.sm (8)`, `md (12)`, `lg (16)`, `xl (24)`, `pill (999)`.
- Отступы: `Spacing.one (4)` … `Spacing.seven (48)`.
- Иконки ресурсов: `◈` (кредиты), `⛽` (топливо), `🍖` (провизия), `⚙` (материалы), `✦` (экипировка).
- Редкости: `common` серый, `rare` синий, `epic` фиолет, `legendary` золото.

## 📌 Важные детали

- **Версия** хранится в `PlayerProfile.version` (обновляется в `starter-data.ts` → `makeStarterProfile`). Сейчас `'0.1.6'`.
- **Миграции**: `store.ts` → `persist` → `version` (сейчас 4), `migrate`-функция. При повышении версии — добавить в `migrate` обработку старых профилей.
- **`checkHeroUnlock()`** вызывается после `openBooster` в store. Если в других местах добавляются карты (например, покупка в магазине) — тоже вызывать `checkHeroUnlock()`.
- **Активная колода**: `setActiveHero(heroId)` автоматически ставит `activeDeckId = deck.id` (если колода героя есть). `setActiveDeck(deckId)` автоматически ставит `activeHeroId = deck.heroId`.
- **`useBattle`**: `activeDeck` берётся по `profile.activeDeckId`. Если `null` — экран показывает «Нет активной колоды».
- **`battle.tsx`** — тонкий. Вся логика в `useBattle`. Компоненты боя — в `components/battle/*`.
- **`CardTile`** — `width: '23%'`, `aspectRatio: 3/4`. 4 в ряд.
- **`BattleCanvas`** — `rowsOrder = side === 'player' ? [4,3,2,1,0] : [0,1,2,3,4]` (база игрока внизу, база врага вверху).
- **`BattleHintOverlay`** — `position: absolute, bottom: 0`, `maxHeight: 160`, `backgroundColor: theme.background + 'F2'` (полупрозрачный). Не перекрывает поле.
- **`BattleLogSheet`** — `zIndex: 1800`, фильтры `all / player / enemy`, автоскролл в конец.
- **`BattleResultOverlay`** — `zIndex: 2000`.
- **`BattleCastOverlay`** — `zIndex: 1500`, `scale: 1.4`, исчезает через 260 мс.
- **`message`** в бою — отдельный `messageOverlay` (`bottom: insets.bottom + 130`), не влияет на layout.
- **`damagePopup`** — `kind: 'base' | 'avatar'`. Для `base` — рисуется в `battle.tsx` (top: insets.top + 90 для врага, bottom: insets.bottom + 200 для игрока). Для `avatar` — рисуется в `BattleCanvas` (top/left в процентах от сетки).

## 🧪 Тестирование

- **Веб**: `npx expo start --clear` → `w` → `http://localhost:8081`.
- **Expo Go**: сканировать QR-код.
- **Симулятор iOS / эмулятор Android**: `i` / `a`.
- **Проверка**: после каждого изменения — что пользователь должен увидеть (в разделе «Проверка»).
- **Логи**: если что-то падает — пользователь пришлёт лог. Причины: `Unable to resolve`, `removeChild`, `ERESOLVE`, `Unexpected token`.

## 💬 Как общаться с пользователем

- **Кратко, по делу.** Без воды.
- **Структурированно**: Issue → Файлы → Проверка → Что дальше.
- **Только полные файлы** (или целые функции).
- **Не гадать** — если ошибка, читать стек и находить конкретную причину.
- **Если пользователь сказал «не работает»** — попросить лог, не пытаться угадать.
- **Если пользователь дал структуру проекта** — сверить с ожидаемой, не выдумывать пути.
- **Если пользователь сказал «давай версию X»** — сначала Issue, потом код, потом проверка.
- **Если пользователь сказал «пофикси»** — найти баг, дать полный фикс, не менять лишнего.
- **Язык** — русский.

---



# Cosmic Colonies — контекст проекта (для разработчика / ИИ)

> Этот файл — «память» проекта. Прочитай целиком перед началом работы.
> Здесь: идея игры, архитектура, стек, стиль кода, правила безопасности от багов,
> что сделано, что нет, как работать.

## 🎮 Идея игры

**Коллекционная карточная стратегия о борьбе за колонии в космосе.**

- Игрок — командир отряда. Коллекция карт-аватаров, колоды, герои-капитаны, флот, планеты, колонии.
- **Бой** — пошаговый, поле **5×5** у каждого (нижняя половина — игрок, верхняя — враг). База из 5 ячеек (по столбцам, 10 hp).
- **Цель** — уничтожить все 5 ячеек базы противника.
- **Рука** — 3 карты в начале хода. Выбирается **одна**, кастуется в доступную ячейку. Невыбранные возвращаются в колоду.
- **Правила каста**: строка 0 (ближняя к базе) — всегда; строка N — если в N-1 занято ≥ 2.
- **Ходы**: игрок кастует → «Закончить ход» → аватары игрока бьют → бот кастует → аватары бота бьют → новый ход.
- **Карты — только аватары**: `attack`, `health`, `spell`, `skill`, `priority`, `alternative`, `onSummon`, `onDeath`, `onMove`.
- **Герои**: один герой — одна колода, пассивка в бою (`attack_bonus`, `base_hp_bonus`). Открывается синергией: 5 разных карт одной редкости.
- **Экономика**: кредиты, топливо, провизия, материалы, экипировка.
- **Магазин**: рынок (обмен, скидка +5%/станция) и бустеры (3 редкости).
- **Планеты**: полёты за топливо (время = distance × 3 сек / сегменты), чекпоинты с мини-играми, колонии (доход кр/ч до 24ч), станции (0..3).
- **Флот**: корабли, апгрейд за материалы (`shipUpgradeCost(level) = 5 + level*3`, до 3). +2 hp базы, −0.1 расход, +2 резерв за уровень.
- **Улучшение карт**: ★ за победу; дублями за экипировку (`copies-1`, `stars+1`, `equipment-1`), если `stars > 0` и `< 5` и `copies >= 2`.

## 🛠 Стек

- **Expo SDK 58**, React Native 0.76, TypeScript 5.
- **expo-router**, **zustand** + **AsyncStorage**, **react-native-web** + **react-dom** + **@expo/metro-runtime**.
- **expo-image**, **expo-gl**, **three@0.160.0** (`expo-three` НЕ использовать), **@react-native-async-storage/async-storage**, **babel-plugin-module-resolver** (`@/` → `src/`), **react-native-safe-area-context**, **expo-status-bar**.
- `package.json`: `main: "expo-router/entry"`, `overrides: { "react-dom": "19.3.0" }`, установка с `--legacy-peer-deps`.
- `tsconfig.json`: `paths: { "@/*": ["src/*"] }`.
- `babel.config.js`: `module-resolver` alias `@` → `./src`.

## 📁 Архитектура (v0.2.6)

```
src/
├── app/
│   ├── _layout.tsx                # корневой Stack
│   ├── (tabs)/
│   │   ├── _layout.tsx            # табы: index, build, fleet, map, shop (+ decks скрыт)
│   │   ├── index.tsx              # Коллекция (подвкладки: Коллекция / Герой / Колода)
│   │   ├── build.tsx              # Строительство (заглушка)
│   │   ├── fleet.tsx              # Флот
│   │   ├── map.tsx                # Карта
│   │   ├── shop.tsx               # Магазин
│   │   └── decks.tsx              # (скрыт, не таб) — можно удалить
│   ├── battle.tsx                 # бой (тонкий)
│   └── deck-editor.tsx            # редактор колоды
├── components/
│   ├── themed-text.tsx, themed-view.tsx, screen-shell.tsx, app-header.tsx
│   ├── battle-canvas.tsx, card-tile.tsx, card-details-sheet.tsx, avatar-detail-sheet.tsx
│   ├── avatar-preview-3d.tsx      # ⚠️ дубль ShipPreview3D (см. «Известные проблемы»)
│   ├── ship-preview-3d.tsx        # примитивная версия (используется во флоте)
│   ├── battle/*                   # хедер, футер, рука, база, оверлеи, лог, результат
│   ├── hero/hero-details-sheet.tsx
│   ├── map/*                      # checkpoint-event-sheet, map-scene-3d, planet-card, planet-details
│   ├── minigames/*                # race, battle, memory, defend, escort, minigame-sheet
│   ├── ship/*                     # ship-details-sheet, ship-upgrade-sheet
│   ├── shop/*                     # market-tab, boosters-tab, ships-tab
│   └── ui/                        # button, icon, info-button, info-sheet, panel, resource-bar, sheet
├── constants/theme.ts
├── game/
│   ├── types.ts                   # все типы, константы
│   ├── starter-data.ts            # CARD_DEFS, BOOSTER_DEFS, HERO_DEFS, SHIP_DEFS, makeStarterProfile
│   ├── battle-engine.ts           # движок боя (чистые функции)
│   ├── store.ts                   # zustand + persist
│   ├── card-icons.ts, icon-config.ts  # статические реестры иконок
│   ├── map-config.ts, event-engine.ts, ship-configs.ts, ship-builder.ts
└── hooks/use-theme.ts, use-battle.ts
```

### assets/

- `assets/icons/tabs/` — collection.png, decks.png, fleet.png, map.png, shop.png, build.png.
- `assets/icons/ui/` — settings, info, heroes, units, decks, close, attack-2, health-2, fuel, food, materials, equipment, coin, shield, log, surrender, end_turn, build.
- `assets/icons/heroes/` — hero_novice_2, hero_tactician, hero_general, hero_admiral.
- `assets/icons/boosters/` — common, rare, epic.
- `assets/cards/{defId}.png` — иконки карт (статический реестр в `card-icons.ts`).
- `assets/backgrounds/1.jpg` — фон вкладок.
- `docs/screens/*.png`, `docs/promo/logo.png` — для README.

## 📝 Стиль кода и правила

### Общее
- **Только полные файлы** в ответах (или целые функции, если правка точечная).
- **TypeScript strict**, без `any` (кроме `require('...')` и `Record<string, any>` для иконок).
- **Функциональные компоненты**, хуки. **Стили** — `StyleSheet.create` в конце файла.
- **Именование**: `camelCase` / `PascalCase` / `UPPER_SNAKE_CASE`.
- Язык общения — русский. Кратко, структурированно: Issue → Файлы → Проверка → Что дальше.

### Безопасность от багов (важно!)
1. **`removeChild` в вебе** — на каждом динамическом `ThemedText` (hp, счётчик, статус, имя) ставить `key={значение}`. React пересоздаёт компонент вместо мутации `<span>`.
2. **`Modal` не использовать** — только `Sheet` (`src/components/ui/sheet.tsx`).
3. **`useNativeDriver: false`** везде (веб).
4. **`key` на `Animated.View`** — не ставить (ломает анимацию). Только на дочерний `ThemedText`.
5. **`GLView`** — только изолированно (превью), не в динамическом дереве.
6. **2D-сетка боя** — визуал (`grid`) и тапы (`touchGrid`) разделены.
7. **Динамический `require`** — не работает. Статические реестры (`card-icons.ts`, `icon-config.ts`).
8. **`require('...png')` без файла** — Metro падает на сборке. Файл должен существовать.
9. **`expo-three`** — не ставить.
10. **`expo-router` `fullScreenModal`** — `router.back()` не работает. `router.replace('/(tabs)/map')`.
11. **Сохранение колоды** — `updateDeck` режет до `DECK_MAX_SIZE` (30); `setActiveDeck` проверяет `>= DECK_SIZE` (10).
12. **Редактор колоды** — `DraftSlot { token, instanceId }`, `key={slot.token}`.
13. **Синтаксис** — `Unexpected token` в конце файла → лишняя `}`.
14. **Стили на вебе** — `maxWidth: 520` для поля/базы, карты в руке фиксированные.

### Семантика руки (v0.1.4+)
- В начале хода — 3 карты (`refillHand` до `HAND_SIZE`).
- Тап по карте — выбор (рука не меняется). Тап по другой — переключение. Тап по той же — снять.
- **Каст**: выбранная → в сброс, невыбранные → в `drawPile` (перемешаны), рука пустеет.
- **Конец хода**: если выбрана, но не поставлена — выбор сбрасывается, карта остаётся.
- В `runEnemyTurn`: рука → в сброс, `refillHand([], drawPile, discardAfter, 3)` → 3 новые.

### Логика боя
- **`getAvailableRows`**: строка 0 всегда; N — если в N-1 занято ≥ 2.
- **`canPlaceAt`**: `base[col] > 0`, `field[row][col] === null`, строка доступна.
- **`pickTarget`**: `{ type: 'base', col }` | `{ type: 'avatar', row, col }` | `null`. Приоритет → альтернатива. `snipe_back` → `baseCol = 2`.
- **`effectiveAttack`**: `currentAtk` + `+1` за соседа по строке с `damage_aura`.
- **`resolveAttacks`**: возвращает новые поля, базу, руку, колоду, сброс, урон, смерти, лог. `double_strike` (чётная атака ×2), `aoe_side` (+1 по соседним столбцам), `heal_self` (+1 hp), `unyielding` (1 hp вместо 0).
- **`processSummonTrigger`**: `repair_base`, `shield_self`, `shield_aura`, `summon_drone_if_alone`.
- **`processDeathTrigger`**: `return_to_deck`, `draw_random`, `shuffle_from_discard`, `heal_ally`.

### Герои и синергия
- `HeroDef`: `{ id, name, description, unlockRarity, passive }`.
- `HeroPassive`: `none` | `attack_bonus` | `base_hp_bonus`.
- `HeroState` в профиле: `{ heroId, unlocked }`.
- `checkHeroUnlock()` — 5+ уникальных `defId` по редкости → открытие героя + дефолтная колода.
- **Стартовые герои**: `hero_novice` (unlocked), остальные — locked.
- **Пассивка в бою**: `useBattle` берёт `getHeroPassive(activeHeroId)`. `initBattle` — `base_hp_bonus` к `playerBase`; `makeCell` — `attackBonus` к `currentAtk`.

### Модальные окна (v0.2.6 — единое правило)
- `Sheet` — единственный способ открыть модалку.
- Бэкдроп на весь экран (`#000000cc`), клик закрывает.
- Карточка: `width: 90%`, `maxWidth: 480`, `maxHeight: 90%`.
- Верхняя панель с кнопкой `close` (иконка `close.png`) — всегда, если не `hideClose`.
- Контент в `ScrollView` (стилизованный скролл, без индикатора), если не помещается.
- В вызывающих компонентах **не дублировать** кнопку «Закрыть» и не передавать `centered` (всегда центр).

## ✅ Что сделано (v0.2.6)

- Единый стиль модалок (`Sheet` с верхней панелью `close`, 90% область, скролл).
- Иконки ресурсов ×2 (28px), чипы крупнее.
- Вкладка «Колода» перенесена в «Коллекцию» (3 подвкладки: Коллекция / Герой / Колода), только иконки.
- Нижний таб «Колоды» заменён на «Строительство» (`build.tsx` — заглушка для текущей колонии).
- `README.md` (скриншоты, логотип, история), `INSTRUCTIONS.md` (этот файл).

## ⏳ Что в планах (v0.2.7+)

- **Строительство** — постройки на колонии (механика).
- Раскачка героя (опыт, уровни, +1 к пассивке).
- Реальные иконки (PNG) для карт/табов/UI — по мере готовности.
- Анимация атаки (линия + вспышка) — опционально.
- Сборка APK (EAS), сервер, онлайн PvP (v0.3.0).

## 🚀 Как продолжить в новом диалоге

1. Прочитай этот файл.
2. Спроси: «Какую версию делаем?» — если не сказано.
3. Перед изменениями: структура проекта (`СТРУКТУРА ПРОЕКТА.txt`), `BUGFIXES.md`, `ROADMAP.md`.
4. **Формат ответа**: Issue для GitHub → полные файлы → проверка → что дальше.
5. Если что-то падает — читать стек, не гадать.
6. Известные грабли — см. «Безопасность от багов».

## 🎨 Визуальный стиль

- Тёмная/светлая тема (`useColorScheme`).
- Цвета: `accent` (синий), `background`, `backgroundElement`, `danger`, `success`, `warning`.
- Шрифты: системные, mono для кода.
- Скругления: `Radius.sm (8)`, `md (12)`, `lg (16)`, `xl (24)`, `pill (999)`.
- Отступы: `Spacing.one (4)` … `Spacing.seven (48)`.
- Редкости: common серый, rare синий, epic фиолет, legendary золото.

## 📌 Важные детали

- Версия в `PlayerProfile.version` (сейчас `'0.2.5'` → обновить до `'0.2.6'` в `makeStarterProfile`).
- Миграции: `store.ts` → `persist` → `version` (сейчас 10), `migrate`.
- `checkHeroUnlock()` — после `openBooster` (и в других местах добавления карт).
- `setActiveHero` автоматически ставит `activeDeckId`; `setActiveDeck` — `activeHeroId`.
- `useBattle` берёт `activeDeck` по `profile.activeDeckId`.
- `BattleCanvas` — `rowsOrder = player ? [4,3,2,1,0] : [0,1,2,3,4]`.
- `BattleHintOverlay` — `position: absolute, bottom: 0`, `maxHeight: 160`, полупрозрачный.
- `BattleLogSheet` — `zIndex: 1800`; `BattleResultOverlay` — `2000`; `BattleCastOverlay` — `1500`.
- `message` в бою — `messageOverlay` (`bottom: insets.bottom + 130`).
- `damagePopup` — `kind: 'base' | 'avatar'`. Base — в `battle.tsx`; avatar — в `BattleCanvas`.

## ⚠️ Известные проблемы (требуют внимания)

1. **`avatar-preview-3d.tsx`** — содержит копию `ShipPreview3D` (с `buildShipModel`), дублирует `ship-preview-3d.tsx` (там старая примитивная версия). `fleet.tsx` импортирует `ShipPreview3D` из `@/components/ship-preview-3d` — то есть показывает старую модель вместо модульной. **Надо:** переставить импорт во флоте на `@/components/avatar-preview-3d` (или переименовать файлы), удалить дубль.
2. **`attack-line-overlay.tsx`** — мёртвый код (не импортируется с v0.2.4). Удалить.
3. **`card-details-sheet.tsx`** — импортировал `ScrollView` (не использовался) — убрано в v0.2.6.
4. **`escort-game.tsx`** — файл мог обрезаться при копировании (проверь конец файла).
5. **`planet-details.tsx`** — использует `ship.fuelEfficiency`, `simulateBotWin`, `collectColonyIncome`, `startFlight` — сверить с `store.ts` при правках.

## 🧪 Тестирование

- **Веб**: `npx expo start --clear` → `w` → `http://localhost:8081`.
- **Expo Go**: QR-код.
- **Симулятор/эмулятор**: `i` / `a`.
- После каждого изменения — раздел «Проверка».

## 💬 Как общаться

- Кратко, по делу, структурированно.
- Только полные файлы (или целые функции).
- Не гадать — читать стек.
- Язык — русский.

---

*Последнее обновление: v0.2.6 (единый стиль модалок, крупные иконки ресурсов, вкладка «Строительство», подвкладка «Колода» в коллекции, документация).*
```

---


*Последнее обновление: v0.1.6 (сборка коллекции 4×3, герои, синергия, пассивки героев, рефакторинг map/shop).*

