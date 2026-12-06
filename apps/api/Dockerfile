# ============================================================
# Этап 1: сборка
# ============================================================
FROM node:22-alpine AS builder
WORKDIR /app

# Манифесты всего монорепо — для корректного npm ci и кэширования
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/

RUN npm ci

# Исходники
COPY . .

# Сборка shared → dist, затем API → dist
RUN npm run build -w @flora/shared
RUN npm run build -w api

# Генерация Prisma Client под Linux/Alpine.
# На Windows клиент генерируется под win32, и в Alpine он бы не заработал.
RUN npx prisma generate --schema=apps/api/prisma/schema.prisma

# ============================================================
# Этап 2: production
# ============================================================
FROM node:22-alpine AS production
WORKDIR /app

# Только production-зависимости
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN npm ci --omit=dev

# Сгенерированный Prisma Client (важно — копируем из builder)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Собранные артефакты
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist

# Prisma-схема и миграции нужны для migrate deploy при старте
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/prisma7.config.ts ./apps/api/prisma7.config.ts

# Папка для загруженных изображений
RUN mkdir -p apps/api/uploads

WORKDIR /app/apps/api

EXPOSE 3000

# Миграции + запуск. --schema указываем явно,
# чтобы prisma не искала конфиг в странных местах.
CMD ["sh", "-c", "npx prisma migrate deploy --schema=prisma/schema.prisma && node dist/main.js"]