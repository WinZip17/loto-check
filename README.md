# Лотерейный светофор

Монорепозиторий сервиса статистики и уведомлений по лотереям РФ  
(техническое имя репозитория: `loto-check`).

## Документация

| Для кого                     | Куда                               |
| ---------------------------- | ---------------------------------- |
| Быстрый старт (эта страница) | ниже                               |
| Карта проекта / AI           | [AGENTS.md](./AGENTS.md)           |
| Подробно (люди и AI)         | **[docs/](./docs/README.md)**      |
| Правила Cursor               | [.cursor/rules/](./.cursor/rules/) |

## Структура

```text
apps/api       — NestJS backend (@loto/api)
apps/web       — React + Mantine сайт (@loto/web)
apps/mobile    — Expo MVP, Android FCM (@loto/mobile)
packages/shared — сид, хелперы, контракты (@loto/shared)
docs/          — полная документация
```

## Требования

- Node.js >= 20
- pnpm 12 (`corepack enable`)
- Docker (локальный PostgreSQL)

## Установка

```bash
pnpm install
pnpm build:shared
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d postgres
```

Postgres в Docker слушает **5433** на хосте (см. `docker-compose.yml`).

## Скрипты (корень)

| Команда                        | Описание                         |
| ------------------------------ | -------------------------------- |
| `pnpm build:shared`            | Сборка `@loto/shared`            |
| `pnpm build`                   | Сборка всех пакетов              |
| `pnpm dev:api`                 | NestJS API (watch)               |
| `pnpm dev:web`                 | Web Vite (http://localhost:5173) |
| `pnpm dev:mobile`              | Expo mobile                      |
| `pnpm lint`                    | ESLint                           |
| `pnpm format` / `format:check` | Prettier                         |
| `pnpm typecheck`               | Typecheck                        |

## Быстрый старт

```bash
pnpm build:shared
pnpm dev:api   # http://localhost:3000 — /api/health, /api/docs
pnpm dev:web   # http://localhost:5173
```

Mobile: [docs/mobile.md](./docs/mobile.md), [apps/mobile/README.md](./apps/mobile/README.md).  
Подробнее: [docs/development.md](./docs/development.md).  
Деплой на VPS (Docker, HTTPS, перенос с Windows): [docs/deploy.md](./docs/deploy.md).

## Что умеет сейчас

- Каталог лотерей в БД (сид из shared → дальше админка); публичный список = `isReady`
- Таблица: светофор, суперприз, шансы (`oddsDenominator` → формат на клиенте), живой таймер, ссылка Stoloto
- Auth (email ru-кластера), профиль: пароль, персональные пороги/уведомления, бюджет «шанс на N ₽»
- Клиенты **не** разлогинивают при обрыве сети: logout только на **401/403**; кэш профиля на web/mobile
- Socket.io: `games:updated`; green (гости) / yellow+green (пользователь)
- Админка: пользователи, каталог (редактирование по одной строке), ingestion (super_admin)
- Ingestion Stoloto (`info-new` + `time-to-draw`)
- Mobile: Expo MVP — список/auth/профиль/тосты/тема; офлайн-экран + кэш; Android FCM в native APK. iOS/APNs — бэклог.

Пакеты: [apps/api/README.md](./apps/api/README.md), [apps/web/README.md](./apps/web/README.md), [apps/mobile/README.md](./apps/mobile/README.md), [packages/shared/README.md](./packages/shared/README.md).
