# ============================================================
# Этап 1: сборка
# ============================================================
FROM node:22-alpine AS builder
WORKDIR /app

# Манифесты всех workspace — для корректного npm ci и кэширования слоёв.
# Копируем только package.json/package-lock.json, чтобы при изменении
# исходников этот слой не инвалидировался.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/

# Устанавливаем все зависимости, включая dev — они нужны для сборки
RUN npm ci

# Исходники всего монорепо
COPY . .

# 1. Собираем shared — от него зависит api
RUN npm run build -w @flora/shared

# 2. Генерируем Prisma Client ДО сборки api.
#    prisma7.config.ts резолвит env('DATABASE_URL') при загрузке модуля,
#    поэтому подставляем фиктивный URL. `generate` не подключается к БД —
#    ему нужен только файл schema.prisma. В итоговый образ URL не попадает,
#    он действует только для этого RUN.
WORKDIR /app/apps/api
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate
WORKDIR /app

# 3. Теперь типы PrismaClient доступны — nest build пройдёт
RUN npm run build -w api

# ============================================================
# Этап 2: production
# ============================================================
FROM node:22-alpine AS production
WORKDIR /app

# openssl нужен Prisma на Alpine для корректной работы query engine
RUN apk add --no-cache openssl

# Только production-зависимости
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN npm ci --omit=dev

# Сгенерированный Prisma Client — npm ci --omit=dev пересоздал node_modules,
# поэтому копируем сгенерированный клиент из builder вручную
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Собранные артефакты
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist

# Схема, миграции и конфиг Prisma — нужны для `migrate deploy` при старте
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/prisma7.config.ts ./apps/api/prisma7.config.ts

# Папка для загруженных картинок (в compose монтируется volume)
RUN mkdir -p apps/api/uploads

WORKDIR /app/apps/api
EXPOSE 3000

# migrate deploy идемпотентен: применяет недостающие миграции,
# если всё применено — ничего не делает.
# DATABASE_URL в этом CMD берётся из docker-compose.prod.yml (реальный, не фиктивный).
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]