# Домен: каталог лотерей, code, шансы

## Источник правды (важно)

| Что                                                                           | Где живёт                             |
| ----------------------------------------------------------------------------- | ------------------------------------- |
| **Runtime-каталог** готовых и черновых лотерей                                | PostgreSQL, таблица `lottery_configs` |
| **Сид при первом запуске** + формулы комбинаций для первичного расчёта шансов | `@loto/shared` → `LOTTERIES`          |
| Снимки суперприза / тиража                                                    | `game_states` (ingestion)             |
| Персональные пороги / notify / `hiddenOnHome`                                 | `user_lottery_settings`               |

После того как строка появилась в `lottery_configs`, изменения названия, URL, порогов, шансов и `isReady` делаются через **админку / API**, а не через правку `LOTTERIES` (кроме обновления сида для **новых** инсталляций).

## Идентификатор: `code` === `stolotoName`

Внутренний код лотереи в API и на клиентах — это **`stolotoName`** (имя игры в Stoloto / `game_states.name`).

Примеры: `ostatki-sladki`, `dvazhdydva`, `rapido2`.

### Legacy-коды

В ранних версиях в shared и `user_lottery_settings` использовались отдельные коды:

| Legacy `LotteryCode`      | Актуальный code (= stolotoName) |
| ------------------------- | ------------------------------- |
| `ostatki-sladki`          | `ostatki-sladki`                |
| `proshe-chem-dvazhdy-dva` | `dvazhdydva`                    |
| `rapido-start`            | `rapido2`                       |

При старте API `UsersService` мигрирует старые `lottery_code` → stolotoName. Enum `LotteryCode` в shared сохранён для сида/совместимости, но **публичный** identity готовой лотереи — stolotoName.

## Таблица `lottery_configs`

PK: `stoloto_name`.

| Поле                 | Тип            | Описание                                                   |
| -------------------- | -------------- | ---------------------------------------------------------- |
| `stoloto_name`       | string         | code / имя Stoloto                                         |
| `name`               | string \| null | Отображаемое название                                      |
| `stoloto_game_url`   | string \| null | Ссылка «На Столото»                                        |
| `odds_denominator`   | bigint \| null | Знаменатель шанса на 1 билет (N в «1:N»)                   |
| `odds_hint_lines`    | jsonb \| null  | Пояснение шансов `[{ label, odds }]` для иконки (i); опционально |
| `absolute_min_prize` | int \| null    | Пол: пользовательский min не ниже                          |
| `min_threshold`      | int \| null    | Дефолт «мин» для гостей / новых настроек                   |
| `desired_threshold`  | int \| null    | Дефолт «желаемый»                                          |
| `is_ready`           | boolean        | Показывать в публичном `/api/lotteries` (если поля полные) |

Сущность: `apps/api/src/lotteries/lottery-config.entity.ts`.  
Сервис: `LotteryCatalogService`.

## Сид из shared

При `onModuleInit`:

1. `ensureSeedFromShared` — для каждой записи `LOTTERIES`, если строки с таким `stolotoName` ещё нет:
   - копирует name, URL, пороги, `isReady`;
   - пишет `oddsDenominator` = `getSuperPrizeOddsDenominator(lottery)`.
2. `backfillOddsDenominatorFromShared` — если у известной лотереи знаменатель пуст, подставляет из shared.
3. `ensureRowsForGames` — для каждого `game_states.name` без конфига создаёт **пустую** строку (`isReady=false`, поля null).

Повторный запуск **не** перезаписывает уже существующие конфиги из shared.

## Что значит «готовая» лотерея

Попадает в `GET /api/lotteries` и в дефолтные настройки пользователя, если:

- `isReady === true`, **и**
- заполнены: name, stolotoGameUrl, oddsDenominator (≥ 0; **0** = динамический шанс), absoluteMinPrize, minThreshold, desiredThreshold;
- пороги проходят `validateUserLotteryThresholds` (min ≥ absMin, min < desired).

Иначе даже с `isReady=true` лотерея в публичный список не попадёт (защита от битых данных).

## Шансы

### Принцип

- В каталоге (`lottery_configs.odds_denominator`) хранится **целое число N** — знаменатель шанса на 1 билет («1 к N», напр. `709000`).
- **`N = 0`** — особый случай: шанс динамический (известен только во время розыгрыша); на сайте в колонках шанса показывается «—» с поясняющим тултипом.
- На сайте при N > 0:
  - колонка «шанс 1 билет» = `formatOddsRatio(N)` → `1:709k`;
  - колонка «шанс на N ₽» = при N > betCost: `formatOddsRatio(N_base * betCost / N_budget)`, иначе шанс как за 1 билет.
- Бюджет по умолчанию **1000 ₽** (`ODDS_BUDGET_RUB`); у JWT — `users.odds_budget_rub` (200…100000).
- Админ не вводит готовые строки `1:…k` для главного знаменателя.
- Опционально **`oddsHintLines`**: до 8 строк `{ label, odds }` (каждое поле ≤ 64 символов) — тултип/диалог у «Шанс 1 билет» на web и mobile. Не влияет на `isReady`. При `oddsDenominator === 0` иконка не показывается. Бюджетный шанс без этого списка.

### Сид

При первом insert из `LOTTERIES` в `odds_denominator` пишется `getSuperPrizeOddsDenominator(lottery)` (Π C(n,k)).

## Расширение каталога

1. Ingestion подтягивает все игры из Stoloto `info-new` в `game_states`.
2. Для новых имён появляются черновики в `lottery_configs`.
3. Админ (или супер-админ) заполняет поля; супер-админ ставит `isReady`.
4. Лотерея появляется на сайте.

Не требуется менять код, чтобы добавить четвёртую готовую лотерею — только данные в БД (плюс при желании обновить сид в shared для свежих инсталляций).

## Права редактирования каталога

Подробнее: [admin.md](./admin.md), [auth-roles.md](./auth-roles.md).

| Роль          | Может                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `admin`       | Редактировать все поля **кроме** `isReady`. Нельзя оставлять пустыми обязательные поля у уже `isReady=true`. |
| `super_admin` | Всё, включая `isReady`.                                                                                      |

Сохранение с клиента: **по одной лотерее** (`PUT /api/admin/lotteries` с массивом из одного элемента) — см. UI админки.

## Связь с профилем пользователя

- `user_lottery_settings.lottery_code` хранит code (= stolotoName).
- Дефолты при регистрации / ensure — из готового каталога БД (`absoluteMin`, min, desired).
- Уведомления по умолчанию: yellow выкл, green вкл (`DEFAULT_NOTIFY_*` в shared).
