## 🚀 Быстрый старт

### Требования

- **Node.js** ≥ 18 ([скачать](https://nodejs.org))
- **npm** ≥ 9 (идёт в комплекте с Node)
- **Expo Go** на телефоне ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)) — *или* симулятор iOS / эмулятор Android
- **Git** (опционально)

### Установка с нуля

```bash
# 1. Клонируй репозиторий
git clone <URL_ТВОЕГО_РЕПО>
cd Base-Here

# 2. Установи зависимости
npm install --legacy-peer-deps

# 3. Установи нативные модули Expo (веб-рендер, роутер, хранилище)
npx expo install expo-router expo-linking expo-constants expo-status-bar \
  react-native-safe-area-context react-native-screens \
  react-native-web react-dom @expo/metro-runtime \
  @react-native-async-storage/async-storage

# 4. Установи zustand (менеджер состояния)
npm install zustand --legacy-peer-deps

# 5. Установи babel-плагин для алиасов @/
npm install --save-dev babel-plugin-module-resolver --legacy-peer-deps
```

Запуск
```bash
npx expo start --clear
```

убедись, что в package.json есть блок:

Белый экран в вебе — не установлены react-native-web и react-dom. Выполни:

```bash
npx expo install react-native-web react-dom @expo/metro-runtime
```

Установка зависимостей для 3D
```bash
npx expo install expo-gl three expo-three

npm install --save-dev @types/three --legacy-peer-deps
```
