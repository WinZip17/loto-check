#!/usr/bin/env bash
# Первичное получение Let's Encrypt сертификата (CentOS / любой Linux с Docker).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -f .env.production ]]; then
  echo "Нет .env.production"
  exit 1
fi

# shellcheck disable=SC1091
set -a
source .env.production
set +a

DOMAIN="${CERTBOT_DOMAIN:-svetloto.ru}"
EMAIL="${CERTBOT_EMAIL:?Укажите CERTBOT_EMAIL в .env.production}"

COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)

mkdir -p deploy/certbot/www deploy/certbot/conf
cp -f deploy/nginx/svetloto.http.conf deploy/nginx/active.conf
"${COMPOSE[@]}" up -d nginx

echo "Запрос сертификата для ${DOMAIN} (и www.${DOMAIN})..."
"${COMPOSE[@]}" run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d "$DOMAIN" -d "www.$DOMAIN" \
  --email "$EMAIL" \
  --agree-tos \
  --no-eff-email \
  --non-interactive

cp -f deploy/nginx/svetloto.ssl.conf deploy/nginx/active.conf
"${COMPOSE[@]}" up -d nginx
"${COMPOSE[@]}" exec -T nginx nginx -s reload || "${COMPOSE[@]}" restart nginx

echo "SSL готов: https://${DOMAIN}"
echo "Обновление сертификата (раз в месяц): scripts/renew-ssl.sh"
