# Документация «Лотерейный светофор»

Техническое имя репозитория: `loto-check`. Пакеты: `@loto/*`.

Этот каталог — **подробный** источник знаний о продукте и коде.  
Краткая карта для агентов и быстрый вход: корневой [`AGENTS.md`](../AGENTS.md).  
Правила Cursor: [`.cursor/rules/`](../.cursor/rules/).

## Для людей

1. С нуля: [development.md](./development.md) → [product.md](./product.md)
2. Как устроена система: [architecture.md](./architecture.md)
3. Домен (каталог, светофор, шансы): [domain-catalog.md](./domain-catalog.md), [domain-traffic-light.md](./domain-traffic-light.md)
4. API / сокеты / БД: [api.md](./api.md), [socket.md](./socket.md), [database.md](./database.md)
5. Клиенты: [web.md](./web.md), [admin.md](./admin.md), [mobile.md](./mobile.md) (офлайн / сессия — также [auth-roles.md](./auth-roles.md))
6. Выкат на VPS: [deploy.md](./deploy.md)

## Для AI-агентов

Читать в таком порядке (пока задача не потребует иного):

1. [`AGENTS.md`](../AGENTS.md) — scope, запреты, этапы, краткая карта
2. [ai-guide.md](./ai-guide.md) — как пользоваться документацией и не ломать домен
3. Тематический файл из таблицы ниже под задачу
4. Код в `apps/*` / `packages/shared` — при расхождении с устаревшим чатом приоритет у **кода + этого каталога + AGENTS.md**

| Тема                                 | Файл                                                 |
| ------------------------------------ | ---------------------------------------------------- |
| Продукт, MVP, бэклог                 | [product.md](./product.md)                           |
| Архитектура монорепо                 | [architecture.md](./architecture.md)                 |
| Каталог лотерей, code, шансы, сид    | [domain-catalog.md](./domain-catalog.md)             |
| Светофор, пороги пользователя        | [domain-traffic-light.md](./domain-traffic-light.md) |
| REST API                             | [api.md](./api.md)                                   |
| Socket.io                            | [socket.md](./socket.md)                             |
| PostgreSQL / сущности                | [database.md](./database.md)                         |
| Auth и роли                          | [auth-roles.md](./auth-roles.md)                     |
| Ingestion Stoloto                    | [ingestion.md](./ingestion.md)                       |
| Web-клиент                           | [web.md](./web.md)                                   |
| Админка                              | [admin.md](./admin.md)                               |
| `@loto/shared`                       | [shared.md](./shared.md)                             |
| Локальная разработка                 | [development.md](./development.md)                   |
| Деплой Windows → VPS (Docker, HTTPS) | [deploy.md](./deploy.md)                             |
| Mobile (Expo)                        | [mobile.md](./mobile.md)                             |

## Иерархия правды

При конфликте источников:

1. Рабочий код в репозитории
2. `docs/` + `AGENTS.md` + `.cursor/rules/`
3. Сообщения в чате / устаревшие комментарии в PR

Публичное название продукта везде: **«Лотерейный светофор»** (не «loto-check» в UI/Swagger title/пользовательских текстах).
