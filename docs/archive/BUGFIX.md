## v0.0.3

> Вылет с ошибкой при сохранении изменений в колоде и при завершении полета к новым планетам — чиним removeChild:
> 
> он появлялся из-за того, что Modal в вебе и ScrollView внутри него конфликтовали при закрытии.
> 
> Заменим Modal на условный рендер View поверх экрана (portal-like через absolute positioning) — это надёжнее в RN Web.


## v0.0.5

> Стек вызовов показывает: ошибка ловится в onUnhandledError
> 
> — то есть это НЕ ошибка рендера, а ошибка, вылетающая в момент,
> 
> когда React пытается удалить DOM-узел при обновлении,
> 
> но узел уже удалён из-за асинхронного обновления стилей на вебе.
> 
> И самое главное — в стеке компонентов нет ни BattleCanvas, ни Text, ни AvatarChip.
> 
> Значит, падает не наш компонент ячейки, а что-то другое в дереве BattleScreen.
>
> Самое простое и надёжное: key={...} на каждом ThemedText,
> 
> чей текст может измениться. Когда key меняется, React считает это новым компонентом → старый удаляется целиком,
> 
> новый создаётся → removeChild вызывается на правильном родителе
> 
> (React знает, что это удаление всего ThemedText-компонента, а не мутация текста внутри).


## v0.0.7

> В battle.tsx в runEnemyTurn после атак вызывался drawNewHand(nextDrawPile, battle.playerHand.length).
> 
> То есть размер новой руки = размер старой руки.
> 
>  А в handleCellPress карта удаляется из battle.playerHand, но не возвращается в drawPile.
> 
> В итоге после первого каста рука уменьшается до 2, потом до 1, потом до 0 — и drawNewHand(pile, 0) возвращает пустую руку.
> 
>  Отсюда «использовать можно только 3 карты».

> Правильно: каждый ход рука сбрасывается (все неиспользованные карты уходят в сброс),
> 
> затем тянется новых 3 карты (или меньше, если в колоде меньше).
> 
Если колода пуста — сброс замешивается обратно в колоду.

## v0.0.8

> При удалении карты из середины draft (массив instanceId) сдвигается: [A, B, C] → удалили B → [A, C].
> 
>  Но removeCardAt фильтрует по индексу, а draft хранит instanceId.
> 
>  При этом в редакторе draft может содержать дубликаты одного instanceId

> решение:
> 
> в draft хранить индекс-независимые токены (${instanceId}#${n}),
> 
> а при сохранении дедуплицировать до instanceId с учётом лимита копий.
> 
> Но тогда при сохранении в Deck.cardInstanceIds пойдут дубликаты одного instanceId
> 
> — это нормально, если CardInstance.copies позволяет.

## v0.0.9

> Причины падения флота:
> 
> В fleet.tsx вызывается shipUpgradeCost(ship.upgradeLevel)
> 
> из @/game/store, но в store.ts этой функции нет — я её не добавлял в прошлых версиях.
> 
> Нужно либо добавить функцию, либо убрать блок апгрейда из fleet.tsx.
> 
> Добавляем — заодно закроем «апгрейд корабля».



## v0.1.0 — v0.1.3

- **ERESOLVE при `npm install`** → в `package.json` добавить `overrides: { "react-dom": "19.3.0" }`, ставить пакеты с `--legacy-peer-deps`.
- **Белый экран в вебе** → установить `react-native-web`, `react-dom`, `@expo/metro-runtime`.
- **`Unable to resolve "@/..."`** → прописать `paths: { "@/*": ["src/*"] }` в `tsconfig.json` и плагин `module-resolver` в `babel.config.js`, установить `babel-plugin-module-resolver`.
- **`Unable to resolve "./..."` (относительный путь)** → из `src/components/ui/` в `src/components/` — `../имя`, из `src/components/` в `ui/` — `./ui/имя`. В остальных местах — алиас `@/`.
- **`Adaptive icon` не найден** → скопировать `assets/icon.png` в `adaptive-icon.png` / `favicon.png` / `splash.png`.
- **`expo-router` не видит `src/app`** → в `app.json` плагин `expo-router` и `main: "expo-router/entry"` в `package.json`, удалить старый `App.tsx` / `index.ts` из корня.
- **`zustand` не установлен** → `npm install zustand --legacy-peer-deps` (иногда не подхватывается из общей команды).
- **`removeChild` в вебе** → в `ThemedText` с динамическим текстом (меняется при обновлении состояния) — ставить `key={значение}`. React пересоздаёт компонент вместо мутации текста внутри `<span>`.
- **`useNativeDriver` warning в вебе** → `useNativeDriver: false` (или `Platform.OS !== 'web'`).
- **`key` на `Animated.View`** → не ставить на сам `Animated.View` (ломает анимацию), только на дочерний `ThemedText` внутри.
- **`Modal` в вебе (removeChild при закрытии)** → заменить на `Sheet` — абсолютный оверлей с `position: absolute`, без portal-магии.
- **`GO_BACK` не обрабатывается на модалке** → не использовать `presentation: 'fullScreenModal'`, выходить через `router.replace('/(tabs)/map')`.
- **`3D-поле` в бою (GLView + touch overlay)** → `GLView` рендерится в отдельный слой, 2D-сетка поверх не совпадает с 3D-проекцией, `removeChild` при тапах. **Решение:** 3D — только как изолированное превью в модалке (`AvatarPreview3D`), поле боя — 2D-сетка.
- **`three@0.160` vs `expo-three@8` (ERESOLVE)** → `npm uninstall expo-three --legacy-peer-deps`. `expo-three` не нужен, `AvatarPreview3D` работает с `three` напрямую. При желании — `overrides: { "three": "0.160.0" }`.
- **`expo-image` не установлен** → `npm install expo-image --legacy-peer-deps` (из-за конфликта `three`/`expo-three` может потребоваться флаг).
- **`require('...png')` падает без файла** → `try/catch` не помогает (резолвится на этапе сборки). Создать PNG-заглушки в `assets/icons/tabs/` (collection, decks, fleet, map, shop) или временно убрать `require`, оставить fallback-эмодзи.
- **`shipUpgradeCost is not a function`** → в `store.ts` добавить `export function shipUpgradeCost(level)` (или убрать вызов в `fleet.tsx`).
- **Рука «застревает» на 3 картах за бой** → в `runEnemyTurn` `refillHand` теперь **дотягивает руку** до `HAND_SIZE`, не сбрасывая текущую (`refillHand(currentHand, drawPile, discard, HAND_SIZE)`). Использованные карты → в сброс, неиспользованные остаются.
- **Карты не отображаются в бою** → `BattleFooter` получал фиктивный `collection={b.activeDeck.cardInstanceIds.map(...)}`. Заменить на `collection={b.collection}`, а в `useBattle` вернуть `collection: profile.collection`.
- **Редактор колоды: «дырки» в слотах** → в `draft` хранить `token: string` (уникальный ключ слота) + `instanceId`; `key={slot.token}` на слоте. При удалении слоты сдвигаются корректно.
- **Колода не сохраняется (обрезается до 10)** → `updateDeck` в store: `cardInstanceIds.slice(0, DECK_MAX_SIZE)` (30), а не `DECK_SIZE` (10).
- **«Сделать активной» недоступно для колоды >10 карт** → в `setActiveDeck` проверять `length < DECK_SIZE` (минимум), а не `length !== DECK_SIZE` (ровно 10).
- **`removeChild` при сохранении/активации колоды** → `key={value}` на каждом динамическом `ThemedText` в `decks.tsx`, `deck-editor.tsx`.
- **Строка 0 поля «не там» (ближняя к базе — сверху)** → `BattleCanvas`: `rowsOrder = side === 'player' ? [4,3,2,1,0] : [0,1,2,3,4]`. Игрок: строка 0 снизу (ближе к своей базе в футере). Враг: строка 0 сверху (ближе к базе врага в хедере).
- **Индикаторы строк не работают** → передавать `availableRows: Set<number>` в `BattleCanvas`, подсвечивать активные строки (`theme.accent`), остальные — `theme.backgroundSelected` с `opacity: 0.4`.
- **База растягивается на весь экран на вебе** → `BattleBaseBar` в контейнере с `maxWidth: 520, alignSelf: 'center'`, ячейки `flex: 1` (5 ячеек — как 5 столбцов поля).
- **`removeChild` при касте (2D-сетка)** → разделить визуал и тапы: `grid` (View-ы с условным содержимым, **без** `Pressable`), `touchGrid` (пустые `Pressable` поверх, `pointerEvents: 'box-none'`). Внутри ячеек — только `View` (кружок + точки-статы через `opacity`, не через удаление/добавление).
- **Каст-анимация на 1 секунду (просто имя)** → вынести в `BattleCastOverlay` — увеличенная карта по центру, `Animated.View` с `scale: 1.4`, исчезает через 260 мс.
- **Всплывающий урон не работает на вебе** → `useNativeDriver: false`; `key` только на `ThemedText` внутри `Animated.View`, не на самом `Animated.View`.
- **`BattleLogSheet` не перенесён в папку `battle/`** → пересоздать `src/components/battle/battle-log-sheet.tsx` (удалить старый `src/components/battle-log-sheet.tsx`).
- **Синтаксическая ошибка `Unexpected token` в `use-battle.ts`** → лишняя `}` в конце файла (после `summarizeSummon`). Оставить ровно одну.

## v0.1.4 

- **Подсказка по выбранной карте перекрывает поле** → вынести `BattleHintOverlay` в отдельный слой `bottom: 0` (сразу над футером), фон полупрозрачный (`rgba`), `maxHeight` ограничен, чтобы не залезал на поле.
- **Семантика руки: 3 карты на выбор, выбрать можно только одну** → при выборе карты **остальные возвращаются в колоду** (не остаются в руке до конца хода). В `battle.tsx` / `useBattle` при `handleCardPress` — если была выбрана другая карта, вернуть её в `drawPile` (или оставить в руке и пометить как невыбранную — по постановке «остальные возвращаются в колоду»). После каста — выбранная уходит в сброс, остальные уже в колоде.

## v0.1.5 

- **Тап по своему аватару не показывает цель** → добавлен `onOwnAvatarPress` в `BattleCanvas` (вызывается вместо `onCellInfo` для своих занятых ячеек). Тап по вражеской ячейке — `inspectCell` (3D-превью).
- **Всплывающий урон только над базой** → `DamagePopup` теперь имеет `kind: 'base' | 'avatar'`, `row` (для аватара). `BattleCanvas` рисует попап над конкретной ячейкой (`top`/`left` в процентах от сетки). Для `kind: 'base'` — попап рисуется в `battle.tsx` над хедером/футером, как раньше.
- **Щит не виден в ячейке** → если `cell.shields > 0`, `avatarBody` получает золотую обводку (`borderWidth: 2, borderColor: '#ffb300'`).
- **Лог боя без фильтров** → в `BattleLogSheet` добавлены кнопки «Все / Мои / Врага». Фильтр по `entry.side`.
- **Подсказка при тапе на вражескую ячейку — кто по ней бьёт** → функция `whoTargetsEnemyCell(row, col)` в `useBattle`. Пока не подключена к UI — в v0.1.6.

## v0.1.6

- **Коллекция — плоский список, не удобно** → сетка карточек 4×3 (`CardTile`), каждая — иконка (PNG из `assets/cards/` или fallback-кружок с буквой), имя, ⚔/♥, звёзды.
- **Нет героев, все колоды безымянные** → добавлены `HeroDef` и `HeroState` в профиле. `Deck.heroId` — привязка колоды к герою. Один герой — одна колода. Создание колоды через `createDeck(heroId)` проверяет, что у героя ещё нет колоды и он открыт.
- **Нет синергии** → `checkHeroUnlock()` после покупок/бустеров считает уникальные `defId` по редкостям. При 5+ разных карт редкости — открывается герой с соответствующим `unlockRarity`. `HERO_UNLOCK_COUNT = 5`.
- **Пассивка героя не работает в бою** → `HeroPassive` (`attack_bonus`, `base_hp_bonus`). `initBattle` принимает `heroPassive`, применяет `base_hp_bonus` к `playerBase`. `makeCell` принимает `attackBonus`, применяет к `currentAtk` при касте. Бот играет без пассивки (`attackBonus = 0`).
- **`PlanetDetails` внутри `map.tsx` — файл раздут** → вынесен в `src/components/map/planet-details.tsx`. `map.tsx` теперь только список + модалка.
- **`shop.tsx` — 400+ строк** → разбит на `MarketTab` и `BoostersTab` в `src/components/shop/`. `shop.tsx` — только переключение вкладок.
- **`whoTargetsEnemyCell` не подключён** → функция осталась в `useBattle`, готова к подключению в v0.1.7.

## v0.1.7

- **Две колоды, нельзя удалить** → `createDeck` и `deleteDeck` удалены из store. Колода создаётся автоматически при открытии героя (`checkHeroUnlock` → `makeDefaultDeckForHero`). Кнопки «+ Новая колода» и «Удалить колоду» убраны из `decks.tsx`.
- **Дефолтная колода для героя** → `makeDefaultDeckForHero(heroId, collection, heroUnlocked)` — набирает карты по редкости героя (`unlockRarity`), добирает `common` до `DECK_SIZE` (10), максимум `DECK_MAX_SIZE` (30). При миграции 4→5 — для всех открытых героев без колоды создаётся дефолтная.
- **Футер боя: база не совпадает с ячейками поля** → `BattleFooter` получил внутренний контейнер `footerInner` (`maxWidth: 520, alignSelf: 'center', paddingHorizontal: Spacing.two`) — как `main`. `BattleBaseBar` — пропс `fill: true` (без `maxWidth`, растягивается на ширину `footerInner`). Ячейки базы = 504/5 с `gap: 3` — совпадают с сеткой поля.
- **`whoTargetsEnemyCell` не подключён** → `handleCellInfo(cell, row, col)` при тапе на вражескую ячейку вызывает `whoTargetsEnemyCell(row, col)` и показывает в `message`: «Бьют по (r,c): Имя (⚔N), ...» или «никто не бьёт». `BattleCanvas` теперь передаёт `(cell, row, col)` в `onCellInfo`.

## v0.1.8

- **Вкладка «Флот» — плоский список, нет визуала** → 3D-сцена `ShipPreview3D` (GLView + three) с моделью корабля из примитивов: корпус, нос-конус, крылья, двигатели, кабина, антенна. Цвет по уровню (0 серый, 1 синий, 2 фиолет, 3 золото). Вращается и покачивается.
- **Нет листания кораблей** → `currentIdx` в `fleet.tsx`, кнопки `‹` / `›` по бокам сцены. При переключении 3D-модель пересоздаётся (`key={`ship-${ship.id}-${ship.upgradeLevel}`}`). Работает и для одного корабля (кнопки disabled).
- **Апгрейды без деталей** → `ShipUpgradeSheet` — модалка подтверждения: «Уровень N → N+1», список бонусов (+2 hp базы, −0.1 топливо, +2 резерв), стоимость (`shipUpgradeCost`), сколько у игрока, кнопка «Подтвердить» (disabled, если не хватает).
- **Прогресс-бар апгрейда** → в `fleet.tsx` — `ProgressBar` с `progress = upgradeLevel / MAX_SHIP_LEVEL` (3). Цвет — `theme.accent` (или `theme.success` на максимуме). Подпись: «Уровень N/3 · ⚙ стоимость (готово / у тебя M)».
- **Параметры корабля — где посмотреть** → `ShipDetailsSheet` — модалка по кнопке «Параметры»: расход топлива, бонус hp базы, резерв колоды, уровень апгрейда. Кнопка «Улучшить» (открывает `ShipUpgradeSheet`).
- **Кнопка «Выбрать» (активный корабль)** → под прогресс-баром, если корабль не активный. В полёте — заблокирована (подсказка «Нельзя менять корабль в полёте»).

## v0.1.9 

- **Конус смотрел в тело** → в `ship-builder.ts` `nose.rotation.x = Math.PI / 2` (было `-Math.PI / 2`). Вершина смотрит вперёд (+Z), основание — к корпусу.
- **Корабль примитивный, сложно менять визуал** → вынесено в модульную систему: `ship-configs.ts` (конфигурации: размеры, цвета, форма) + `ship-builder.ts` (`buildShipModel(shipId, level)` — фабрика THREE.Group). Чтобы изменить визуал — правь `ship-configs.ts`.
- **Одно 3D-окно, кнопки по бокам** → 3D-окно увеличено (`size={280}`), камера чуть дальше (`position.set(0, 1.8, 6.5)`). Кнопки `‹`, `Выбрать`, `›` — в один ряд под сценой (не по бокам).
- **Только один корабль** → добавлено 2 новых: `ship_frigate` (Фрегат «Страж», 500 кр, +2 hp базы, ×0.95 топливо, +2 резерв), `ship_dreadnought` (Дредноут «Гроза», 1200 кр, +4 hp базы, ×0.85 топливо, +4 резерв). Визуалы разные (цвета, размеры крыльев/двигателей).
- **Покупка кораблей** → магазин → третья подвкладка «Корабли» (`ships-tab.tsx`). `buyShip(shipDefId)` в store: списывает кредиты, добавляет `Ship` в `profile.ships` (из `SHIP_DEFS` → `makeShipFromDef`). Уже купленные не показываются.
- **Линия атаки** → `AttackLineOverlay` (2D-точки) поверх `main`. При тапе на своего аватара — `attackLine = { from, to }` (в `useBattle`). Автоочистка через 1.2 сек. Показывает направление удара (на базу врага или на аватара).
- **Иконки табов** → работают (через `assets/icons/tabs/` + fallback-эмодзи). Ничего не меняли.
- **Звуки** → отложены на будущее (v0.1.10+).
