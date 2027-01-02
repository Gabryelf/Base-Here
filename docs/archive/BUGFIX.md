# BUGFIX & ERRORS

> Здесь — только **баги и их исправления** по версиям.
> Что добавляли/улучшали — в `ROADMAP.md`.

## v0.0.3 — `removeChild` при сохранении колоды и завершении полёта
- **Симптом:** вылет с `NotFoundError: Failed to execute 'removeChild' on 'Node'` в вебе.
- **Причина:** `Modal` + `ScrollView` внутри конфликтуют при закрытии (React удаляет DOM-узел, но узел уже переставлен RNW).
- **Решение:** заменить `Modal` на `Sheet` — абсолютный оверлей (`position: absolute`), без portal-магии.

## v0.0.5 — `removeChild` при рендере боя
- **Симптом:** тот же `removeChild` в бою.
- **Причина:** стек показывает `onUnhandledError` — React пытается удалить DOM-узел при обновлении, но узел уже удалён асинхронным обновлением стилей на вебе. В стеке компонентов нет `BattleCanvas`, `Text`, `AvatarChip` — падает что-то другое в дереве `BattleScreen`.
- **Решение:** на каждом `ThemedText`, чей текст может измениться (hp, счётчик, статус), ставить `key={значение}`. React пересоздаёт компонент вместо мутации текста внутри `<span>`.

## v0.0.7 — рука «застревает» на 3 картах
- **Симптом:** использовать можно только 3 карты за бой, потом рука пустая.
- **Причина:** в `runEnemyTurn` `drawNewHand(nextDrawPile, battle.playerHand.length)` — размер новой руки = размер старой. В `handleCellPress` карта удаляется из руки, но не возвращается в `drawPile`. После первого каста рука 2, потом 1, потом 0 → `drawNewHand(pile, 0)` возвращает пустую руку.
- **Решение:** в `runEnemyTurn` рука (все оставшиеся) → в сброс, `refillHand([], drawPile, discardAfter, 3)` → 3 новые.

## v0.0.8 — редактор колоды: «дырки» в слотах
- **Симптом:** при удалении карты из середины слота сдвигаются, но `key={i}` не меняется → React путает слоты → `removeChild` при обновлении.
- **Причина:** `draft` хранит `instanceId`, при удалении сдвигается, а `key` слота = индекс `i` (не меняется).
- **Решение:** `draft` хранит `DraftSlot { token: string, instanceId: string }` (уникальный `token` на слот). `key={slot.token}`.

## v0.0.9 — падение флота
- **Симптом:** `TypeError: shipUpgradeCost is not a function` на вкладке «Флот».
- **Причина:** `fleet.tsx` вызывает `shipUpgradeCost(ship.upgradeLevel)` из `@/game/store`, но в `store.ts` этой функции нет.
- **Решение:** добавить `export function shipUpgradeCost(level: number): number` в `store.ts`.

## v0.1.0 — v0.1.3 — серия установки и веб-ошибок
- **ERESOLVE при `npm install`** → `overrides: { "react-dom": "19.3.0" }` в `package.json`, ставить пакеты с `--legacy-peer-deps`.
- **Белый экран в вебе** → установить `react-native-web`, `react-dom`, `@expo/metro-runtime`.
- **`Unable to resolve "@/..."`** → `paths: { "@/*": ["src/*"] }` в `tsconfig.json`, плагин `module-resolver` в `babel.config.js`, `babel-plugin-module-resolver`.
- **`Unable to resolve "./..."`** → из `src/components/ui/` в `src/components/` — `../имя`, из `src/components/` в `ui/` — `./ui/имя`. В остальных местах — алиас `@/`.
- **`Adaptive icon` не найден** → скопировать `assets/icon.png` в `adaptive-icon.png` / `favicon.png` / `splash.png`.
- **`expo-router` не видит `src/app`** → плагин `expo-router` в `app.json`, `main: "expo-router/entry"` в `package.json`, удалить `App.tsx` / `index.ts` из корня.
- **`zustand` не установлен** → `npm install zustand --legacy-peer-deps`.
- **`useNativeDriver` warning в вебе** → `useNativeDriver: false`.
- **`key` на `Animated.View`** → не ставить на сам `Animated.View` (ломает анимацию), только на дочерний `ThemedText` внутри.
- **`GO_BACK` не обрабатывается на модалке** → не использовать `presentation: 'fullScreenModal'`, выходить через `router.replace('/(tabs)/map')`.
- **3D-поле в бою (`GLView` + touch overlay)** → `GLView` рендерится в отдельный слой, 2D-сетка поверх не совпадает с 3D-проекцией, `removeChild` при тапах. **Решение:** 3D — только как изолированное превью в модалке (`AvatarPreview3D`), поле боя — 2D-сетка.
- **`three@0.160` vs `expo-three@8` (ERESOLVE)** → `npm uninstall expo-three --legacy-peer-deps`. `expo-three` не нужен, `AvatarPreview3D` работает с `three` напрямую. При желании — `overrides: { "three": "0.160.0" }`.
- **`expo-image` не установлен** → `npm install expo-image --legacy-peer-deps`.
- **`require('...png')` падает без файла** → `try/catch` не помогает (резолвится на этапе сборки). Создать PNG-заглушки в `assets/icons/tabs/` или временно убрать `require`, оставить fallback-эмодзи.
- **`shipUpgradeCost is not a function`** → добавить функцию в `store.ts` (см. v0.0.9).
- **Рука «застревает» на 3 картах** → `refillHand(currentHand, drawPile, discard, HAND_SIZE)` — дотягивает до 3, не сбрасывая текущую.
- **Карты не отображаются в бою** → `BattleFooter` получал фиктивный `collection={b.activeDeck.cardInstanceIds.map(...)}`. Заменить на `collection={b.collection}`, в `useBattle` вернуть `collection: profile.collection`.
- **Редактор колоды: «дырки» в слотах** → `token` на слот, `key={slot.token}`.
- **Колода не сохраняется (обрезается до 10)** → `updateDeck` в store: `cardInstanceIds.slice(0, DECK_MAX_SIZE)` (30), а не `DECK_SIZE` (10).
- **«Сделать активной» недоступно для колоды >10 карт** → `setActiveDeck` проверяет `length < DECK_SIZE` (минимум), а не `length !== DECK_SIZE`.
- **`removeChild` при сохранении/активации колоды** → `key={value}` на каждом динамическом `ThemedText` в `decks.tsx`, `deck-editor.tsx`.
- **Строка 0 поля «не там» (ближняя к базе — сверху)** → `BattleCanvas`: `rowsOrder = side === 'player' ? [4,3,2,1,0] : [0,1,2,3,4]`. Игрок: строка 0 снизу. Враг: строка 0 сверху.
- **Индикаторы строк не работают** → `availableRows: Set<number>` в `BattleCanvas`, активные строки `theme.accent`, остальные `theme.backgroundSelected` с `opacity: 0.4`.
- **База растягивается на весь экран на вебе** → `BattleBaseBar` в контейнере `maxWidth: 520, alignSelf: 'center'`, ячейки `flex: 1`.
- **`removeChild` при касте (2D-сетка)** → разделить визуал и тапы: `grid` (View-ы с условным содержимым, **без** `Pressable`), `touchGrid` (пустые `Pressable` поверх, `pointerEvents: 'box-none'`). Внутри ячеек — только `View` (кружок + точки-статы через `opacity`).
- **Каст-анимация на 1 секунду (просто имя)** → `BattleCastOverlay` — увеличенная карта по центру, `scale: 1.4`, исчезает через 260 мс.
- **Всплывающий урон не работает на вебе** → `useNativeDriver: false`; `key` только на `ThemedText` внутри `Animated.View`.
- **`BattleLogSheet` не перенесён в папку `battle/`** → пересоздать `src/components/battle/battle-log-sheet.tsx` (удалить старый).
- **Синтаксическая ошибка `Unexpected token` в `use-battle.ts`** → лишняя `}` в конце файла (после `summarizeSummon`). Оставить ровно одну.

## v0.1.4 — подсказка перекрывает поле, семантика руки
- **Подсказка по выбранной карте перекрывает поле** → `BattleHintOverlay` в отдельном слое `bottom: 0`, фон полупрозрачный, `maxHeight: 160`, контент в `ScrollView`. Не влияет на layout.
- **Семантика руки: 3 карты на выбор, выбрать можно только одну** → при выборе карты остальные возвращаются в колоду (не остаются в руке до конца хода). После каста выбранная → в сброс, остальные уже в колоде.

## v0.1.5 — цели атак, всплывающий урон, щит, фильтры
- **Тап по своему аватару не показывает цель** → `onOwnAvatarPress` в `BattleCanvas` (вместо `onCellInfo` для своих занятых ячеек). Тап по вражеской — `inspectCell`.
- **Всплывающий урон только над базой** → `DamagePopup` имеет `kind: 'base' | 'avatar'`, `row`. `BattleCanvas` рисует попап над ячейкой (`top`/`left` в %).
- **Щит не виден в ячейке** → `cell.shields > 0` → `avatarBody` получает золотую обводку.
- **Лог боя без фильтров** → кнопки «Все / Мои / Врага» в `BattleLogSheet`.
- **`whoTargetsEnemyCell` не подключён** → функция в `useBattle` (подключена в v0.1.7).

## v0.1.6 — коллекция, герои, синергия, рефакторинг
- **Коллекция — плоский список, не удобно** → сетка `CardTile` (4×3), иконка (`assets/cards/{defId}.png` или fallback-кружок), имя, ⚔/♥, звёзды.
- **Нет героев, все колоды безымянные** → `HeroDef`, `HeroState` в профиле. `Deck.heroId`. Один герой — одна колода. `createDeck(heroId)` проверяет, что у героя нет колоды и он открыт.
- **Нет синергии** → `checkHeroUnlock()` после покупок/бустеров. При 5+ разных карт редкости — открытие героя (`HERO_UNLOCK_COUNT = 5`).
- **Пассивка героя не работает в бою** → `HeroPassive` (`attack_bonus`, `base_hp_bonus`). `initBattle` принимает `heroPassive` (`base_hp_bonus` → `playerBase`). `makeCell` принимает `attackBonus` (→ `currentAtk`). Бот — без пассивки.
- **`PlanetDetails` внутри `map.tsx` — файл раздут** → вынесен в `src/components/map/planet-details.tsx`.
- **`shop.tsx` — 400+ строк** → разбит на `MarketTab` и `BoostersTab`.

## v0.1.7 — колоды, футер, `whoTargetsEnemyCell`
- **Две колоды, нельзя удалить** → `createDeck` / `deleteDeck` удалены из store. Колода создаётся автоматически при открытии героя (`checkHeroUnlock` → `makeDefaultDeckForHero`). Кнопки «+ Новая колода» / «Удалить колоду» убраны.
- **Дефолтная колода для героя** → `makeDefaultDeckForHero` — набор по редкости героя, добор `common` до `DECK_SIZE` (10), максимум `DECK_MAX_SIZE` (30). При миграции — для всех открытых героев без колоды создаётся.
- **Футер боя: база не совпадает с ячейками поля** → `BattleFooter` с `footerInner` (`maxWidth: 520, alignSelf: 'center', paddingHorizontal: Spacing.two`) — как `main`. `BattleBaseBar` — `fill: true`, ячейки = 504/5 с `gap: 3` — совпадают с сеткой.
- **`whoTargetsEnemyCell` не подключён** → `handleCellInfo(cell, row, col)` при тапе на вражескую ячейку вызывает `whoTargetsEnemyCell(row, col)` и показывает в `message`: «Бьют по (r,c): Имя (⚔N), ...» или «никто не бьёт».

## v0.1.8 — флот, 3D, апгрейды, листание
- **Вкладка «Флот» — плоский список, нет визуала** → 3D-сцена `ShipPreview3D`, модель из примитивов. Цвет по уровню.
- **Нет листания кораблей** → `currentIdx`, кнопки `‹` / `›`. 3D-модель пересоздаётся (`key`).
- **Апгрейды без деталей** → `ShipUpgradeSheet` — модалка подтверждения: «Уровень N → N+1», бонусы, стоимость, сколько у игрока, кнопка «Подтвердить» (disabled, если не хватает).
- **Прогресс-бар апгрейда** → `upgradeLevel / MAX_SHIP_LEVEL` (3), цвет `theme.accent` / `theme.success` на максимуме. Подпись: «Уровень N/3 · ⚙ стоимость (готово / у тебя M)».
- **Параметры корабля — где посмотреть** → `ShipDetailsSheet` по кнопке «Параметры».
- **Кнопка «Выбрать»** → под прогресс-баром. В полёте заблокирована.

## v0.1.9 — модульные корабли, покупка, линия атаки, фиксы
- **Конус смотрел в тело** → в `ship-builder.ts` `nose.rotation.x = Math.PI / 2` (плюс, не минус). Вершина смотрит вперёд (+Z). Сопла: `rotation.x = -Math.PI / 2` (вершина назад, −Z).
- **Корабль примитивный, сложно менять визуал** → модульная система: `ship-configs.ts` (конфигурации) + `ship-builder.ts` (фабрика `buildShipModel(shipId, level)`). Модель дополнена: верхний ярус корпуса, хвостовые плавники, сопла (конусы), иллюминаторы, «перья» на крыльях.
- **Одно 3D-окно, кнопки по бокам** → 3D-окно увеличено (`size={280}`), камера дальше (`position.set(0, 1.8, 6.5)`). Кнопки `‹`, `Выбрать`, `›` — в один ряд под сценой.
- **Только один корабль** → добавлено 2 новых: `ship_frigate` (500 кр, +2 hp базы, ×0.95 топливо, +2 резерв), `ship_dreadnought` (1200 кр, +4 hp базы, ×0.85 топливо, +4 резерв). Визуалы разные.
- **Покупка кораблей** → магазин → подвкладка «Корабли» (`ships-tab.tsx`). `buyShip(shipDefId)` в store: списывает кредиты, добавляет `Ship` в `profile.ships`. Купленные не показываются.
- **Линия атаки** → `AttackLineOverlay` (2D-точки) поверх `main`. При тапе на своего аватара — `attackLine = { from, to }`. Автоочистка через 1.2 сек.
- **Ошибка `Unexpected token` в `store.ts` (294)** → обрыв строки `const last = col?.lastCollectedAt ?? now;` — дописать `now;`.
- **`Unable to resolve ships-tab`** → файл `src/components/shop/ships-tab.tsx` не создан. Создать (с `useState` в импорте).
- **Второй корабль не появился во флоте** → новые корабли появляются **в магазине** (вкладка «Корабли»), не во флоте. Их нужно купить. Если в магазине их нет — `ships-tab` не загрузился (см. выше) или `SHIP_DEFS` в `starter-data.ts` не применился (должно быть 3 записи).
- **Иконки табов** → работают (через `assets/icons/tabs/` + fallback-эмодзи).

## v0.2.0 — 3D-карта, события, мини-игры
- **Карта — плоский список, нет визуала** → `MapScene3D` (GLView + three): звёзды, планеты (шары с кольцами), станции (октаэдры), текущая планета (halo). Камера фиксирована.
- **Полёт — просто таймер, не видно пути** → `PathCheckpoint` + `Flight.path`. Путь на 3D-сцене — линия + сферы-чекпоинты (цвет по типу). Корабль — куб на текущем чекпоинте.
- **Нет событий в полёте** → `CheckpointEventSheet` (при `status === 'at_checkpoint'`), 6 типов событий (враги/мирные × 3). Кнопки «Начать» / «Пропустить».
- **Мало локаций** → `MAP_LOCATIONS` (8 шт.) в `map-config.ts`. `Planet` получил `type`, `position`, `color`.
- **Миграция** → v7→v8: для планет — `type`, `position`, `color` из `MAP_LOCATIONS`; новые локации добавляются, если их нет; `activeFlight.path` / `currentCheckpointIdx` / `status`.
- **`Flight` расширен** → `path`, `currentCheckpointIdx`, `status`, `lastEventResult`. `startFlight` генерирует путь, `advanceCheckpoint` сдвигает, `resolveCheckpoint` начисляет награды/штрафы.
- **5 мини-игр** → `RaceGame`, `BattleGame`, `MemoryGame`, `DefendGame`, `EscortGame` в `components/minigames/`. Каждая — 2D-оверлей в `Sheet`.
- **Награды** → `resolveCheckpoint('win')`: кредиты + ресурсы (зависит от события), `'lose'`: −10 кредитов, `'skipped'`: 0.
- **`completeFlightIfDue`** → не по таймеру, а по `status === 'done'` (все чекпоинты пройдены). `unlock` планеты, `currentPlanetId`.

## v0.2.1 — плавный полёт, прогресс, камера, 3D-тапы, баланс
- **Корабль «прилипал» к чекпоинту** → `shipProgress` (0..1) + `setInterval` 30мс в `map.tsx`. `computeShipSegment(flight, planets, progress, fromPlanetPosition)` — интерполяция `from + (to − from) * progress`.
- **Нет прогресс-бара полёта** → `flightProgress = (currentCheckpointIdx + 1 + shipProgress) / totalSegments`. Отображение: «Пройдено X% · Осталось Y%».
- **Топливо списывалось всё сразу** → `fuelPerSegment = ceil(cost / totalSegments)`. `startFlight` списывает только за старт→cp0. `advanceCheckpoint` — за следующий участок. `fuelSpent` — сумма списанного.
- **Отмена возвращала 50% от всей стоимости** → возврат `Math.floor(fuelSpent * 0.5)` (от потраченного).
- **«Чекпоинт 1/3» на старте** → `currentCheckpointIdx: -1` (старт). UI: «Старт → 1/N» → «Чекпоинт 1/N» → … → «Прибытие».
- **Камера не вращалась** → `rotationAngle` + drag по сцене (`onResponderMove`). Камера: `(sin·24, 16, cos·24)`.
- **Тапы по 3D-планетам не работали** → `Raycaster` (NDC → луч → `planetMeshes`). `onPlanetPress(planetId)` → `setSelected(planet)`.
- **Мини-игры слишком сложные/простые** → баланс (см. ROADMAP).
- **`completeFlightIfDue` не переводил в `at_checkpoint`** → добавлены проверки `Date.now() >= arrivesAt` для промежуточных чекпоинтов и для последнего (перевод в `done`).
- **`Flight` не имел `totalSegments` / `fuelPerSegment`** → добавлены поля. Миграция v8→v9.

## v0.2.2 — адаптация, 3D-фикс, рефакторинг
- **Тёмный фон табов в вебе, белый в Android** → `tabBarBackground` с `LinearGradient` (чёрный → серый) на всех платформах.
- **Ресурсы в хедере на каждой вкладке, скролл всей страницы** → общий `AppHeader` (фиксирован), `ScreenShell` с ограниченным контейнером + внутренний скролл.
- **Заголовок вкладки занимает место в хедере** → убран, теперь только в таб-баре (под иконкой).
- **3D-чёрный экран на Android при переключении вкладок** → `ShipPreview3D`: `mountId` в `key` `GLView` (пересоздание при mount), `WEBGL_lose_context.loseContext()` + `gl.endFrameEXP()` при unmount. `AvatarDetailSheet` — 3D заменено на иконку карты (устраняет чёрный экран при повторном открытии модалки).
- **Карта: скролл не работает на Android** → убран `ScrollView`, 3 видимых `PlanetCard` в ряд, стрелки `‹`/`›` листают по одной.
- **Карты в коллекции не открываются** → `CardDetailsSheet` по тапу.
- **Карты в редакторе колоды без иконок** → `CardTile` в сетке.
- **Карты в бою без иконок** → `BattleHand` с иконками.
- **Эмодзи вместо иконок** → `Icon` компонент + `icon-config.ts` (реестр: эмодзи-заглушки, PNG по мере готовности).
- **Длинные описания занимают место** → `InfoButton` + `InfoSheet`.
- **Длинные файлы** → `CardDetailsSheet`, `AppHeader`, `Icon`, `InfoButton`, `InfoSheet`, `PlanetCard` — вынесены в отдельные файлы.

## v0.2.3 — адаптивность, анимации, герои, карты в бою
- **3D-сцена карты — фиксированный маленький размер** → `MapScene3D` растягивается на весь родитель (`flex: 1`, `onLayout` для расчёта ширины/высоты). Родитель `sceneWrap` — `flex: 1`.
- **Листание бустеров/героев — без анимации** → `Animated.Value` (сдвиг по X): 160мс выезд текущей + сдвиг индекса + 180мс возврат новой.
- **Карты в бою — без иконок** → `BattleHand` с иконками `getCardIcon`.
- **Анимация каста — сбрасывается, некачественная** → `BattleCastOverlay` (scale + translateY + opacity, 540мс), `use-battle.ts` — таймер 600мс (было 260).
- **Фон вкладок — однотонный** → `TAB_BACKGROUNDS` в `icon-config.ts`, рендер в `ScreenShell` (пропс `tabKey`), с тёмной вуалью `#00000088`.
- **Бой: кнопка «Закончить ход» в футере — неудобно** → перенесена в хедер (иконка ✓). «Лог» и «Сдаться» — в модалке (иконка ⚙).
- **Герои — плоский список** → карусель (3 видимых, стрелки, анимация), `HeroDetailsSheet` с описанием и «Нанять». Неоткрытые — `opacity: 0.4`.
- **`ScreenShell` — `InfoButton` на каждом экране** → убран из `ScreenShell`, теперь в `AppHeader` (глобально).
- **`README.md` — с установкой и структурой** → стильная визитка: баджи, лор, механики, технологии, роадмап. Без установки/структуры.

## v0.2.4 — бой, иконки, карта, HP-попапы
- **В настройках боя не было кнопок логов и сдаться** → «Настройки» убраны. «Лог» и «Сдаться» — иконки в хедере. «Закончить ход» — вдвое шире, акцентная.
- **Сдача без подтверждения** → модалка «Сдаться?» с «Отмена» / «Сдаться».
- **В логе нет кнопки закрытия** → дублирующая кнопка внизу + верхняя (уже была).
- **Иконки табов маленькие** → 42×42 (×2.5), подпись под иконкой (9pt), таб-бар 76px.
- **Иконки ⚔/♥ маленькие (эмодзи)** → `Icon` компонент (18/14px), PNG из `UI_ICONS` или эмодзи. `CardTile`, `BattleHand` — обновлены.
- **Иконки ресурсов — эмодзи** → `ResourceBar` через `Icon` (PNG из `UI_ICONS`: credits, fuel, food, materials, equipment).
- **Карта: планеты близко** → `map-config.ts` — позиции разнесены нелинейно (x/z дальше).
- **Карта: нет фокуса на планете** → `focusedPlanetId` в `MapScene3D`. Камера `lerp` 0.08 к выбранной планете.
- **Линия атаки — визуальный шум** → `AttackLineOverlay` убран. Осталась подсветка `targetCells` (красная обводка).
- **Атака на базу — не видно куда** → `targetBaseCols` → `BattleBaseBar.highlightCols` (красная обводка столбца).
- **HP-попапы сбоку** → позиционируются в точке урона (ячейка/база). Медленнее (900мс + 600мс fade).
- **Анимация каста резкая** → плавнее (700мс, лёгкое вращение, fade-in 200мс, улёт вверх 380мс).

## v0.2.5 — возврат без событий, предпросмотр, крупнее UI
- **Возврат на свою планету — с событиями** → `noEvents` в `Flight`. В `startFlight` если `planet.botDefeated` → `path = []`, `noEvents = true`. В `map.tsx` — автопереход при `at_checkpoint` без показа `CheckpointEventSheet`.
- **Нет предпросмотра пути** → `previewPath` в `MapScene3D` — линия от текущей планеты через чекпоинты к целевой. Строится `buildPath` в `map.tsx` при выборе новой планеты (не открытой, не побеждённой, не в полёте).
- **Магазин — лишние подсказки под табами** → убраны.
- **Хедер с ресурсами — мелкий** → чипы ×1.5 (высота, ширина, иконки), `InfoButton` ×1.5.
- **Иконки табов — маленькие, подпись под иконкой** → 54×54 (×1.3), `tabBarShowLabel: false`, кастомный `TabIcon` с `Image` + подписью поверх иконки внизу.
- **Модалка карты — маленькая, нужен скролл** → без скролла, `maxWidth: 460`, `iconWrap` 140×140, статы крупнее.
- **Модалка героя — маленькая, нет скролла (но нужен)** → без скролла, `maxWidth: 460`, `iconWrap` 150×150.
