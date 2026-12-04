#!/usr/bin/env bash
# Деплой на VPS: postgres + api + web + nginx (80/443).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env.production ]]; then
  echo "Нет файла .env.production"
  echo "Скопируйте: cp .env.production.example .env.production && nano .env.production"
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env.production
set +a

COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)

mkdir -p deploy/certbot/www deploy/certbot/conf deploy/nginx

SSL_LIVE="deploy/certbot/conf/live/${CERTBOT_DOMAIN:-svetloto.ru}/fullchain.pem"
if [[ -f "$SSL_LIVE" ]]; then
  cp -f deploy/nginx/svetloto.ssl.conf deploy/nginx/active.conf
  echo "Nginx: SSL-конфиг"
else
  cp -f deploy/nginx/svetloto.http.conf deploy/nginx/active.conf
  echo "Nginx: HTTP (после up → bash scripts/init-ssl.sh)"
fi

echo "Сборка и запуск..."
"${COMPOSE[@]}" build
"${COMPOSE[@]}" up -d

echo "Готово:"
"${COMPOSE[@]}" ps
echo
echo "Проверка API: docker compose -f docker-compose.prod.yml --env-file .env.production exec -T api node -e \"fetch('http://127.0.0.1:3000/api/health').then(r=>r.text()).then(console.log).catch(console.error)\""
echo "Сайт (HTTP): http://${CERTBOT_DOMAIN:-svetloto.ru}"
echo "SSL: bash scripts/init-ssl.sh"
