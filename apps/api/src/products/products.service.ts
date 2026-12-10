import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateProductDto,
  CreateSupplyDto,
  GoodItem,
  GoodsType,
  Supply,
  UpdateProductDto,
  UpdateSupplyPriceDto,
  WriteOffDto,
} from '@flora/shared';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) { }

  // ============================================================
  // Чтение
  // ============================================================

  async findAll(type?: GoodsType, q?: string): Promise<GoodItem[]> {
    const where: Record<string, unknown> = {};
    if (type && type !== ('all' as GoodsType)) where.type = type;
    if (q) where.name = { contains: q, mode: 'insensitive' };

    const rows = await this.prisma.product.findMany({
      where,
      include: {
        color: true,
        size: true,
        supplies: { orderBy: { receivedAt: 'asc' } },
      },
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<GoodItem> {
    const row = await this.prisma.product.findUnique({
      where: { id },
      include: {
        color: true,
        size: true,
        supplies: { orderBy: { receivedAt: 'asc' } },
      },
    });
    if (!row) throw new NotFoundException('Товар не найден');
    return this.map(row);
  }

  // ============================================================
  // Создание / редактирование товара
  // ============================================================

  async create(dto: CreateProductDto): Promise<GoodItem> {
    const row = await this.prisma.product.create({
      data: {
        name: dto.name,
        type: dto.type,
        colorId: dto.colorId ?? null,
        sizeId: dto.sizeId ?? null,
        shelfLifeDays: dto.shelfLifeDays ?? null,
        imageUrl: dto.imageUrl ?? null,
      },
      include: { color: true, size: true, supplies: true },
    });
    return this.map(row);
  }

  async update(id: number, dto: UpdateProductDto): Promise<GoodItem> {
    const exists = await this.prisma.product.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Товар не найден');

    const row = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.colorId !== undefined && { colorId: dto.colorId }),
        ...(dto.sizeId !== undefined && { sizeId: dto.sizeId }),
        ...(dto.shelfLifeDays !== undefined && { shelfLifeDays: dto.shelfLifeDays }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
      },
      include: {
        color: true,
        size: true,
        supplies: { orderBy: { receivedAt: 'asc' } },
      },
    });
    return this.map(row);
  }

  async remove(id: number): Promise<void> {
    const exists = await this.prisma.product.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Товар не найден');

    const inBouquets = await this.prisma.bouquetItem.count({
      where: { productId: id },
    });
    if (inBouquets > 0) {
      throw new BadRequestException(
        `Товар используется в ${inBouquets} букете(ах). Удалите букеты или измените их состав.`,
      );
    }

    await this.prisma.product.delete({ where: { id } });
  }

  // ============================================================
  // Партии
  // ============================================================

  async addSupply(
    productId: number,
    dto: CreateSupplyDto,
  ): Promise<GoodItem> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Товар не найден');

    // Срок годности: явно передан ИЛИ авторасчёт из shelfLifeDays
    let expiryDate: Date | null = null;
    if (dto.expiryDate) {
      expiryDate = new Date(`${dto.expiryDate}T00:00:00.000Z`);
    } else if (product.shelfLifeDays) {
      expiryDate = new Date();
      expiryDate.setUTCHours(0, 0, 0, 0);
      expiryDate.setUTCDate(
        expiryDate.getUTCDate() + product.shelfLifeDays,
      );
    }

    await this.prisma.productSupply.create({
      data: {
        productId,
        quantity: dto.quantity,
        quantityCurrent: dto.quantity,
        priceBuy: dto.priceBuy,
        priceSell: dto.priceSell,
        coefficient: dto.coefficient ?? null,
        expiryDate,
      },
    });

    return this.findOne(productId);
  }

  async updateSupplyPrice(
    productId: number,
    supplyId: number,
    dto: UpdateSupplyPriceDto,
  ): Promise<GoodItem> {
    const supply = await this.prisma.productSupply.findFirst({
      where: { id: supplyId, productId },
    });
    if (!supply) throw new NotFoundException('Партия не найдена');

    await this.prisma.productSupply.update({
      where: { id: supplyId },
      data: {
        priceSell: dto.priceSell,
        ...(dto.coefficient !== undefined && {
          coefficient: dto.coefficient,
        }),
      },
    });

    return this.findOne(productId);
  }

  // ============================================================
  // Списание по FEFO (First-Expired-First-Out)
  // ============================================================

  async writeOff(productId: number, dto: WriteOffDto): Promise<GoodItem> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Все непустые партии, сначала истекающие (nulls last для ASC в Postgres)
      const batches = await tx.productSupply.findMany({
        where: { productId, quantityCurrent: { gt: 0 } },
        orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
      });

      const total = batches.reduce((sum, b) => sum + b.quantityCurrent, 0);
      if (total < dto.quantity) {
        throw new BadRequestException(
          `Недостаточно остатка. Доступно: ${total}, запрошено: ${dto.quantity}`,
        );
      }

      // 2. Списываем по партиям, начиная с истекающих
      let remaining = dto.quantity;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const take = Math.min(batch.quantityCurrent, remaining);
        await tx.productSupply.update({
          where: { id: batch.id },
          data: { quantityCurrent: { decrement: take } },
        });
        remaining -= take;
      }

      // 3. Возвращаем обновлённый товар
      const row = await tx.product.findUnique({
        where: { id: productId },
        include: {
          color: true,
          size: true,
          supplies: { orderBy: { receivedAt: 'asc' } },
        },
      });
      if (!row) throw new NotFoundException('Товар не найден');
      return this.map(row);
    });
  }

  // ============================================================
  // Маппинг Prisma → контракт API (@flora/shared)
  // ============================================================

  private map(row: any): GoodItem {
    const supplies: Supply[] = row.supplies.map((s: any) => ({
      id: s.id,
      quantity: s.quantity,
      quantityCurrent: s.quantityCurrent,
      priceBuy: Number(s.priceBuy),
      priceSell: Number(s.priceSell),
      coefficient: s.coefficient != null ? Number(s.coefficient) : null,
      expiryDate: this.toISODate(s.expiryDate),
      receivedAt: s.receivedAt.toISOString(),
    }));

    const totalQuantity = supplies.reduce(
      (sum, s) => sum + s.quantityCurrent,
      0,
    );

    return {
      id: row.id,
      name: row.name,
      type: row.type as GoodsType,
      color: row.color ? { id: row.color.id, name: row.color.name } : null,
      size: row.size
        ? { id: row.size.id, lengthCm: row.size.lengthCm }
        : null,
      shelfLifeDays: row.shelfLifeDays ?? null,
      supplies,
      totalQuantity,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      imageUrl: row.imageUrl ?? null,
    };
  }

  /** Date | null → 'YYYY-MM-DD' | null (для @db.Date) */
  private toISODate(value: unknown): string | null {
    if (value == null) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return String(value).slice(0, 10);
  }
}