# Деплой на VPS (демо)

Инструкция для **Windows → CentOS 9 Stream**, без обязательного GitHub.  
Стек: Docker Compose (`postgres`, `api`, `web`, `nginx` на 80/443) + Let's Encrypt.  
Домен: **svetloto.ru**.

Краткая карта: [AGENTS.md](../AGENTS.md). Локальная разработка: [development.md](./development.md).

---

## Идея потока

```text
Windows (код)
    │  scripts/pack-and-upload.bat
    ▼
VPS /opt/loto-check
    │  scripts/deploy.sh → build + up
    ▼
nginx :80/:443 → web + api (+ Socket.io)
postgres volume (данные сохраняются)
```

Секреты (`.env.production`) живут **только на VPS**, в архив не попадают.
---

## 0. Что нужно на Windows

1. [Git for Windows](https://git-scm.com/download/win) (bash + tar)
2. Компонент Windows **OpenSSH Client** (`ssh`, `scp`)
3. SSH-доступ к VPS (ключ или пароль): `ssh user@svetloto.ru`
4. Проект в git-репозитории **локально** (пушить на GitHub не обязательно).  
   В архив попадают tracked + untracked файлы, **кроме** игнорируемых `.gitignore`.

Проверка:

```bat
git --version
ssh -V
```

---

## 1. Первый раз на VPS (CentOS 9 Stream)

Подключитесь по SSH под пользователем с правами docker/sudo (часто `root`).

### 1.1. Docker

```bash
# Пример для CentOS Stream 9 — при расхождении смотрите актуальную доку Docker Engine (CentOS/RHEL)
sudo dnf -y install dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf -y install docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo systemctl enable --now docker
docker --version
docker compose version
```

### 1.2. Firewall (firewalld)

```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

Откройте 80/443 также в панели хостинга (security group), если есть.

### 1.3. Каталог проекта

```bash
sudo mkdir -p /opt/loto-check
# если работаете не под root — chown вашему пользователю
```

### 1.4. DNS

A-записи **svetloto.ru** и желательно **www.svetloto.ru** → IP VPS.  
Проверка: `ping svetloto.ru`.

---

## 2. Настройка загрузки с Windows

```bat
copy deploy\upload.config.example.bat deploy\upload.config.bat
notepad deploy\upload.config.bat
```

Пример:

```bat
set VPS_HOST=svetloto.ru
set VPS_USER=root
set VPS_PORT=22
set VPS_DIR=/opt/loto-check
```

Файл `upload.config.bat` в git/архив **не** попадает (см. `.gitignore`).

---

## 3. Первая заливка кода

Из корня проекта на Windows:

```bat
scripts\pack-and-upload.bat
```

Скрипт:

1. соберёт список файлов через `git ls-files -co --exclude-standard` (аналог учёта `.gitignore`), **пропуская пути, которых уже нет на диске** (удалённые, но ещё tracked);
2. упакует `tar.gz` **без** `.env.production`, `node_modules`, `dist`, `upload.config.*`;
3. зальёт на VPS и запустит `scripts/deploy.sh`.

Если Docker-образы ещё не собирались, первая сборка на VPS займёт несколько минут (сборка **на сервере**, как вы просили).

> Если `deploy.sh` упадёт из‑за отсутствия `.env.production` — это нормально на самом первом заходе. Переходите к шагу 4.

---

## 4. `.env.production` только на VPS

```bash
ssh root@svetloto.ru
cd /opt/loto-check
cp .env.production.example .env.production
nano .env.production
```

Обязательно задайте свои значения:

| Переменная            | Смысл                       |
| --------------------- | --------------------------- |
| `DATABASE_PASSWORD`   | Пароль Postgres             |
| `JWT_SECRET`          | Длинная случайная строка    |
| `CERTBOT_EMAIL`       | Email для Let's Encrypt     |
| `CERTBOT_DOMAIN`      | `svetloto.ru`               |
| `TYPEORM_SYNCHRONIZE` | `true` на демо (схема сама) |

`DATABASE_USER` / `DATABASE_NAME` — как в примере или свои (те же значения подхватят Postgres и API).

### FCM (Android push)

Не кладите service account JSON в `.env` — ключ там часто портится. На VPS:

```bash
mkdir -p secrets
# скопируйте файл из Firebase «Generate new private key» как:
# secrets/fcm-service-account.json
```

Compose монтирует его в `loto-api` (`FCM_SERVICE_ACCOUNT_FILE`). Без файла `docker compose up` для api упадёт на bind-mount — файл обязателен, если используете prod compose как в репо.

Повторный деплой:

```bash
bash scripts/deploy.sh
# или снова с Windows: scripts\pack-and-upload.bat
```

---

## 5. HTTPS (Let's Encrypt)

После успешного `deploy.sh` (сайт отвечает по HTTP):

```bash
cd /opt/loto-check
bash scripts/init-ssl.sh
```

Продление: `bash scripts/renew-ssl.sh` (можно cron раз в месяц).

---

## 6. Проверка

- http(s)://svetloto.ru
- /api/health , /api/docs

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production logs -f api
```

### Первый super_admin

1. Зарегистрируйтесь на сайте.
2. В Postgres:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T postgres \
  psql -U loto -d loto_check \
  -c "UPDATE users SET role = 'super_admin' WHERE email = 'you@mail.ru';"
```

---

## 7. Обычное обновление кода (без потери БД)

```bat
scripts\pack-and-upload.bat
```

Не делайте `docker compose ... down -v` без нужды (`-v` сотрёт БД).

---

## 8. Состав контейнеров

| Сервис     | Роль                               |
| ---------- | ---------------------------------- |
| `postgres` | БД, volume `loto_pgdata`           |
| `api`      | NestJS (образ через `pnpm deploy`) |
| `web`      | Статика Vite                       |
| `nginx`    | 80/443, `/api`, `/socket.io`, сайт |
| `certbot`  | Профиль для SSL                    |

---

## 9. Задел под GitHub Actions

Файл: [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) — когда появится GitHub.

---

## 10. Типовые проблемы

| Симптом                               | Что проверить                                                       |
| ------------------------------------- | ------------------------------------------------------------------- |
| `Cannot find module '@nestjs/common'` | Пересобрать api-образ (исправлено через `pnpm deploy` в Dockerfile) |
| `Bind ... 443 failed`                 | Кто занял порт: `docker ps`, `ss -tlnp \| grep 443`                 |
| `pack-and-upload` / git               | Корень репо; missing tracked files отфильтрованы                    |
| API Restarting                        | `docker logs loto-api --tail 80`                                    |
| Certbot fail                          | DNS A на VPS, порт 80 снаружи                                       |

---

## Файлы (шпаргалка)

| Путь                          | Назначение          |
| ----------------------------- | ------------------- |
| `docker-compose.prod.yml`     | Prod-стек           |
| `.env.production.example`     | Шаблон env          |
| `apps/api/Dockerfile`         | API (`pnpm deploy`) |
| `deploy/nginx/*.conf`         | HTTP / SSL          |
| `scripts/pack-and-upload.bat` | Windows → VPS       |
| `scripts/deploy.sh`           | Build/up            |
| `scripts/init-ssl.sh`         | Let's Encrypt       |
