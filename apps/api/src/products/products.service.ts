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
  StockMovement,
  StockMovementType,
  Supply,
  UpdateProductDto,
  UpdateSupplyPriceDto,
  WriteOffDto,
} from '@flora/shared';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findAll(type?: GoodsType, q?: string): Promise<GoodItem[]> {
    const where: Record<string, unknown> = {};
    if (type && type !== ('all' as GoodsType)) where.type = type;
    if (q) where.name = { contains: q, mode: 'insensitive' };

    const rows = await this.prisma.product.findMany({
      where,
      include: {
        color: true,
        size: true,
        inventoryGroup: true,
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
        inventoryGroup: true,
        supplies: { orderBy: { receivedAt: 'asc' } },
      },
    });
    if (!row) throw new NotFoundException('Товар не найден');
    return this.map(row);
  }

  // ============================================================
  // История движений
  // ============================================================

  async getMovements(productId: number): Promise<StockMovement[]> {
    const exists = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!exists) throw new NotFoundException('Товар не найден');

    const rows = await this.prisma.stockMovement.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      supplyId: r.supplyId,
      type: r.type as StockMovementType,
      quantity: Number(r.quantity), // ← Decimal → number
      priceBuy: r.priceBuy != null ? Number(r.priceBuy) : null,
      priceSell: r.priceSell != null ? Number(r.priceSell) : null,
      reason: r.reason,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  // ============================================================
  // Создание / редактирование
  // ============================================================

  async create(dto: CreateProductDto): Promise<GoodItem> {
    const resolvedGroupId =
      dto.inventoryGroupId !== undefined && dto.inventoryGroupId !== null
        ? dto.inventoryGroupId
        : await this.resolveInventoryGroup(
            dto.type,
            dto.colorId ?? null,
            dto.name,
          );

    const row = await this.prisma.product.create({
      data: {
        name: dto.name,
        type: dto.type,
        colorId: dto.colorId ?? null,
        sizeId: dto.sizeId ?? null,
        shelfLifeDays: dto.shelfLifeDays ?? null,
        imageUrl: dto.imageUrl ?? null,
        inventoryGroupId: resolvedGroupId,
      },
      include: {
        color: true,
        size: true,
        inventoryGroup: true,
        supplies: true,
      },
    });
    return this.map(row);
  }

  async update(id: number, dto: UpdateProductDto): Promise<GoodItem> {
    const exists = await this.prisma.product.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Товар не найден');

    let resolvedGroupId: number | null | undefined = dto.inventoryGroupId;
    if (
      resolvedGroupId === undefined &&
      (dto.colorId !== undefined || dto.name !== undefined)
    ) {
      resolvedGroupId = await this.resolveInventoryGroup(
        exists.type,
        dto.colorId !== undefined ? dto.colorId : exists.colorId,
        dto.name !== undefined ? dto.name : exists.name,
      );
    }

    const row = await this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.colorId !== undefined && { colorId: dto.colorId }),
        ...(dto.sizeId !== undefined && { sizeId: dto.sizeId }),
        ...(dto.shelfLifeDays !== undefined && {
          shelfLifeDays: dto.shelfLifeDays,
        }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(resolvedGroupId !== undefined && {
          inventoryGroupId: resolvedGroupId,
        }),
      },
      include: {
        color: true,
        size: true,
        inventoryGroup: true,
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
        `Товар используется в ${inBouquets} букете(ах).`,
      );
    }

    const inOrders = await this.prisma.orderItem.count({
      where: { productId: id },
    });
    if (inOrders > 0) {
      throw new BadRequestException(
        `Товар используется в ${inOrders} заказе(ах). Удалить нельзя.`,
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

    const supply = await this.prisma.productSupply.create({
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

    await this.prisma.stockMovement.create({
      data: {
        productId,
        supplyId: supply.id,
        type: 'receipt',
        quantity: dto.quantity,
        priceBuy: dto.priceBuy,
        priceSell: dto.priceSell,
        reason: 'Поставка',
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
  // Списание FEFO + логирование
  // ============================================================

  async writeOff(productId: number, dto: WriteOffDto): Promise<GoodItem> {
    return this.prisma.$transaction(async (tx) => {
      const batches = await tx.productSupply.findMany({
        where: { productId, quantityCurrent: { gt: 0 } },
        orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
      });

      const total = batches.reduce(
        (sum, b) => sum + Number(b.quantityCurrent),
        0,
      );
      const qty = Number(dto.quantity);
      if (total < qty) {
        throw new BadRequestException(
          `Недостаточно остатка. Доступно: ${total}, запрошено: ${qty}`,
        );
      }

      let remaining = qty;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const currentQty = Number(batch.quantityCurrent);
        const take = Math.min(currentQty, remaining);

        await tx.productSupply.update({
          where: { id: batch.id },
          data: { quantityCurrent: { decrement: take } },
        });

        await tx.stockMovement.create({
          data: {
            productId,
            supplyId: batch.id,
            type: 'write_off',
            quantity: -take,
            priceBuy: batch.priceBuy,
            priceSell: batch.priceSell,
            reason: dto.reason ?? null,
          },
        });

        remaining -= take;
      }

      const row = await tx.product.findUnique({
        where: { id: productId },
        include: {
          color: true,
          size: true,
          inventoryGroup: true,
          supplies: { orderBy: { receivedAt: 'asc' } },
        },
      });
      if (!row) throw new NotFoundException('Товар не найден');
      return this.map(row);
    });
  }

  // ============================================================
  // Авто-привязка группы
  // ============================================================

  private async resolveInventoryGroup(
    type: string,
    colorId: number | null,
    name: string,
  ): Promise<number | null> {
    if (type !== 'flowers' && type !== 'grass') return null;

    const color = colorId
      ? await this.prisma.color.findUnique({ where: { id: colorId } })
      : null;

    const firstWord = name.trim().split(/\s+/)[0] || name.trim();
    if (!firstWord) return null;

    const groupName = color
      ? `${firstWord} ${color.name.toLowerCase()}`
      : firstWord;

    let group = await this.prisma.inventoryGroup.findUnique({
      where: { name: groupName },
    });
    if (!group) {
      group = await this.prisma.inventoryGroup.create({
        data: { name: groupName, type, colorId },
      });
    }
    return group.id;
  }

  // ============================================================
  // Маппинг
  // ============================================================

  private map(row: any): GoodItem {
    const supplies: Supply[] = row.supplies.map((s: any) => ({
      id: s.id,
      quantity: Number(s.quantity),
      quantityCurrent: Number(s.quantityCurrent),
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
      imageUrl: row.imageUrl ?? null,
      inventoryGroupId: row.inventoryGroupId ?? null,
      supplies,
      totalQuantity,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toISODate(value: unknown): string | null {
    if (value == null) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return String(value).slice(0, 10);
  }
}