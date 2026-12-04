# @loto/web — Лотерейный светофор

React + Vite + Mantine + Zustand + React Router + socket.io-client.

Импорты: алиас `@/`. Документация: [docs/web.md](../../docs/web.md), [docs/admin.md](../../docs/admin.md).

## Запуск

1. API доступен (`pnpm dev:api`), Postgres поднят.
2. Env: `cp apps/web/.env.example apps/web/.env` (`VITE_API_URL`).
3. Из корня: `pnpm install && pnpm build:shared && pnpm dev:web`

Сайт: http://localhost:5173

Возможности:

- Таблица лотерей: светофор, суперприз, цена, шансы (`oddsDenominator` + бюджет «на N ₽» от `betCost` / `oddsBudgetRub`), тикающий таймер, «На Столото»
- SEO: meta/OG/JSON-LD, robots.txt, sitemap, динамический title по страницам
- Сортировка; desktop-таблица / mobile compact list
- Деталь `/lotteries/:stolotoName` (сетка 2/3 колонки)
- Auth (email ru-кластера); профиль: пароль, пороги/уведомления, бюджет шанса
- Сессия: JWT + кэш профиля в `localStorage`; logout только при **401/403** (сеть не разлогинивает)
- Socket.io: рефетч; тосты (авторизованные игнорируют `source: public`); уведомления браузера для авторизованных
- Админка `/admin`: пользователи, каталог лотерей (редактирование **по одной строке**, иконки), ingestion (super_admin)
- Футер: ©, дисклеймер; Android — ссылка на `/apk/svetloto.apk`

Гости видят готовые лотереи без входа. Цвет строк у JWT — по личным порогам.
