# REST API

Базовый URL локально: `http://localhost:3000`.  
Префикс: `/api`.  
Swagger UI: `http://localhost:3000/api/docs` (title: «Лотерейный светофор»).

Ошибки и сообщения валидации — на русском.

Аутентификация: заголовок `Authorization: Bearer <accessToken>` (где указано JWT).

Роли: `user` < `admin` < `super_admin`.  
`@Roles(X)` означает «роль X или выше» (см. `RolesGuard`).

---

## Health

| Метод | Путь          | Auth | Описание |
| ----- | ------------- | ---- | -------- |
| GET   | `/api/health` | нет  | Liveness |

---

## Auth

| Метод | Путь                 | Auth | Описание             |
| ----- | -------------------- | ---- | -------------------- |
| POST  | `/api/auth/register` | нет  | Регистрация          |
| POST  | `/api/auth/login`    | нет  | Вход                 |
| GET   | `/api/auth/me`       | JWT  | Текущий пользователь |

**Register / login body:** `{ email, password }`.  
Email — ru-кластер; пароль ≥ 8 символов.  
Ответ: `{ accessToken, user: { id, email, role, isBlocked?, createdAt } }`.

При регистрации создаются дефолтные `user_lottery_settings` по готовому каталогу.

Заблокированный пользователь (`isBlocked`) не должен успешно пользоваться защищёнными операциями (проверка на login / JWT strategy — см. код auth).

---

## Профиль пользователя

| Метод  | Путь                             | Auth                  | Описание                                                                                              |
| ------ | -------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| PUT    | `/api/users/me/password`         | JWT                   | Смена пароля                                                                                          |
| GET    | `/api/users/me/lottery-settings` | JWT                   | Настройки по готовым лотереям                                                                         |
| PUT    | `/api/users/me/lottery-settings` | JWT                   | Сохранить все настройки разом                                                                         |
| GET    | `/api/users/me/odds-budget`      | JWT                   | Бюджет шанса (`oddsBudgetRub`)                                                                        |
| PUT    | `/api/users/me/odds-budget`      | JWT                   | Сохранить бюджет (200…100000)                                                                         |
| GET    | `/api/users/me/push`             | JWT                   | Статус нативных push (`pushEnabled`)                                                                  |
| PUT    | `/api/users/me/push`             | JWT                   | Вкл/выкл push (`{ pushEnabled }`)                                                                     |
| POST   | `/api/users/me/push/test`        | JWT + **super_admin** | Тестовый FCM себе; `{ sent, requestedAtMsk }`. При 0 устройств / без FCM — **400** с понятным текстом |
| PUT    | `/api/users/me/device-tokens`    | JWT                   | Зарегистрировать FCM token (`{ token, platform: "android" }`)                                         |
| DELETE | `/api/users/me/device-tokens`    | JWT                   | Удалить FCM token (`{ token }`)                                                                       |

**Password body:** `{ currentPassword, newPassword, newPasswordConfirm }`.

**Settings PUT body:**

```json
{
  "items": [
    {
      "lotteryCode": "dvazhdydva",
      "minThreshold": 300000,
      "desiredThreshold": 700000,
      "notifyYellow": false,
      "notifyGreen": true,
      "hiddenOnHome": false
    }
  ]
}
```

`lotteryCode` = stolotoName. Валидация порогов относительно `absoluteMinPrize` каталога.  
`hiddenOnHome` хранится на бэке; `GET /api/lotteries` **не** фильтрует по нему — скрытие только на web-клиенте.

---

## Лотереи (публичные)

| Метод | Путь             | Auth             | Описание                                 |
| ----- | ---------------- | ---------------- | ---------------------------------------- |
| GET   | `/api/lotteries` | опциональный JWT | Список **готовых** лотерей со светофором |

Ключевые поля ответа (элемент массива):

- `code`, `stolotoName` (равны), `name`, `stolotoGameUrl`
- `minThreshold`, `desiredThreshold` (личные при JWT)
- `isReady`, `superPrize`, `trafficLight`
- `status`, `drawAt`, `betCost`, `remainingSeconds` (живой), `jackpotGuaranteed`, `jackpots`, `fetchedAt`
- `oddsDenominator` — целое N ≥ 0 для «1:N» на 1 билет (`0` = динамический; бюджетный шанс считает клиент)

---

## Games

| Метод | Путь               | Auth | Описание                    |
| ----- | ------------------ | ---- | --------------------------- |
| GET   | `/api/games`       | нет* | Все снимки `game_states`    |
| GET   | `/api/games/:name` | нет* | Один снимок по Stoloto name |

\* Актуальные guards смотреть в `games.controller.ts` (публичные read на MVP).

`remainingSeconds` в ответе — живой.

---

## Обратная связь

Только JWT. Тема 1…120 символов, текст 10…4000; plain text, без HTML/Markdown.
Анти-спам: 1 сообщение / 30 сек и не больше 20 в сутки на пользователя.

| Метод | Путь                | Auth | Описание                     |
| ----- | ------------------- | ---- | ---------------------------- |
| POST  | `/api/feedback`     | JWT  | Отправить тему и текст       |
| GET   | `/api/feedback/me`  | JWT  | Свои последние 50 сообщений  |

### Админка

| Метод  | Путь                              | Роль        | Описание                                         |
| ------ | --------------------------------- | ----------- | ------------------------------------------------ |
| GET    | `/api/admin/feedback`             | admin+      | `filter=active\|archived\|all`, `sort=asc\|desc` |
| PATCH  | `/api/admin/feedback/:id/read`    | admin+      | Отметить прочитанным                             |
| PATCH  | `/api/admin/feedback/:id/archive` | admin+      | Архивировать (только прочитанное)                |
| DELETE | `/api/admin/feedback/:id`         | super_admin | Удалить безвозвратно                             |

## Ingestion (только super_admin)

| Метод | Путь                    | Auth              | Описание                       |
| ----- | ----------------------- | ----------------- | ------------------------------ |
| GET   | `/api/ingestion/config` | JWT + super_admin | Текущий конфиг                 |
| PUT   | `/api/ingestion/config` | JWT + super_admin | Обновить URL/интервалы/enabled |
| POST  | `/api/ingestion/run`    | JWT + super_admin | Ручной прогон; при отказе Stoloto — **502** с текстом (снимок не меняется), не 500 |

---

## Admin

Базовый путь: `/api/admin`. Минимум роль `admin`, отдельные методы — только `super_admin`.

### Пользователи

| Метод  | Путь                                    | Роль        | Описание                            |
| ------ | --------------------------------------- | ----------- | ----------------------------------- |
| GET    | `/api/admin/users`                      | admin+      | Список                              |
| PATCH  | `/api/admin/users/:id/block`            | admin+      | Блок/разблок **только** роли `user` |
| GET    | `/api/admin/users/:id/lottery-settings` | admin+      | Чужие настройки                     |
| PUT    | `/api/admin/users/:id/lottery-settings` | super_admin | Изменить чужие настройки            |
| PATCH  | `/api/admin/users/:id`                  | super_admin | email / role                        |
| DELETE | `/api/admin/users/:id`                  | super_admin | Удалить (не себя)                   |

### Каталог лотерей

| Метод | Путь                   | Роль   | Описание                                               |
| ----- | ---------------------- | ------ | ------------------------------------------------------ |
| GET   | `/api/admin/lotteries` | admin+ | Все игры (game_states ∪ configs) + редактируемые поля  |
| PUT   | `/api/admin/lotteries` | admin+ | Сохранить items[]; `isReady` меняет только super_admin |

**PUT body (можно один элемент):**

```json
{
  "items": [
    {
      "stolotoName": "rapido2",
      "name": "Рапидо Старт",
      "stolotoGameUrl": "https://www.stoloto.ru/rapido2/game",
      "oddsDenominator": 709000,
      "absoluteMinPrize": 350000,
      "minThreshold": 1500000,
      "desiredThreshold": 3000000,
      "isReady": true
    }
  ]
}
```

Поля Stoloto в GET (status, superPrize, betCost, …) — **read-only**, в PUT не пишутся.

Старый путь `/api/admin/lottery-links` **удалён**; использовать `/api/admin/lotteries`.

---

## OpenAPI

Актуальные схемы DTO — в Swagger. При расхождении документации и Swagger приоритет у кода контроллеров + этой страницы после синхронизации.
