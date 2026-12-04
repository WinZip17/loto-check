# Локальная разработка

## Требования

- Node.js ≥ 20
- pnpm 12 (`corepack enable`)
- Docker (PostgreSQL)

## Первичная установка

```bash
pnpm install
pnpm build:shared
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d postgres
```

Postgres: хост `localhost`, порт **5433**, БД `loto_check`, user/password `loto`/`loto`.

## Запуск

```bash
pnpm build:shared   # после правок packages/shared
pnpm dev:api        # http://localhost:3000  — /api/health, /api/docs
pnpm dev:web        # http://localhost:5173
```

Mobile: `pnpm dev:mobile` → Expo Go (`docs/mobile.md`). Env: `apps/mobile/.env` → `EXPO_PUBLIC_API_URL`.  
APK: EAS или локальный Gradle на Windows (`CMAKE_OBJECT_PATH_MAX` через `plugins/withCmakeObjectPathMax.js`) — [mobile.md](./mobile.md#сборка-apk-установка-на-устройство).

## Скрипты корня

| Команда                                   | Описание                   |
| ----------------------------------------- | -------------------------- |
| `pnpm build:shared`                       | Сборка shared              |
| `pnpm build`                              | Сборка пакетов             |
| `pnpm dev:api` / `dev:web` / `dev:mobile` | Watch/dev                  |
| `pnpm lint`                               | ESLint (+ prettier plugin) |
| `pnpm format` / `format:check`            | Prettier                   |
| `pnpm typecheck`                          | Typecheck workspace        |

## Env API (основные)

См. `apps/api/.env.example`:

- `PORT` (3000)
- `DATABASE_HOST`, `DATABASE_PORT` (5433), `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`
- `JWT_SECRET`, `JWT_EXPIRES_IN`

## Env Web

- `VITE_API_URL=http://localhost:3000`

## Первый вход admin

1. Зарегистрировать пользователя на сайте.
2. Выдать роль через SQL (см. [auth-roles.md](./auth-roles.md)).
3. Перелогиниться.

При старте API создаётся/сидится `lottery_configs`; нужны хотя бы один успешный ingestion (scheduler или ручной run), чтобы в admin видеть живые поля Stoloto.

## Качество кода

- Prettier + ESLint flat в корне.
- Не коммитить `.env` с секретами.
- Сообщения UI/API — русский.
