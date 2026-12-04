# Mobile (`apps/mobile`) — Expo MVP

Клиент **Лотерейный светофор** на React Native + Expo Router + React Native Paper.  
iOS/APNs — бэклог.  
Тот же backend (`apps/api`), без админки на mobile.

## Запуск (Expo Go)

1. `pnpm build:shared` (если меняли shared).
2. `pnpm dev:api` — API на `:3000`.
3. Env в `apps/mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

На телефоне — LAN-IP хоста (`http://192.168.x.x:3000`), API слушает все интерфейсы.

4. `pnpm --filter @loto/mobile start` → QR в Expo Go (iOS/Android).

При ошибках Metro (`@expo/metro-runtime` и т.п.): в корне монорепо `nodeLinker: hoisted` (pnpm + Expo на Windows). Перезапуск с очисткой кэша — `pnpm --filter @loto/mobile exec expo start -c`.

> Push в Expo Go **не работают** (нужен FCM + `google-services.json` в APK).

## Экраны

| Экран / маршрут     | Назначение                                                                       |
| ------------------- | -------------------------------------------------------------------------------- |
| `(tabs)/index`      | Список лотерей (карточки как mobile web)                                         |
| `(tabs)/profile`    | Гость: CTA auth; JWT: пороги / notify (в т.ч. «всем») / hide / **Push** / пароль / **обратная связь** (вкладка «Связь») |
| `login`, `register` | Auth (email ru-кластера)                                                         |
| `offline`           | Нет связи + пасхалка Simon (режим UI на том же экране, без отдельного роута)     |

Нет: `/lotteries/:code`, админка. iOS push — в бэклоге.

## Сеть и офлайн

- HTTP-таймаут **15 с**; дружелюбные тексты вместо raw `UnknownHostException`
- Логаут только при **401/403** с API; сеть/таймаут/5xx **не** стирают JWT
- Кэш: `user` (AsyncStorage) + последний список лотерей — UI залогиненного и данные остаются без сети
- Нет данных и сеть упала → экран `/offline` с «Обновить»; после успеха — возврат на `returnTo`
- Есть кэш списка → остаёмся на списке, баннер ошибки + «Обновить»; тихий refetch по сокету — тоже через баннер; возврат из фона — с loading/скелетоном
- На `/offline` повтор при возврате приложения из фона (`AppState`)
- Пасхалка: на экране offline — «Пока нет интернета, можно размяться» → режим игры Simon на том же экране (красный/жёлтый/зелёный, вибрация). После восстановления сети — `router.replace(returnTo)`, offline не остаётся в истории.

## Функции (parity с web user)

- Светофор, шансы (`oddsDenominator`, `0` → «—»), живой таймер, «За билетами» + слоган цвета
- Бюджет «шанс на N ₽»: гости 1000; JWT — `oddsBudgetRub` в профиле (после Push), 200…100000; если N ≤ цены билета — шанс как за 1 билет
- Легенда (тап свернуть, AsyncStorage), сортировка (светофор / суперприз / цена / до тиража; сохраняется в AsyncStorage)
- `hiddenOnHome` — фильтр списка на клиенте
- Socket: `games:updated`, `lottery:signal` → Snackbar (public/user как на web)
- Возврат из фона (`AppState` → `active`): refetch списка с `loading` + скелетон суперприза / цены / «до тиража» (как на web); reconnect сокета при обрыве
- Кэш списка (AsyncStorage): при первичном запуске после hydrate — скелетон тех же полей, пока идёт refetch. Сокет и pull-to-refresh — без скелетона (сокет silent; pull — только индикатор сверху)
- **Push (Android, native APK):** те же персональные yellow/green, что и тосты по галочкам профиля; отдельный тумблер «Push»; системный tray когда приложение неактивно (FCM HTTP v1, без Expo Push Service)
- Тема light/dark (AsyncStorage `loto-color-scheme`)
- JWT в SecureStore; кэш профиля и списка лотерей — AsyncStorage

## Нативные push (Android FCM)

События = персональные сигналы `source: 'user'` (жёлтый/зелёный по `notifyYellow` / `notifyGreen`). Гостевые public green в push не уходят. Red не шлём.

Клиентский `google-services.json` и серверный service account должны быть из **одного** Firebase-проекта. Файлы не заполняют вручную по шаблону — их скачивают из Console.

### Firebase Console — подготовка проекта

1. Открыть [Firebase Console](https://console.firebase.google.com) → создать проект или выбрать существующий.
2. Запомнить **Project ID** (⚙️ **Project settings** → **General** → «Project ID»). Он же окажется в полях `project_id` обоих JSON ниже.
3. При необходимости включить **Cloud Messaging** (в новых проектах обычно уже доступен API FCM).

### Клиент: `google-services.json`

1. **Project settings** → вкладка **Your apps** → **Add app** → Android.
2. **Android package name:** `ru.svetloto.app` (как в `apps/mobile/app.json` / `app.config.js`). Nickname — по желанию; SHA-1 для push не обязателен.
3. Скачать готовый **`google-services.json`** (кнопка Download / «Скачать google-services.json»).
4. Положить файл в `apps/mobile/google-services.json` (в `.gitignore`; `google-services.json.example` — только напоминание о package name, **не** источник правды).
5. Пересобрать native: `expo prebuild -p android` + APK (dev/release). Без этого файла в APK FCM token не получится.

В скачанном файле уже будут `project_info.project_id`, `project_number`, `api_key`, `mobilesdk_app_id` и т.д. — править вручную не нужно.

### API: service account (предпочтительно файл)

Клиентский `google-services.json` и серверный service account — из **одного** Firebase-проекта.

**На VPS (рекомендуется):** не кладите JSON в `.env` — `private_key` там часто портится (слипшиеся строки base64 → `DECODER routines::unsupported`).

1. Firebase → Project settings → Service accounts → Generate new private key.
2. На VPS положите скачанный файл как `secrets/fcm-service-account.json` (рядом с `docker-compose.prod.yml`).
3. Compose монтирует его в api и задаёт `FCM_SERVICE_ACCOUNT_FILE=/run/secrets/fcm-service-account.json`.
4. Пересоберите/перезапустите api. В логах: `FCM готов (project=...)`.

```bash
mkdir -p secrets
# скопируйте downloaded-key.json → secrets/fcm-service-account.json
docker compose -f docker-compose.prod.yml --env-file .env.production up -d api
docker logs loto-api --tail 50 2>&1 | grep -i FCM
```

Строку `FCM_SERVICE_ACCOUNT_JSON` в `.env.production` можно убрать.  
Локально без Docker можно `FCM_SERVICE_ACCOUNT_FILE=/path/to/key.json` или (хуже) однострочный JSON в env — см. `.env.example`.

Эндпоинты: `GET|PUT /api/users/me/push`, `PUT|DELETE /api/users/me/device-tokens` — см. [api.md](./api.md).

### UX

Профиль → Аккаунт → тумблер Push (только Android **native APK**). Галочки yellow/green у лотерей не меняются. При включении — системное разрешение + регистрация FCM token.  
У **super_admin** там же кнопка «Тест Push»: перед отправкой клиент заново регистрирует FCM token, затем `POST /api/users/me/push/test`.  
Если устройств 0 / FCM не настроен / токены отклонены — API отвечает **400** с причиной (не «sent: 0»). В **Expo Go** тест и регистрация токена блокируются.

### Бэклог

- iOS / APNs
- Push для Expo Go (не планируется — только native)

## Стек

Expo SDK 57 · expo-router · react-native-paper · zustand · socket.io-client · expo-notifications · `@loto/shared`

Metro: monorepo (`metro.config.js`), shared через workspace + `react-native` entry на `src`.

## Сборка APK (установка на устройство)

Перед сборкой задайте API, **доступный с телефона** (не `localhost`):

```env
EXPO_PUBLIC_API_URL=https://svetloto.ru
```

или LAN/VPS, например `http://192.168.x.x:3000`.  
Android package: `ru.svetloto.app` (`app.json`). Профиль EAS: `apps/mobile/eas.json`.

### Вариант A — EAS Build (облако)

```bash
npm i -g eas-cli
cd apps/mobile
eas login
eas init          # один раз: привязка к Expo-проекту (обновит projectId в app.json)
eas build -p android --profile preview
```

Профиль `preview` → **APK** (`eas.json`). `production` → **AAB** для Google Play.

### Вариант B — локально (Gradle)

Из `apps/mobile`: `pnpm prebuild` (если нет `android/gradlew`), затем `pnpm build` (`scripts/android-assemble-release.mjs`).

#### Linux (Bazzite / Distrobox)

На immutable-хосте (Bazzite) сборка обычно идёт **внутри Distrobox**, не на самом ostree.

1. JDK 17 + Android SDK (один раз):

```bash
cd apps/mobile
node ./scripts/ensure-linux-android-toolchain.mjs
export JAVA_HOME="$HOME/.local/jdk-17"
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

Скрипт ставит Temurin 17 в `~/.local/jdk-17` и SDK в `~/Android/Sdk` (compileSdk 36, NDK `27.1.12297006`) без `sudo`.

2. Сборка:

```bash
pnpm exec expo prebuild -p android   # если ещё нет android/
pnpm build                           # → android/app/build/outputs/apk/release/app-release.apk
```

`JAVA_HOME` не должен указывать на несуществующий Homebrew (`/home/linuxbrew/.../openjdk@17`) — Gradle сразу падает. Не используйте JBR 25 из JetBrains Toolbox как единственный Java: нужен **JDK 17**.

### Вариант B2 — локально на Windows (Gradle)

Проверенный путь для этого монорепо: `expo prebuild` + `gradlew.bat assembleRelease`.

#### Требования

| Что                                                                  | Зачем                                                                             |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **JDK 17** (`JAVA_HOME`)                                             | Не JDK 26 в PATH как единственный Java                                            |
| **Android Studio** + SDK 35/36 + Build-Tools + **NDK 27.1.12297006** | Папка NDK с `source.properties`                                                   |
| `ANDROID_HOME` = полный путь                                         | Например `C:\Users\<you>\AppData\Local\Android\Sdk` — **не** `%LOCALAPPDATA%\...` |
| Доступ к `dl.google.com`, `services.gradle.org`                      | AGP, Gradle Wrapper, NDK                                                          |

```powershell
echo $env:JAVA_HOME
echo $env:ANDROID_HOME
# правильно (раскрытый путь):
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
```

`expo prebuild` стирает `android/local.properties`. Плагин `plugins/withAndroidSdkLocalProperties.js` пишет его снова (`sdk.dir=...`).  
Если SDK не найден после prebuild без этого плагина — создайте вручную:

```properties
sdk.dir=C:/Users/<you>/AppData/Local/Android/Sdk
```

В системных переменных Windows задайте `ANDROID_HOME` **полным** путём (не `%LOCALAPPDATA%\...`).

#### Сборка (Windows)

```powershell
cd C:\Project\loto-check\apps\mobile
pnpm exec expo prebuild -p android
cd android
.\gradlew.bat assembleRelease
```

Только arm64 (быстрее, для телефона достаточно):

```powershell
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```

APK: `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`

```powershell
adb install -r app\build\outputs\apk\release\app-release.apk
```

На macOS/Linux после prebuild: `./gradlew assembleRelease` (не `.bat`).

#### Windows: длинные пути CMake / ninja

New Architecture + `react-native-gesture-handler` дают пути к `.o` длиннее лимита ninja (~260) →

```text
Filename longer than 260 characters
```

**Фикс зафиксирован** в config plugin `apps/mobile/plugins/withCmakeObjectPathMax.js` (подключён в `app.json`).  
При `expo prebuild` в `android/app/build.gradle` → `defaultConfig` добавляется:

```gradle
externalNativeBuild {
    cmake {
        cppFlags "-DCMAKE_OBJECT_PATH_MAX=260"
        arguments "-DCMAKE_OBJECT_PATH_MAX=260"
    }
}
```

`CMAKE_OBJECT_PATH_MAX` заставляет CMake использовать короткие имена объектных файлов. На Windows после этого `assembleRelease` проходит успешно.

Не нужно: `subst` (ломает codegen — `different roots`), полагаться только на `LongPathsEnabled` в реестре.

Если правили `build.gradle` вручную и снова сделали `prebuild` без плагина — правка пропадёт; плагин как раз это переживает.

#### Типичные ошибки окружения

**AGP `Could not find ... gradle:8.5.0`** — нет доступа к Google Maven (таймаут/блок). VPN/сеть; в `gradle-wrapper.properties` можно `networkTimeout=120000`.

**`:app:checkReleaseDuplicateClasses` + `Failed to transform firebase-messaging-…` / `Remote host terminated the handshake`** — это **не** конфликт классов. После push Gradle тянет Firebase/Play Services с `dl.google.com` / `repo.maven.apache.org`, и загрузка падает по TLS/сети (часто VPN, антивирус-MITM, нестабильный канал). Kotlin-warnings `react-native-screens` здесь ни при чём.

Что сделать:

1. Сборка только с **JDK 17**: `JAVA_HOME` → JDK 17; в PATH не должен побеждать JDK 21+.
2. Проверить доступ: в браузере открыть  
   `https://dl.google.com/dl/android/maven2/com/google/firebase/firebase-messaging/24.0.1/firebase-messaging-24.0.1.aar`  
   (должен начаться download). Если нет — VPN/другая сеть.
3. Очистить битый кэш и повторить:

```bat
cd apps\mobile\android
.\gradlew.bat --stop
rmdir /s /q "%USERPROFILE%\.gradle\caches\modules-2\files-2.1\com.google.firebase" 2>nul
.\gradlew.bat assembleRelease --refresh-dependencies
```

4. При повторных handshake — временно VPN к региону с нормальным доступом к Google Maven, либо EAS Build (`eas build -p android --profile preview`), где зависимости качает облако.

**`SDK location not found`** — `local.properties` пропал после prebuild или `ANDROID_HOME` с `%LOCALAPPDATA%`. Плагин `withAndroidSdkLocalProperties` чинит при следующем prebuild; сейчас можно сразу собирать, файл уже восстановлен.

**`NDK ... did not have a source.properties`** — недокачанный NDK: удалить папку версии и поставить **27.1.12297006** заново в SDK Manager.

**`gradlew.bat: Permission denied` в WSL** — в bash нужен `./gradlew` (+ `chmod +x`), не `.bat`; для WSL лучше свой Linux SDK и копия репо в `~/...`, не только `/mnt/c`.

#### Краш на телефоне: `AnyTypeProvider` (`expo-secure-store` / `expo-notifications`)

```text
java.lang.NoClassDefFoundError: ... Lexpo/modules/kotlin/types/AnyTypeProvider;
at expo.modules.notifications.badge.BadgeModule.definition(...)
# или
at expo.modules.securestore.SecureStoreModule.definition(...)
```

Несовместимая версия модуля со SDK 57: класс `AnyTypeProvider` убрали из `expo-modules-core` ~57, а старые пакеты (`expo-notifications` **0.32.x**, `expo-secure-store` **15.x**) ещё на него ссылаются.

Нужные версии (см. `node_modules/expo/bundledNativeModules.json`):

| Пакет                | SDK 57                       |
| -------------------- | ---------------------------- |
| `expo-notifications` | `~57.0.17` (**не** `0.32.x`) |
| `expo-secure-store`  | `~57.0.3` (**не** `15.x`)    |

После правки: `pnpm install` → удалить `apps/mobile/android` → `expo prebuild -p android` → `assembleRelease` → **удалить старое приложение с телефона** и поставить новый APK (иначе лаунчер часто оставляет старую иконку).

| Способ         | Плюсы                                             | Минусы                             |
| -------------- | ------------------------------------------------- | ---------------------------------- |
| EAS `preview`  | Без локального SDK                                | Expo-аккаунт / квота               |
| Windows Gradle | Локальный APK, с `CMAKE_OBJECT_PATH_MAX` работает | JDK 17 + SDK + NDK + сеть к Google |
| WSL2           | Linux-пути                                        | Отдельный SDK в Linux              |

## Вне scope

**iOS push / APNs** (бэклог), публикация в Google Play / App Store (AAB/production — конфиг есть, релиз в стор — по запросу).
