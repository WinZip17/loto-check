# AGENTS.md — карта проекта «Лотерейный светофор»

Документ для AI-агентов и разработчиков. Краткая карта и правила scope.  
**Подробная документация:** каталог [`docs/`](./docs/README.md) (для людей и AI).  
При конфликте с чатом приоритет: **код** → `docs/` + этот файл + `.cursor/rules/`.

## Продукт

**Лотерейный светофор** — статистика и in-app уведомления по лотереям РФ.  
Repo/пакеты: `loto-check`, `@loto/*`. В UI, README и Swagger title — только публичное имя **«Лотерейный светофор»**.

- Клиенты: web (готов) + mobile (Expo MVP + Android FCM; iOS/APNs — бэклог)

Подробнее: [docs/product.md](./docs/product.md).

## Runtime vs shared (критично)

| Тема                                                            | Источник правды                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| Каталог лотерей (name, URL, пороги, oddsDenominator, `isReady`) | БД `lottery_configs`                                               |
| Сид при первом запуске + формулы шансов + валидация порогов     | `@loto/shared` (`LOTTERIES`, helpers)                              |
| Снимки Stoloto                                                  | `game_states`                                                      |
| `code` лотереи                                                  | **= `stolotoName`** (`ostatki-sladki`, `dvazhdydva`, `rapido2`, …) |

Legacy codes (`proshe-chem-dvazhdy-dva`, `rapido-start`) мигрируются в stolotoName.  
Шанс: в БД число N (`oddsDenominator`; **0** = динамический); на клиенте `1:Nk` и шанс на бюджет ₽ от цены билета.  
Бюджет: гости **1000** ₽ (`ODDS_BUDGET_RUB`); JWT — `users.odds_budget_rub` (200…100000), правка в профиле.

Детали: [docs/domain-catalog.md](./docs/domain-catalog.md).

### Стартовый сид (три лотереи)

| Название              | code / stolotoName | absMin  | min       | desired   |
| --------------------- | ------------------ | ------- | --------- | --------- |
| Остатки сладки        | `ostatki-sladki`   | 300_000 | 1_200_000 | 3_000_000 |
| Проще, чем дважды два | `dvazhdydva`       | 100_000 | 300_000   | 700_000   |
| Рапидо Старт          | `rapido2`          | 350_000 | 1_500_000 | 3_000_000 |

Каталог расширяется админкой (новые игры из ingestion → черновики → `isReady`).

### Светофор

- red: `superPrize < min` · yellow: `min ≤ superPrize < desired` · green: `≥ desired`
- Гости: пороги каталога · JWT: персональные `user_lottery_settings` (в т.ч. `hiddenOnHome` — фильтр только на web)
- Socket: public green; user yellow/green по галочкам; red не шлём; baseline без тоста  
  → [docs/domain-traffic-light.md](./docs/domain-traffic-light.md), [docs/socket.md](./docs/socket.md)

### Таймер

В REST — **живой** `remainingSeconds` (`drawAt` или снимок − elapsed).

## Цели и этапы

| Этап | Содержание                                      | Статус   |
| ---- | ----------------------------------------------- | -------- |
| 0–5  | Монорепо, API, auth, ingestion, socket, web MVP | ✅       |
| 5+   | Админка + каталог в БД                          | ✅       |
| 6    | Mobile Expo (user-parity + Android FCM)         | ✅       |
| 7    | Полировка                                       | ✅ готов |

**Вне scope без запроса:** iOS/APNs push, red-сокет, сложные кастом-условия, i18n, Turborepo/Nx.

## Стек

pnpm workspaces · NestJS+TypeORM+Postgres+JWT+Socket+Swagger · React+Vite+Mantine+Zustand · Expo + Paper (mobile MVP).

Контракты: **REST** = данные/команды · **Socket.io** = только сигналы.

## Структура

```text
loto-check/
├── apps/api | web | mobile
├── packages/shared | tsconfig
├── docs/                 # подробная документация
├── AGENTS.md             # эта карта
├── .cursor/rules/
└── docker-compose.yml    # Postgres :5433
```

## Backend-модули

Health, Auth, Users, **LotteryCatalog**, Lotteries, Games, Ingestion, Notifications, Realtime, **Admin**, **Feedback**.

Сущности: User (+ isBlocked, pushEnabled, oddsBudgetRub), UserLotterySetting, UserDeviceToken, GameState, **LotteryConfig**, IngestionConfig, LotteryTrafficState, **FeedbackMessage**.

### REST (кратко)

| Область   | Пути                                                                                                                                            |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth      | `POST /api/auth/register\|login`, `GET /api/auth/me`                                                                                            |
| Profile   | `PUT /api/users/me/password`, `GET\|PUT .../lottery-settings`, `GET\|PUT .../odds-budget`, `GET\|PUT .../push`, `PUT\|DELETE .../device-tokens` |
| Feedback  | `POST /api/feedback`, `GET /api/feedback/me` — JWT; админка `/api/admin/feedback/*` |
| Public    | `GET /api/lotteries`, `GET /api/games`                                                                                                          |
| Ingestion | `GET\|PUT /api/ingestion/config`, `POST .../run` — **super_admin**                                                                              |
| Admin     | `/api/admin/users/*`, `GET\|PUT /api/admin/lotteries`                                                                                           |

Полный справочник: [docs/api.md](./docs/api.md).

### Роли каталога

- **admin** — все поля кроме `isReady`; нельзя опустошать ready-лотерею
- **super_admin** — всё + `isReady` + ingestion + CRUD пользователей

## Web

`/` таблица · `/lotteries/:stolotoName` · `/profile` (в т.ч. обратная связь) · `/admin/users|lotteries|feedback|ingestion`  
Админ-лотереи: edit **по одной строке**, иконки карандаш/сохранить.  
→ [docs/web.md](./docs/web.md), [docs/admin.md](./docs/admin.md)

## Mobile

Expo Go MVP: список, auth, профиль, socket-тосты, тема, офлайн-экран. Android FCM push (native APK, тумблер в профиле). Без админки.  
iOS/APNs — бэклог.  
→ [docs/mobile.md](./docs/mobile.md).

## Правила домена (обязательные)

1. Runtime-каталог — БД; shared — сид/хелперы/контракты.
2. `code === stolotoName`; пороги пользователя: min ≥ absMin, min < desired.
3. Email: `.ru` / `.su` / `.рф`.
4. Socket.io не для CRUD/списков.
5. UI и сообщения API — русский.
6. Секреты — env.
7. Шанс: `oddsDenominator` в БД; формат и бюджетный шанс — на клиенте; бюджет JWT — `oddsBudgetRub`, гости — 1000.

## Как вести себя AI

1. Читать этот файл → [docs/ai-guide.md](./docs/ai-guide.md) → нужный `docs/*`.
2. Не стартовать iOS/APNs / i18n / Nx без запроса.
3. Неизвестный контракт Stoloto — спросить человека.
4. Крупные изменения — план, затем код; при смене контрактов обновлять `docs/` и эту карту.

## Зафиксированные решения

- Stoloto: `info-new` + `time-to-draw`; live remaining в REST.
- JWT access-only (`JWT_EXPIRES_IN`, дефолт `7d`). Клиенты: logout только при 401/403; кэш профиля (web `localStorage`, mobile AsyncStorage + SecureStore для JWT).
- Postgres Docker host port **5433** (локально); prod — `docker-compose.prod.yml`.
- `pnpm format` / `pnpm lint` в корне.
- Демо-деплой: [docs/deploy.md](./docs/deploy.md) (`scripts/pack-and-upload.bat`, HTTPS svetloto.ru).
