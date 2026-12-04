# Архитектура

## Обзор

```text
┌─────────────┐     REST + Socket.io      ┌──────────────────┐
│  apps/web   │ ◄───────────────────────► │    apps/api      │
│  (React)    │                           │    (NestJS)      │
└─────────────┘                           └────────┬─────────┘
                                                   │
┌─────────────┐     REST + Socket.io      ┌────────▼─────────┐
│ apps/mobile │ ◄───────────────────────► │   PostgreSQL     │
│ Expo MVP ✅ │   (+ FCM Android)         │   :5433 host     │
└─────────────┘                           └──────────────────┘
         │                                         ▲
         │              @loto/shared               │
         └────────── типы/хелперы/сид ─────────────┘
                              ▲
                     Stoloto HTTP (ingestion)
```

## Монорепозиторий (pnpm workspaces)

```text
loto-check/
├── apps/
│   ├── api/                 # @loto/api — NestJS
│   ├── web/                 # @loto/web — Vite + React + Mantine
│   └── mobile/              # @loto/mobile — Expo MVP + Android FCM
├── packages/
│   ├── shared/              # @loto/shared
│   └── tsconfig/            # общий base tsconfig
├── docs/                    # эта документация
├── .cursor/rules/           # краткие правила для Cursor AI
├── AGENTS.md                # карта для AI + людей
├── docker-compose.yml       # Postgres
├── eslint.config.mjs
├── .prettierrc
├── package.json
└── pnpm-workspace.yaml
```

Без Turborepo/Nx — обычные pnpm scripts в корне.

## Потоки данных

### Ingestion (фон)

1. Scheduler читает `ingestion_configs` (или дефолты из shared).
2. HTTP к Stoloto: `info-new` + `time-to-draw`.
3. Upsert в `game_states` (при ошибке запроса старые данные не затираются).
4. `LotteryCatalogService.ensureRowsForGames` — для новых имён игр создаются пустые `lottery_configs`.
5. `NotificationsService` сравнивает светофор → при необходимости эмитит `lottery:signal` (+ Android FCM для JWT).
6. В комнату `public` уходит `games:updated` (без тела).

### Публичный список лотерей

1. Клиент: `GET /api/lotteries` (опционально Bearer).
2. API берёт **готовые** записи из `lottery_configs` (`isReady` + полные обязательные поля).
3. Джойн снимка из `game_states` (суперприз, таймер, цена…).
4. Светофор: глобальные пороги каталога или персональные из `user_lottery_settings` при JWT.
5. Шансы: в каталоге `oddsDenominator`; на клиенте формат и шанс на бюджет ₽ (`oddsBudgetRub` / гости 1000) от `betCost`.

### Realtime

См. [socket.md](./socket.md). Клиент по `games:updated` рефетчит REST; по `lottery:signal` показывает тост (с учётом `source`).

## Backend-модули (`apps/api`)

| Модуль                 | Ответственность                                                  |
| ---------------------- | ---------------------------------------------------------------- |
| `HealthModule`         | `GET /api/health`                                                |
| `AuthModule`           | register / login / me, JWT, guards, roles                        |
| `UsersModule`          | пароль, `user_lottery_settings`, push tokens, админские операции |
| `LotteryCatalogModule` | таблица `lottery_configs`, сид, admin list/update, ready-каталог |
| `LotteriesModule`      | `GET /api/lotteries`                                             |
| `GamesModule`          | `game_states`, `GET /api/games`, live remaining                  |
| `IngestionModule`      | Stoloto-клиент, scheduler, config/run (super_admin)              |
| `NotificationsModule`  | public green + user yellow/green; FCM; тест push (super_admin)   |
| `RealtimeModule`       | Socket.io gateway, комнаты                                       |
| `AdminModule`          | HTTP `/api/admin/*`                                              |

## Контракты клиентов

| Канал     | Назначение                                        |
| --------- | ------------------------------------------------- |
| REST      | Данные, auth, профиль, админка, ingestion         |
| Socket.io | Только сигналы: `games:updated`, `lottery:signal` |

Не использовать сокет для CRUD или выдачи списков.

## Секреты и конфиг

Только через env (`apps/api/.env`, `apps/web/.env`, `apps/mobile/.env`). Примеры — `*.env.example`. Не коммитить секреты.
