# Ingestion (Stoloto)

## Назначение

Периодически забирать актуальные данные лотерей с Stoloto и писать в `game_states`, после чего триггерить уведомления и `games:updated`.

## Источники

| Источник       | Назначение                                                   |
| -------------- | ------------------------------------------------------------ |
| `info-new`     | Игры, суперпризы, статусы, цена билета, draw date и т.д.     |
| `time-to-draw` | Секунды до тиража → `remainingSeconds` + `remainingSyncedAt` |

URL и интервалы: таблица `ingestion_configs` или `DEFAULT_INGESTION_CONFIG` в `@loto/shared`.

## HTTP-заголовки (QRATOR)

Stoloto отдаёт **403** на «голые» запросы (без fingerprint веб/приложения). В `stoloto.client.ts` шлём:

- `Accept`, `User-Agent`, `X-Requested-With`, `Referer`, `device-type`, `device-platform`
- **`gosloto-partner`** — критично для локального/домашнего IP. Приоритет: **`ingestion_configs.gosloto_partner`** (админка `/admin/ingestion`) → `STOLOTO_GOSLOTO_PARTNER` → дефолт `@loto/shared`
- опционально `gosloto-token` (`STOLOTO_GOSLOTO_TOKEN`) — для публичных `info-new` / `time-to-draw` не нужен

403 из‑за IP/ASN (VPS) этим не лечится — нужен другой egress IP.

## Поведение цикла

1. Если `enabled=false` — scheduler пропускает.
2. Запрос обоих URL (timeout из конфига).
3. При ошибке сети/парсинга — **не** затирать предыдущий успешный снимок игры.
4. Upsert по `name`.
5. Каталог: ensure empty configs for new names.
6. Notifications analyze.
7. Emit `games:updated`.

Ручной запуск: `POST /api/ingestion/run` (super_admin).  
UI: `/admin/ingestion` (только super_admin).

## Сопоставление MVP

Исторически зафиксировано:

| Название              | Stoloto `name`   |
| --------------------- | ---------------- |
| Остатки сладки        | `ostatki-sladki` |
| Проще, чем дважды два | `dvazhdydva`     |
| Рапидо Старт          | `rapido2`        |

Неизвестный контракт ответа Stoloto — **уточнять у человека**, не угадывать поля.

## Код

- `apps/api/src/ingestion/stoloto.client.ts`
- `ingestion.service.ts`, `ingestion.scheduler.ts`
- `ingestion-config.service.ts` / entity
