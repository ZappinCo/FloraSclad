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

# 1. Собираем shared — нужен api как зависимость
RUN npm run build -w @flora/shared

# 2. Генерируем Prisma Client — ДО сборки api!
#    Prisma 7 CLI ищет prisma7.config.ts в текущей директории,
#    поэтому обязательно cd apps/api.
WORKDIR /app/apps/api
RUN npx prisma generate
WORKDIR /app

# 3. Теперь у PrismaClient есть типы — nest build пройдёт
RUN npm run build -w api

# ============================================================
# Этап 2: production
# ============================================================
FROM node:22-alpine AS production
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN npm ci --omit=dev

# Сгенерированный Prisma Client (главное — эти две папки)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Собранные артефакты
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist

# Prisma-схема, миграции и конфиг для migrate deploy при старте
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/prisma7.config.ts ./apps/api/prisma7.config.ts

RUN mkdir -p apps/api/uploads

WORKDIR /app/apps/api
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]