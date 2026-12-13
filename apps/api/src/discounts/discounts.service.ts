import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Discount } from '@flora/shared';

@Injectable()
export class DiscountsService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Список скидок (сортировка по возрастанию процента)
  // ============================================================

  async findAll(): Promise<Discount[]> {
    const rows = await this.prisma.discount.findMany({
      orderBy: { percent: 'asc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<Discount | null> {
    const row = await this.prisma.discount.findUnique({ where: { id } });
    return row ? this.map(row) : null;
  }

  // ============================================================
  // Создание скидки.
  // Логика upsert-по-смыслу:
  //   1. Если name задан и такая скидка уже есть — возвращаем её.
  //   2. Если скидка с таким percent уже есть — возвращаем её.
  //   3. Иначе создаём с авто-именем `${percent}%`, если name не задан.
  //
  // Это позволяет фронту смело вызывать create при вводе «7.5» —
  // повторный вызов не создаст дубль, а вернёт существующую скидку.
  // ============================================================

  async create(name: string | undefined, percent: number): Promise<Discount> {
    if (!percent || percent <= 0 || percent > 100) {
      throw new BadRequestException(
        'Процент должен быть от 0.1 до 100',
      );
    }

    const trimmed = name?.trim();
    const effectiveName = trimmed || `${percent}%`;

    // 1. По имени
    const byName = await this.prisma.discount.findUnique({
      where: { name: effectiveName },
    });
    if (byName) return this.map(byName);

    // 2. По проценту — чтобы «7.5» и «7.5%» не создавали два
    const byPercent = await this.prisma.discount.findFirst({
      where: { percent },
    });
    if (byPercent) return this.map(byPercent);

    // 3. Создать
    try {
      const row = await this.prisma.discount.create({
        data: { name: effectiveName, percent },
      });
      return this.map(row);
    } catch (e: any) {
      // race condition: между findFirst и create кто-то успел создать
      if (e?.code === 'P2002') {
        const existing = await this.prisma.discount.findUnique({
          where: { name: effectiveName },
        });
        if (existing) return this.map(existing);
      }
      throw e;
    }
  }

  // ============================================================
  // Удаление (только если не используется в заказах)
  // ============================================================

  async remove(id: number): Promise<void> {
    const exists = await this.prisma.discount.findUnique({ where: { id } });
    if (!exists) {
      throw new BadRequestException('Скидка не найдена');
    }

    const usedInOrders = await this.prisma.order.count({
      where: { discountId: id },
    });
    if (usedInOrders > 0) {
      throw new BadRequestException(
        `Скидка используется в ${usedInOrders} заказе(ах). Удалить нельзя.`,
      );
    }

    await this.prisma.discount.delete({ where: { id } });
  }

  // ============================================================
  // Маппинг Prisma → контракт API (@flora/shared)
  // ============================================================

  private map(row: any): Discount {
    return {
      id: row.id,
      name: row.name,
      percent: Number(row.percent),
    };
  }
}