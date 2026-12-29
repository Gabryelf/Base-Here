<div align="center">

<img src="https://img.shields.io/badge/version-0.0.2-4f9eff?style=for-the-badge" alt="version" />
<img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white" alt="expo" />
<img src="https://img.shields.io/badge/React%20Native-0.76-61dafb?style=for-the-badge&logo=react&logoColor=white" alt="react-native" />
<img src="https://img.shields.io/badge/TypeScript-5.x-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="ts" />
<img src="https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge" alt="license" />

# Base Here
# 🌌 Cosmic Colonies

**Коллекционная карточная стратегия о борьбе за колонии в далёком космосе.**

Собирай колоды, улучшай флот, исследуй планеты и сражайся с ботами и другими игроками
за право владеть колониями. Пошаговые бои на поле 5×5, базы с пятью ячейками, пассивные
навыки и активные спелы аватаров — всё в одном автономном клиенте на React Native.

[Возможности](#-возможности) · [Быстрый старт](#-быстрый-старт) · [Структура](#-структура-проекта) · [Роадмап](docs/archive/ROADMAP.md)

</div>


---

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




