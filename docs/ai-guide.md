# Руководство для AI-агентов

Документ дополняет [`AGENTS.md`](../AGENTS.md). Цель: чтобы агент быстро находил правду и не повторял устаревшие решения.

## Порядок чтения

1. `AGENTS.md` — scope, этапы, запреты, краткая карта.
2. Этот файл — операционные правила.
3. Нужный файл из `docs/` по теме задачи (индекс: [README.md](./README.md)).
4. `.cursor/rules/*.mdc` — сжатые напоминания при работе в glob.
5. Код.

## Источник правды по лотереям

**Неверно:** «пороги и isReady только в `@loto/shared`».  
**Верно:** runtime — таблица `lottery_configs`; shared — сид при первом insert + формулы/валидация/socket/email/роли.

**Неверно:** внутренний code = `proshe-chem-dvazhdy-dva` / `rapido-start` в API.  
**Верно:** `code === stolotoName` (`dvazhdydva`, `rapido2`, …). Legacy мигрируется.

**Неверно:** web показывает готовые строки `oddsOne` / `oddsBudget` с API.  
**Верно:** API отдаёт `oddsDenominator` (число N); клиент форматирует 1 билет и считает шанс на бюджет ₽ (`oddsBudgetRub` или 1000 у гостя) от `betCost`.

**Неверно:** любой сбой `GET /api/auth/me` (сеть, таймаут) = logout и стирание JWT.  
**Верно:** logout только при **401/403**; web/mobile кэшируют профиль и оставляют сессию без сети (см. `docs/auth-roles.md`, `docs/mobile.md`).

## Scope-запреты (без явного запроса)

- iOS/APNs — **бэклог**; red по сокету, i18n en, Turborepo/Nx — тоже без запроса.
- Настройка суммы бюджета шансов только локально на фронте без поля в БД (есть `oddsBudgetRub`)
- Угадывание полей контракта Stoloto

## Как менять код

1. Крупное изменение — кратко план, уточнение вопросов, затем код.
2. Сообщения API/UI — русский; бренд «Лотерейный светофор».
3. Секреты — только env.
4. Socket — не для CRUD.
5. Админ-каталог: сохранение по одной лотерее с UI; бэк уже принимает `items[]`.
6. После правок shared — `pnpm build:shared`.
7. Коммиты — только если пользователь попросил.

## Где что лежит (шпаргалка)

| Задача           | Куда смотреть                                                                      |
| ---------------- | ---------------------------------------------------------------------------------- |
| Сид/каталог      | `lottery-catalog.service.ts`, `lottery-config.entity.ts`                           |
| Публичный список | `lotteries.service.ts`                                                             |
| Админ API        | `admin.controller.ts`                                                              |
| Админ UI         | `AdminLotteriesPage.tsx`, `AdminUsersPage.tsx`                                     |
| Шансы на сайте   | поля DTO, `LotteriesPage.tsx`, `oddsBudgetRub`                                     |
| Auth / сессия    | `authStore` (web/mobile), `docs/auth-roles.md` — logout только 401/403             |
| Mobile           | `docs/mobile.md`, офлайн: `app/offline.tsx`, таймаут 15 с в `api/client.ts`        |
| Сокеты           | `realtime.gateway.ts`, `notifications.service.ts`, `packages/shared/src/socket.ts` |

## Обновление документации

При смене контрактов, доменных правил или модулей агент **должен** обновить:

- соответствующий файл в `docs/`;
- краткие секции `AGENTS.md` и `.cursor/rules/` при расхождении;
- package README, если меняется способ запуска пакета.

Не оставлять в AGENTS утверждения «пороги только в shared» / старые internal codes как runtime-identity.
