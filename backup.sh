#!/usr/bin/env bash
#
# Бэкап БД FloraSclad в plain SQL + zip.
# Лежит в корне проекта: ~/FloraSclad/backup.sh
#
# Использование:
#   ./backup.sh                     # бэкап + zip + ротация
#   ./backup.sh --no-zip            # только .sql
#   ./backup.sh --keep 30           # хранить 30 последних (по умолчанию 14)
#   ./backup.sh --out /path         # другая папка (по умолчанию /mnt/disk/backup)
#   ./backup.sh -h                  # помощь
#
# Что делает:
#   1. pg_dump в plain SQL (--no-owner --no-privileges --clean --if-exists)
#   2. Сжимает в .zip (если установлен zip; иначе gzip как fallback)
#   3. Проверяет, что дамп не пустой и начинается с ожидаемых строк
#   4. Ротация: удаляет старые архивы сверх --keep
#
# Не применяет миграции, не трогает API, не пушит — только бэкап.

set -euo pipefail

# ---------- Константы ----------
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="docker-compose.prod.yml"
DEFAULT_BACKUP_DIR="/mnt/disk/backup"
DEFAULT_KEEP=14

# ---------- Аргументы ----------
DO_ZIP=true
KEEP="$DEFAULT_KEEP"
BACKUP_DIR="$DEFAULT_BACKUP_DIR"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --no-zip) DO_ZIP=false; shift ;;
    --keep)   KEEP="${2:-}"; shift 2 ;;
    --out)    BACKUP_DIR="${2:-}"; shift 2 ;;
    -h|--help)
      grep '^#' "$0" | sed 's/^# \?//'
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      echo "Use -h for help" >&2
      exit 1
      ;;
  esac
done

# ---------- Цветной вывод ----------
red()   { printf '\033[0;31m%s\033[0m\n' "$*" >&2; }
green() { printf '\033[0;32m%s\033[0m\n' "$*"; }
blue()  { printf '\033[0;34m%s\033[0m\n' "$*"; }

# ---------- Обработчик ошибок ----------
cleanup_and_fail() {
  red "❌ Бэкап прерван"
  [[ -n "${SQL_FILE:-}" && -f "$SQL_FILE" ]] && rm -f "$SQL_FILE"
  exit 1
}
trap cleanup_and_fail ERR

cd "$PROJECT_DIR"

# ============================================================
# 1. Проверка окружения
# ============================================================
[[ -f "$COMPOSE_FILE" ]] || { red "$COMPOSE_FILE не найден"; exit 1; }
docker compose -f "$COMPOSE_FILE" ps --quiet db >/dev/null 2>&1 \
  || { red "Контейнер db не запущен. Запустите: docker compose -f $COMPOSE_FILE up -d db"; exit 1; }

mkdir -p "$BACKUP_DIR"
[[ -w "$BACKUP_DIR" ]] || { red "Нет прав на запись в $BACKUP_DIR"; exit 1; }

# Проверим, есть ли zip
if [[ "$DO_ZIP" == "true" ]] && ! command -v zip >/dev/null 2>&1; then
  blue "⚠️  zip не установлен — использую gzip. Установить: sudo apt install zip"
  DO_ZIP="gzip"
fi

# ============================================================
# 2. Метаданные
# ============================================================
TIMESTAMP=$(date +%Y-%m-%d_%H-%M)
BASE_NAME="flora-$TIMESTAMP"
SQL_FILE="$BACKUP_DIR/$BASE_NAME.sql"

blue "▶ Бэкап БД flora → $SQL_FILE"

# ============================================================
# 3. pg_dump в plain SQL
# ============================================================
# --no-owner --no-privileges: не тащим роли/права (на новом хосте может не быть)
# --clean --if-exists: DROP перед CREATE, чтобы можно было восстановить
#   поверх существующей БД
# --no-acl: без ACL
# -E UTF8: кодировка
docker compose -f "$COMPOSE_FILE" exec -T db \
  pg_dump -U postgres -d flora \
    --no-owner --no-privileges --no-acl \
    --clean --if-exists \
    -E UTF8 \
  > "$SQL_FILE"

# ============================================================
# 4. Проверка валидности
# ============================================================
if [[ ! -s "$SQL_FILE" ]]; then
  red "❌ Дамп пустой: $SQL_FILE"
  rm -f "$SQL_FILE"
  exit 1
fi

# Проверим, что первые строки — ожидаемые признаки plain SQL от pg_dump
FIRST_LINES=$(head -20 "$SQL_FILE" | grep -c 'PostgreSQL database dump' || true)
if [[ "$FIRST_LINES" -eq 0 ]]; then
  red "❌ Файл не похож на pg_dump (нет заголовка 'PostgreSQL database dump')"
  blue "Первые 5 строк:"
  head -5 "$SQL_FILE" >&2
  rm -f "$SQL_FILE"
  exit 1
fi

# Проверим, что в дампе есть наши таблицы (бэкфилл, что это именно flora)
if ! grep -q 'CREATE TABLE public.users' "$SQL_FILE"; then
  red "❌ В дампе не найдена таблица public.users — возможно, дамп не от flora"
  rm -f "$SQL_FILE"
  exit 1
fi

SIZE=$(stat -c%s "$SQL_FILE")
green "✓ SQL: $(numfmt --to=iec "$SIZE") ($(grep -c 'INSERT INTO' "$SQL_FILE" || echo 0) INSERT-ов)"

# ============================================================
# 5. Сжатие
# ============================================================
if [[ "$DO_ZIP" == "true" ]]; then
  blue "▶ Сжатие в zip"
  ZIP_FILE="$BACKUP_DIR/$BASE_NAME.zip"

  # -j: без пути (кладёт flora-....sql в корень архива)
  # -9: максимальное сжатие
  # -q: тихо
  zip -9 -q -j "$ZIP_FILE" "$SQL_FILE"

  # Проверка, что zip читается и содержит наш .sql
  if ! unzip -t "$ZIP_FILE" >/dev/null 2>&1; then
    red "❌ zip повреждён: $ZIP_FILE"
    rm -f "$ZIP_FILE" "$SQL_FILE"
    exit 1
  fi

  ZIP_SIZE=$(stat -c%s "$ZIP_FILE")
  RATIO=$(awk -v s="$SIZE" -v z="$ZIP_SIZE" 'BEGIN { if (s>0) printf "%.0f", (1 - z/s) * 100; else print 0 }')
  green "✓ ZIP: $(numfmt --to=iec "$ZIP_SIZE") (сжатие ~${RATIO}%)"

  rm -f "$SQL_FILE"
  FINAL_FILE="$ZIP_FILE"
elif [[ "$DO_ZIP" == "gzip" ]]; then
  blue "▶ Сжатие в gzip (fallback)"
  gzip -9 "$SQL_FILE"
  FINAL_FILE="$SQL_FILE.gz"
  GZ_SIZE=$(stat -c%s "$FINAL_FILE")
  green "✓ GZ: $(numfmt --to=iec "$GZ_SIZE")"
else
  FINAL_FILE="$SQL_FILE"
fi

# ============================================================
# 6. Ротация
# ============================================================
blue "▶ Ротация (оставляем $KEEP последних)"

shopt -s nullglob
mapfile -t ALL_BACKUPS < <(
  ls -1t "$BACKUP_DIR"/flora-*.{zip,gz,sql} 2>/dev/null
)
shopt -u nullglob

if [[ ${#ALL_BACKUPS[@]} -gt "$KEEP" ]]; then
  TO_DELETE=("${ALL_BACKUPS[@]:$KEEP}")
  printf '  удаляю: %s\n' "${TO_DELETE[@]##*/}"
  rm -f "${TO_DELETE[@]}"
fi

REMAINING=$(ls -1 "$BACKUP_DIR"/flora-*.{zip,gz,sql} 2>/dev/null | wc -l || echo 0)
green "✓ в архиве $REMAINING бэкапов"

# ============================================================
# 7. Итог
# ============================================================
echo
green "════════════════════════════════════════"
green "  ✅ Бэкап готов"
green "════════════════════════════════════════"
echo "  файл:  $FINAL_FILE"
echo "  размер: $(stat -c%s "$FINAL_FILE" | numfmt --to=iec)"
echo "  всего в архиве: $REMAINING"
echo
echo "  Восстановить:"
echo "    unzip -p $FINAL_FILE | docker compose -f $COMPOSE_FILE exec -T db psql -U postgres -d flora"
echo "  (если .gz —"
echo "    gunzip -c $FINAL_FILE | docker compose -f $COMPOSE_FILE exec -T db psql -U postgres -d flora)"
echo