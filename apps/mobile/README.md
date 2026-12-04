# @loto/mobile — Лотерейный светофор

Expo (React Native) клиент. **выполнено** (MVP + Android FCM).  
Список / auth / профиль — через **Expo Go**; нативные push (FCM) — только в **native APK** (Android). iOS/APNs — бэклог.

## Запуск

1. API локально: `pnpm dev:api` (порт 3000).
2. В `apps/mobile/.env` (или env Expo):

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

На физическом устройстве укажите LAN-IP ПК, например `http://192.168.0.10:3000` (API должен слушать `0.0.0.0`).

3. Из корня монорепо:

```bash
pnpm build:shared
pnpm --filter @loto/mobile start
```

Отсканируйте QR в Expo Go.

## Scope

- Список лотерей (карточки), легенда, сортировка, «За билетами», бюджет «шанс на N ₽»
- Auth, профиль (пороги / notify / `hiddenOnHome` / Push / пароль / бюджет шанса)
- Socket: `games:updated`, `lottery:signal` → in-app Snackbar
- Светлая/тёмная тема (AsyncStorage)
- **Сеть:** таймаут 15 с; экран `/offline` + «Обновить»; кэш user + последнего списка; logout только при 401/403
- Пасхалка offline: Simon «Светофор» (режим на экране `/offline`, не отдельный роут)
- **Без** админки и экрана `/lotteries/:code`
- iOS push / APNs — **бэклог**
- Push Android — только native APK (не Expo Go)

## Иконка и splash

- Иконка: `assets/images/icon.svg` → `icon.png` / adaptive / favicon
- Splash: `assets/images/splash.svg` → `splash-icon.png` (только марка иконки на прозрачном фоне; заливка `#0f6b52` из `app.json`, без зелёного квадрата и мини-светофора)
- Пересобрать растр: `pnpm exec node scripts/render-app-icons.mjs` (нужен `sharp`)
- Нативный splash обновляется только после `prebuild` + новой сборки APK

## APK

- **Linux (Bazzite / Distrobox):** `node ./scripts/ensure-linux-android-toolchain.mjs`, затем `pnpm build`. Нужны JDK 17 (`~/.local/jdk-17`) и SDK (`~/Android/Sdk`). Не оставляйте `JAVA_HOME` на несуществующий linuxbrew.
- **Windows (локально):** `expo prebuild` + `gradlew.bat assembleRelease` — см. [docs/mobile.md](../../docs/mobile.md#вариант-b2--локально-на-windows-gradle).  
  Длинные пути CMake закрыты плагином `plugins/withCmakeObjectPathMax.js`.
- **EAS:** `eas build -p android --profile preview`.

Документация: [docs/mobile.md](../../docs/mobile.md).
