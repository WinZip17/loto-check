#!/usr/bin/env bash
# Упаковка (файлы как у git / .gitignore) + scp + remote deploy.sh
# Запуск с Windows: scripts/pack-and-upload.bat
# Или из Git Bash: ./scripts/pack-and-upload.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

CONFIG_BAT="$ROOT/deploy/upload.config.bat"
CONFIG_SH="$ROOT/deploy/upload.config.sh"

if [[ -f "$CONFIG_SH" ]]; then
  # shellcheck disable=SC1090
  source "$CONFIG_SH"
elif [[ -f "$CONFIG_BAT" ]]; then
  # Парсим set KEY=VALUE из .bat
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ "$line" =~ ^[Ss][Ee][Tt][[:space:]]+([A-Za-z0-9_]+)=(.*)$ ]] || continue
    export "${BASH_REMATCH[1]}=${BASH_REMATCH[2]}"
  done < "$CONFIG_BAT"
else
  echo "[ОШИБКА] Создайте deploy/upload.config.bat из upload.config.example.bat"
  exit 1
fi

: "${VPS_HOST:?}"
: "${VPS_USER:?}"
: "${VPS_DIR:?}"
VPS_PORT="${VPS_PORT:-22}"

command -v git >/dev/null || { echo "Нужен git"; exit 1; }
command -v ssh >/dev/null || { echo "Нужен ssh (OpenSSH)"; exit 1; }
command -v scp >/dev/null || { echo "Нужен scp"; exit 1; }
command -v tar >/dev/null || { echo "Нужен tar"; exit 1; }

ARCHIVE="${TMPDIR:-/tmp}/loto-check-deploy.tgz"
FILELIST="${TMPDIR:-/tmp}/loto-check-files.txt"

# Windows TEMP
if [[ -n "${TEMP:-}" ]]; then
  ARCHIVE="$(cygpath -u "$TEMP" 2>/dev/null || echo "$TEMP")/loto-check-deploy.tgz"
  FILELIST="$(cygpath -u "$TEMP" 2>/dev/null || echo "$TEMP")/loto-check-files.txt"
fi

echo "[1/4] Список файлов (git ls-files, без ignored; только существующие на диске)..."
# -c включает tracked, даже если файл уже удалён с диска и удаление не закоммичено —
# такие пути отфильтровываем, иначе tar падает с Cannot stat.
: > "$FILELIST"
while IFS= read -r f || [[ -n "$f" ]]; do
  f="${f%$'\r'}"
  [[ -z "$f" ]] && continue
  if [[ -e "$f" || -L "$f" ]]; then
    printf '%s\n' "$f" >> "$FILELIST"
  fi
done < <(git ls-files -co --exclude-standard)

if [[ ! -s "$FILELIST" ]]; then
  echo "[ОШИБКА] Список файлов пуст"
  exit 1
fi

echo "[2/4] Упаковка $ARCHIVE ..."
tar -czf "$ARCHIVE" \
  --exclude='.git' \
  --exclude='deploy/upload.config.bat' \
  --exclude='deploy/upload.config.sh' \
  --exclude='.env.production' \
  --exclude='*.deploy.tgz' \
  -T "$FILELIST"

echo "[3/4] Загрузка на ${VPS_USER}@${VPS_HOST}:${VPS_DIR} ..."
ssh -p "$VPS_PORT" "${VPS_USER}@${VPS_HOST}" \
  "mkdir -p '${VPS_DIR}' '${VPS_DIR}/deploy/certbot/www' '${VPS_DIR}/deploy/certbot/conf'"

# Не затирать .env.production на сервере при распаковке — архив его не содержит
scp -P "$VPS_PORT" "$ARCHIVE" "${VPS_USER}@${VPS_HOST}:${VPS_DIR}/loto-check-deploy.tgz"

echo "[4/4] Распаковка и deploy.sh ..."
ssh -p "$VPS_PORT" "${VPS_USER}@${VPS_HOST}" bash -s <<EOF
set -euo pipefail
cd '${VPS_DIR}'
tar -xzf loto-check-deploy.tgz
rm -f loto-check-deploy.tgz
chmod +x scripts/*.sh
bash scripts/deploy.sh
EOF

rm -f "$ARCHIVE" "$FILELIST"
echo
echo "Готово."
echo "Первый SSL: ssh -p ${VPS_PORT} ${VPS_USER}@${VPS_HOST} \"cd ${VPS_DIR} && bash scripts/init-ssl.sh\""
