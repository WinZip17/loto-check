# База данных

СУБД: PostgreSQL 16 (Docker Compose).  
Хост-порт: **5433** → контейнер 5432.  
БД / user / password по умолчанию: `loto_check` / `loto` / `loto`.

В `NODE_ENV=development` TypeORM `synchronize: true` — схема создаётся/обновляется из entity.  
Для production понадобятся миграции (пока не обязательный артефакт MVP).

## Сущности

### `users`

| Поле              | Описание                           |
| ----------------- | ---------------------------------- |
| `id`              | UUID                               |
| `email`           | unique, lower                      |
| `password_hash`   | bcrypt                             |
| `role`            | `user` \| `admin` \| `super_admin` |
| `is_blocked`      | boolean                            |
| `push_enabled`    | boolean, default false (FCM)       |
| `odds_budget_rub` | int, default 1000 (шанс на N ₽)    |
| `created_at`      | timestamptz                        |

### `user_device_tokens`

FCM registration tokens (Android). Удаляются при `push_enabled = false`.

| Поле       | Описание                 |
| ---------- | ------------------------ |
| `id`       | UUID                     |
| `user_id`  | UUID                     |
| `token`    | unique varchar(512)      |
| `platform` | `android` (ios — бэклог) |
| timestamps | created_at / updated_at  |

### `user_lottery_settings`

Персональные пороги, уведомления и видимость на главной.

| Поле                                 | Описание                    |
| ------------------------------------ | --------------------------- |
| PK                                   | (`user_id`, `lottery_code`) |
| `lottery_code`                       | = stolotoName               |
| `min_threshold`, `desired_threshold` | int                         |
| `notify_yellow`, `notify_green`      | boolean                     |
| `hidden_on_home`                     | boolean, default false      |
| `last_traffic_light`                 | для антиспама сигналов      |

### `feedback_messages`

Сообщения обратной связи (только от зарегистрированных пользователей).

| Поле          | Описание                                  |
| ------------- | ----------------------------------------- |
| `id`          | UUID                                      |
| `user_id`     | UUID → `users`, ON DELETE CASCADE         |
| `subject`     | varchar(120)                              |
| `body`        | text (10…4000, plain text)                |
| `read_at`     | timestamptz \| null — просмотрено админом |
| `archived_at` | timestamptz \| null                       |
| `created_at`  | timestamptz, индекс                       |

### `game_states`

Снимок Stoloto (ingestion).

| Поле                             | Описание              |
| -------------------------------- | --------------------- |
| `name`                           | PK, Stoloto game name |
| `status`                         | string \| null        |
| `super_prize`                    | numeric               |
| `bet_cost`                       | int                   |
| `draw_at`                        | timestamptz \| null   |
| `remaining_seconds`              | int \| null (снимок)  |
| `remaining_synced_at`            | timestamptz \| null   |
| `jackpot_guaranteed`, `jackpots` | …                     |
| `fetched_at`                     | время успешного fetch |

### `lottery_configs`

Каталог продукта. PK `stoloto_name`. См. [domain-catalog.md](./domain-catalog.md).

### `lottery_traffic_states`

Глобальный последний trafficLight по лотерее для public-сигналов.

### `ingestion_configs`

URL `info-new` / `time-to-draw`, интервалы, timeout, `enabled`, `gosloto_partner`.  
Ключ обычно один дефолтный ряд; если нет — используются константы из shared.

## Связи логические

```text
game_states.name ────────────┐
                             ├── lottery_configs.stoloto_name (= code)
user_lottery_settings.lottery_code ──┘
```

Публичный список = ready configs ⨝ game_states (left: лотерея может быть ready до первого fetch, тогда суперприз null).
