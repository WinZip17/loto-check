# Web-клиент (`apps/web`)

Стек: React 19, Vite, TypeScript, Mantine 7, Zustand, React Router 7, socket.io-client, `react-error-boundary`.  
Импорты: алиас `@/` → `src/`.

## Ошибки UI

- `ErrorBoundary` (`react-error-boundary`): вокруг маршрутов в `App` и вокруг `Outlet` в `AppLayout` (шапка/подвал
  остаются при падении страницы).
- Fallback: `AppErrorFallback` — «Повторить» / «На главную»; сброс при смене `pathname` (`resetKeys`).

## Запуск

См. [development.md](./development.md). Env: `VITE_API_URL` (например `http://localhost:3000`).

## SEO

- Базовые meta / Open Graph / JSON-LD: `apps/web/index.html` (домен `https://svetloto.ru`)
- `public/robots.txt`, `public/sitemap.xml`, `public/site.webmanifest`, `public/og-image.png`
- Динамический title/description по маршруту: `DocumentSeo`
- Приватные разделы (`/admin`, `/profile`, auth) — `noindex`

## Маршруты

| Путь                      | Страница                         | Доступ      |
|---------------------------|----------------------------------|-------------|
| `/`                       | Список лотерей                   | все         |
| `/lotteries/:stolotoName` | Деталь                           | все         |
| `/login`, `/register`     | Auth                             | гости       |
| `/profile`                | Лотереи, аккаунт, обратная связь | JWT         |
| `/admin`                  | Layout админки                   | admin+      |
| `/admin/users`            | Пользователи                     | admin+      |
| `/admin/lotteries`        | Каталог                          | admin+      |
| `/admin/feedback`         | Обратная связь                   | admin+      |
| `/admin/ingestion`        | Ingestion                        | super_admin |
| `/admin/links`            | Редирект → `/admin/lotteries`    | —           |
| `*`                       | 404 — страница не найдена        | все         |

Подробно об админке: [admin.md](./admin.md).

## Список лотерей

- Данные: `GET /api/lotteries` (+ Bearer если есть сессия).
- Строка окрашена по `trafficLight`.
- При `status === PLAYING` в ячейке суперприза — «Уточняется»; тултип про розыгрыш + в конце «Последний суперприз до
  уточнения: …» (если значение сохранено). API при PLAYING не затирает последний известный `superPrize`, если Stoloto
  прислал null.
- Шансы: `oddsDenominator` с API; «1 билет» и «на N ₽» считает клиент от `betCost`. N = `oddsBudgetRub` пользователя или
  1000 у гостя. Если N ≤ цены билета — в колонке бюджета тот же шанс, что за 1 билет. `0` → «—» с тултипом про
  динамическую вероятность.
- Ссылка «На Столото»: `item.stolotoGameUrl`.
- Таймер: локальный тик от `remainingSeconds` + `syncedAt` стора.
- Desktop: таблица; mobile breakpoint: компактный раскрываемый список.
- Сортировка: светофор / суперприз / цена / remaining (по цвету: desc — зелёные сверху); выбор сохраняется в
  `localStorage`.
- Кэш списка: `loto.lotteries.cache` в `localStorage`; при первичном refetch поверх кэша скелетон только у суперприза /
  цены / «до тиража» (название, шансы, кнопка остаются). Без кэша — `Loader` по центру. Refetch по сокету — silent (без
  скелетона).
- Под списком у гостей: баннер преимуществ аккаунта (`GuestRegisterBanner`) → регистрация; закрытие пишется в
  `localStorage`, авторизованным не показывается.

Легенда бюджета N ₽ — из профиля (гости 1000); сумма настраивается в Профиль → Лотереи.  
Слоганы светофора: red «Еще не время», yellow «Можно, а зачем?», green «Газу, газу!» (легенда и тултип «За билетами»).

## Профиль

- Таб «Аккаунт»: смена пароля.
- JWT в `localStorage` (`loto.accessToken`); кэш профиля `loto.user.cache`.
- При старте `hydrate` → `GET /api/auth/me`. Логаут только при **401/403**; сеть/5xx **не** стирают сессию (как на
  mobile).
- Без токена `/profile` → `/login`; токен есть, а профиль ещё не подтянут — сообщение про сеть, не принудительный логин.
- Таб «Лотереи»: после настроек уведомлений браузера — бюджет «шанс на N ₽» (`oddsBudgetRub`, 200…100000); пороги,
  notify yellow/green, `hiddenOnHome`; валидация через `validateUserLotteryThresholds` + `absoluteMinPrize` с API
  settings.
- При включении «Скрыть на главной» уведомления по этой лотерее выключаются (можно снова включить вручную).
- «Сбросить по умолчанию» возвращает пороги каталога, notify-дефолты и снимает скрытие.
- Главная `/`: для JWT фильтрует строки по `hiddenOnHome`; если скрыты все — сообщение со ссылкой в профиль.

## Realtime

Хук `useRealtimeSync`: Socket.io + REST.

- Рефетч по `games:updated` / `lottery:signal` (silent).
- После простоя / сна / bfcache / `online`: `socket.connect()` (если оборван) + сразу `GET /api/lotteries` (со
  скелетоном поверх кэша), **не ждать** `games:updated`.
- На событие сокета `connect` — тоже REST refetch.
- `GET /api/lotteries` с `cache: 'no-store'`. Кэш `localStorage` — только мгновенная отрисовка, актуальные данные всегда
  с API.
- Авторизованный клиент **игнорирует** `source: "public"`.

Браузерные уведомления (Web Notification API, без push/SW):

- только авторизованные; те же события, что тосты (сервер уже фильтрует по `notifyYellow`/`notifyGreen`);
- показываются, когда вкладка в фоне (`document.hidden`);
- запрос разрешения: кнопка в профиле («Лотереи») и баннер на главной после первого сигнала.

## Тема

- Светлая / тёмная через кнопку в шапке (`ColorSchemeToggle`).
- Выбор хранится в `localStorage` (`loto-color-scheme`) через `localStorageColorSchemeManager` Mantine.
- CSS-токены `--loto-*` переключаются по `data-mantine-color-scheme`.

## PWA

- Только **production-сборка** (`vite build` / Docker): `vite-plugin-pwa`, регистрация SW в `main.tsx` при
  `import.meta.env.PROD`.
- В `vite dev` service worker **не** включается.
- Manifest: `public/site.webmanifest` (для dev) + генерация VitePWA при `vite build`; иконки `/icon-192.png`,
  `/icon-512.png`.
- Precache оболочки (HTML/JS/CSS/иконки). Запросы `/api/*` и `/socket.io/*` — **NetworkOnly** (данные лотерей без
  офлайн-кэша SW). Сессия auth кэшируется отдельно в `localStorage` (см. профиль выше) — это не PWA-кэш API.
- Nginx web-контейнер: `sw.js` / workbox / manifest без долгого кэша (`deploy/nginx/web.conf`).

## Структура `src` (ориентир)

| Область  | Путь                                                      |
|----------|-----------------------------------------------------------|
| API      | `api/client.ts`, `api/endpoints.ts`, `api/types.ts`       |
| Сторы    | `stores/authStore.ts`, `stores/lotteriesStore.ts`         |
| Страницы | `pages/*`, `pages/admin/*`                                |
| Layout   | `layouts/AppLayout.tsx` (шапка + футер со ссылкой на APK) |
| Утилиты  | `utils/format.ts`, `utils/roles.ts`                       |

## Футер

- © год, краткое описание, дисклеймер (не официальный сервис Stoloto).
- Ссылка на Android APK: `/apk/svetloto.apk` (файл в `apps/web/public/apk/`).

## Правила UI

- Только русский язык.
- Бренд «Лотерейный светофор».
- Не дублировать каталог лотерей из shared для отображения готового списка — брать с API.
- Shared на web: валидация порогов, роли, socket-константы, email-хелперы.
