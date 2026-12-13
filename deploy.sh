#!/usr/bin/env bash
#
# Деплой FloraSclad на сервере.
# Использование: ./scripts/deploy.sh [--skip-backup] [--skip-install]
#
# Что делает:
#   1. Бэкап БД в /mnt/disk/backup/flora-YYYY-MM-DD_HH-MM.dump
#   2. Ротация бэкапов (оставляет 14 последних)
#   3. git pull origin main
#   4. npm ci (если менялся package-lock.json)
#   5. Сборка shared + web
#   6. Права на dist для nginx
#   7. Пересборка и перезапуск api
#   8. Проверка health + логи при ошибке

set -euo pipefail

# ---------- Константы ----------
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="/mnt/disk/backup"
COMPOSE_FILE="docker-compose.prod.yml"
KEEP_BACKUPS=14
HEALTH_URL="http://localhost:3000/api/health"

SKIP_BACKUP=false
SKIP_INSTALL=false
for arg in "$@"; do
  case "$arg" in
    --skip-backup) SKIP_BACKUP=true ;;
    --skip-install) SKIP_INSTALL=true ;;
    -h|--help)
      grep '^#' "$0" | sed 's/^# \?//'
      exit 0
      ;;
    *)
      echo "Unknown argument: $arg" >&2
      exit 1
      ;;
  esac
done

# ---------- Цветной вывод ----------
red()   { printf '\033[0;31m%s\033[0m\n' "$*"; }
green() { printf '\033[0;32m%s\033[0m\n' "$*"; }
blue()  { printf '\033[0;34m%s\033[0m\n' "$*"; }
step()  { blue "▶ $*"; }

# ---------- Обработчик ошибок ----------
on_error() {
  red "❌ Deploy failed at line $1"
  red "Последние 50 строк логов api:"
  docker compose -f "$COMPOSE_FILE" logs --tail=50 api || true
  exit 1
}
trap 'on_error $LINENO' ERR

cd "$PROJECT_DIR"

# ============================================================
# 1. Проверка окружения
# ============================================================
step "Проверка окружения"
command -v docker >/dev/null 2>&1 || { red "docker не установлен"; exit 1; }
command -v git    >/dev/null 2>&1 || { red "git не установлен"; exit 1; }
command -v npm    >/dev/null 2>&1 || { red "npm не установлен"; exit 1; }

[[ -f "$COMPOSE_FILE" ]] || { red "$COMPOSE_FILE не найден"; exit 1; }
[[ -f .env ]]           || { red ".env не найден (нужен для docker compose)"; exit 1; }

docker compose -f "$COMPOSE_FILE" ps --quiet db >/dev/null 2>&1 \
  || { red "Контейнер db не запущен"; exit 1; }

green "✓ окружение готово"

# ============================================================
# 2. Бэкап БД
# ============================================================
if [[ "$SKIP_BACKUP" == "true" ]]; then
  blue "⏭  Бэкап пропущен (--skip-backup)"
else
  step "Бэкап БД"
  mkdir -p "$BACKUP_DIR"

  BACKUP_FILE="$BACKUP_DIR/flora-$(date +%Y-%m-%d_%H-%M).dump"

  docker compose -f "$COMPOSE_FILE" exec -T db \
    pg_dump -U postgres -d flora -Fc > "$BACKUP_FILE"

  # Проверка, что дамп не пустой и читается
  if [[ ! -s "$BACKUP_FILE" ]]; then
    red "❌ Бэкап пустой: $BACKUP_FILE"
    exit 1
  fi

  SIZE=$(stat -c%s "$BACKUP_FILE")
  if [[ "$SIZE" -lt 1024 ]]; then
    red "❌ Бэкап подозрительно маленький ($SIZE байт): $BACKUP_FILE"
    exit 1
  fi

  # Проверка целостности архива
  if ! pg_restore --list "$BACKUP_FILE" >/dev/null 2>&1; then
    red "❌ Бэкап повреждён: $BACKUP_FILE"
    exit 1
  fi

  green "✓ бэкап: $BACKUP_FILE ($(numfmt --to=iec "$SIZE"))"

  # Ротация
  step "Ротация бэкапов (оставляем $KEEP_BACKUPS последних)"
  mapfile -t OLD < <(
    ls -1t "$BACKUP_DIR"/flora-*.dump 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1))
  )
  if [[ ${#OLD[@]} -gt 0 ]]; then
    printf '  удаляю: %s\n' "${OLD[@]##*/}"
    rm -f "${OLD[@]}"
  fi
  green "✓ в архиве $(ls -1 "$BACKUP_DIR"/flora-*.dump 2>/dev/null | wc -l) бэкапов"
fi

# ============================================================
# 3. Забрать изменения
# ============================================================
step "git pull origin dev"
BEFORE_SHA=$(git rev-parse HEAD)
git pull origin dev
AFTER_SHA=$(git rev-parse HEAD)

if [[ "$BEFORE_SHA" == "$AFTER_SHA" ]]; then
  blue "⏭  изменений нет, но пересобираем принудительно"
fi

# ============================================================
# 4. npm ci (только если менялся lockfile или первые шаги)
# ============================================================
if [[ "$SKIP_INSTALL" == "true" ]]; then
  blue "⏭  npm ci пропущен (--skip-install)"
else
  if [[ "$BEFORE_SHA" != "$AFTER_SHA" ]] && \
     git diff --name-only "$BEFORE_SHA" "$AFTER_SHA" | grep -q 'package-lock.json'; then
    step "npm ci (изменился package-lock.json)"
    npm ci
    green "✓ зависимости установлены"
  else
    blue "⏭  package-lock.json не менялся — npm ci пропущен"
  fi
fi

# ============================================================
# 5. Сборка
# ============================================================
step "Сборка @flora/shared"
npm run build -w @flora/shared
green "✓ shared собран"

step "Сборка web"
npm run build -w web
green "✓ web собран"

# ============================================================
# 6. Права на dist для nginx
# ============================================================
step "Права на dist для nginx"
if [[ "$PROJECT_DIR" == /root/* ]]; then
  chmod o+x /root 2>/dev/null || true
fi
chmod -R o+r apps/web/dist
green "✓ права выставлены"

# ============================================================
# 7. Пересборка API
# ============================================================
step "Пересборка и перезапуск api"
docker compose -f "$COMPOSE_FILE" up --build -d api
green "✓ api перезапущен"

# ============================================================
# 8. Проверка health
# ============================================================
step "Проверка health"
MAX_RETRIES=30
for i in $(seq 1 $MAX_RETRIES); do
  if curl -sf "$HEALTH_URL" >/dev/null 2>&1; then
    green "✓ API доступен ($HEALTH_URL)"
    break
  fi
  if [[ $i -eq $MAX_RETRIES ]]; then
    red "❌ API не отвечает за $MAX_RETRIES попыток"
    docker compose -f "$COMPOSE_FILE" logs --tail=50 api
    exit 1
  fi
  sleep 1
done

# ============================================================
# 9. Итог
# ============================================================
echo
green "════════════════════════════════════════"
green "  ✅ Деплой успешно завершён"
green "════════════════════════════════════════"
echo "  commit:   $(git rev-parse --short HEAD)"
echo "  branch:   $(git rev-parse --abbrev-ref HEAD)"
echo "  api:      $(docker compose -f "$COMPOSE_FILE" ps api --format '{{.Status}}')"
echo "  health:   $HEALTH_URL"
echo "  logs:     docker compose -f $COMPOSE_FILE logs -f api"
if [[ "$SKIP_BACKUP" != "true" ]] && [[ -n "${BACKUP_FILE:-}" ]]; then
  echo "  backup:   $BACKUP_FILE"
fi
echo