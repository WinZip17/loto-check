# @loto/api — Лотерейный светофор

NestJS backend: TypeORM + PostgreSQL, JWT, Socket.io, Swagger, цикл ingestion Stoloto, каталог лотерей в БД, админ API.

Полная документация: [docs/](../../docs/README.md) · карта: [AGENTS.md](../../AGENTS.md) · API: [docs/api.md](../../docs/api.md).

## Запуск

1. PostgreSQL:

```bash
docker compose up -d postgres
```

Контейнер слушает **5433** на хосте (не 5432).

2. Env:

```bash
cp apps/api/.env.example apps/api/.env
```

3. Из корня монорепо:

```bash
pnpm install
pnpm build:shared
pnpm dev:api
```

- Health: `GET http://localhost:3000/api/health`
- Swagger: `http://localhost:3000/api/docs`

В `NODE_ENV=development` TypeORM `synchronize: true`.

При старте: сид `lottery_configs` из `@loto/shared` (если строк ещё нет) + пустые конфиги для всех `game_states`.

## Модули

Auth, Users, LotteryCatalog, Lotteries, Games, Ingestion, Notifications, Realtime, Admin, Health.

## Auth

- `POST /api/auth/register` — email ru-кластера (`.ru`, `.su`, `.рф`) + пароль ≥ 8; роль `user`; дефолтные `user_lottery_settings` по **готовому каталогу БД**
- `POST /api/auth/login`, `GET /api/auth/me`
- Роли: `user` < `admin` < `super_admin`
- JWT access-only (`JWT_EXPIRES_IN`, дефолт `7d`)

Назначить super_admin:

```bash
docker exec -it loto-check-postgres psql -U loto -d loto_check -c "UPDATE users SET role = 'super_admin' WHERE email = 'you@mail.ru';"
```

## Профиль

- `PUT /api/users/me/password`
- `GET|PUT /api/users/me/lottery-settings` — `lotteryCode` = stolotoName
- `GET|PUT /api/users/me/odds-budget` — бюджет «шанс на N ₽» (200…100000)
- `GET|PUT /api/users/me/push`, `PUT|DELETE .../device-tokens` — Android FCM

Клиенты (web/mobile) разлогинивают только при **401/403** на `/me` и защищённых запросах; обрыв сети сессию не сбрасывает — см. [docs/auth-roles.md](../../docs/auth-roles.md).

## Каталог и лотереи

- Runtime: таблица `lottery_configs` (`code` = `stolotoName`)
- `GET /api/lotteries` — готовые (`isReady` + полные поля); опциональный JWT → личные пороги; `oddsDenominator` (число N для «1:N»)
- `GET|PUT /api/admin/lotteries` — admin+; `isReady` только super_admin

См. [docs/domain-catalog.md](../../docs/domain-catalog.md).

## Games / ingestion

- Upsert `game_states` из Stoloto `info-new` + `time-to-draw`
- Live `remainingSeconds` в REST
- `GET|PUT /api/ingestion/config`, `POST /api/ingestion/run` — **super_admin**

## Socket.io

| Событие          | Куда                          | Когда                       |
| ---------------- | ----------------------------- | --------------------------- |
| `games:updated`  | `public`                      | после успешного ingestion   |
| `lottery:signal` | `public`, `source: "public"`  | green по глобальным порогам |
| `lottery:signal` | `user:{id}`, `source: "user"` | yellow/green по настройкам  |

Константы в `@loto/shared`. Подробнее: [docs/socket.md](../../docs/socket.md).
