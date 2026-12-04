# Auth и роли

## Модель

- Регистрация / логин: email + пароль.
- Токен: **JWT access-only** (без refresh). Срок: `JWT_EXPIRES_IN` (дефолт `7d`).
- Секрет: `JWT_SECRET` (обязателен в env).

## Клиенты (web / mobile)

|             | Web                                                                                  | Mobile                                             |
| ----------- | ------------------------------------------------------------------------------------ | -------------------------------------------------- |
| JWT         | `localStorage` (`loto.accessToken`)                                                  | SecureStore (`loto.accessToken`)                   |
| Кэш профиля | `localStorage` (`loto.user.cache`)                                                   | AsyncStorage (`loto.user.cache`)                   |
| Hydrate     | `GET /api/auth/me` при старте                                                        | то же                                              |
| Logout      | только **401/403** с API; сеть / таймаут / 5xx **не** стирают сессию                 | то же                                              |
| UI без сети | меню «залогинен» по наличию token; профиль/админка — сообщение, не редирект на login | экран `/offline`, баннер на списке при кэше данных |

Bearer на API-клиенте в обоих клиентах.

## Email

Допустимы домены ru-кластера: `.ru`, `.su`, `.рф`  
(функция `isRuClusterEmail` в `@loto/shared` + class-validator на API).

## Роли

| Роль          | Возможности (сжато)                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `user`        | Профиль, свои настройки, публичные лотереи, сокет user-room                                                                       |
| `admin`       | Всё user + админка пользователей (блок user), просмотр/редактирование каталога **без** `isReady`, просмотр чужих lottery-settings |
| `super_admin` | Всё admin + смена ролей/email, удаление пользователей, правка чужих settings, `isReady` каталога, ingestion config/run            |

Иерархия в `RolesGuard`: более высокая роль проходит проверку на меньшую.

## Блокировка

`users.is_blocked`. Admin может блокировать только пользователей с ролью `user` (не admin/super_admin).  
Заблокированный не должен получать рабочие сессии.

## Назначение первой роли super_admin

Локально через psql:

```bash
docker exec -it loto-check-postgres psql -U loto -d loto_check -c "UPDATE users SET role = 'super_admin' WHERE email = 'you@mail.ru';"
```

## Guards (Nest)

- `JwtAuthGuard` — обязательный JWT
- `OptionalJwtAuthGuard` — JWT если есть (лотереи)
- `RolesGuard` + `@Roles(...)` — проверка роли
- `@CurrentUser()` — сущность User из request
