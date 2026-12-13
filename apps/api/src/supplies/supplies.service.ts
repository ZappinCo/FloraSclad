import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateSupplyDocumentDto,
  SupplyDocument,
  SupplyDocumentItem,
} from '@flora/shared';

@Injectable()
export class SuppliesService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Чтение
  // ============================================================

  async findAll(): Promise<SupplyDocument[]> {
    const rows = await this.prisma.supply.findMany({
      include: {
        items: {
          include: { product: { select: { name: true } } },
          orderBy: { id: 'asc' },
        },
      },
      orderBy: { receivedAt: 'desc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<SupplyDocument> {
    const row = await this.prisma.supply.findUnique({
      where: { id },
      include: {
        items: {
          include: { product: { select: { name: true } } },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!row) throw new NotFoundException('Поставка не найдена');
    return this.map(row);
  }

  // ============================================================
  // Создание: документ + партии + логирование движений
  // ============================================================

  async create(
    dto: CreateSupplyDocumentDto,
    userId: number,
  ): Promise<SupplyDocument> {
    // 1. Проверить, что все товары существуют
    const productIds: number[] = [
      ...new Set(dto.items.map((i) => Number(i.productId))),
    ];
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, shelfLifeDays: true },
    });
    if (products.length !== productIds.length) {
      throw new BadRequestException('Один или несколько товаров не найдены');
    }
    const productMap = new Map(products.map((p) => [p.id, p]));

    // 2. Общая стоимость товаров для распределения доставки
    const totalItemsCost = dto.items.reduce(
      (sum, i) => sum + i.quantity * i.basePriceBuy,
      0,
    );

    if (totalItemsCost === 0 && dto.deliveryCost > 0) {
      throw new BadRequestException(
        'Нельзя распределить доставку: стоимость товаров равна нулю',
      );
    }

    // 3. Транзакция
    const receivedAt = dto.receivedAt ? new Date(dto.receivedAt) : new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const supply = await tx.supply.create({
        data: {
          deliveryCost: dto.deliveryCost,
          receivedAt,
          note: dto.note ?? null,
          supplier: dto.supplier ?? null,
          createdById: userId,
        },
      });

      for (const item of dto.items) {
        // Доля доставки на единицу
        const subtotal = item.quantity * item.basePriceBuy;
        const deliveryShare =
          totalItemsCost > 0
            ? (dto.deliveryCost * subtotal) / totalItemsCost
            : 0;
        const deliveryCostPerUnit = round2(deliveryShare / item.quantity);
        const finalPriceBuy = round2(
          item.basePriceBuy + deliveryCostPerUnit,
        );

        // Срок годности: явно или авторасчёт
        const product = productMap.get(item.productId)!;
        let expiryDate: Date | null = null;
        if (item.expiryDate) {
          expiryDate = new Date(`${item.expiryDate}T00:00:00.000Z`);
        } else if (product.shelfLifeDays) {
          expiryDate = new Date(receivedAt);
          expiryDate.setUTCHours(0, 0, 0, 0);
          expiryDate.setUTCDate(
            expiryDate.getUTCDate() + product.shelfLifeDays,
          );
        }

        const createdSupply = await tx.productSupply.create({
          data: {
            productId: item.productId,
            supplyId: supply.id,
            quantity: item.quantity,
            quantityCurrent: item.quantity,
            priceBuy: finalPriceBuy,
            priceSell: item.priceSell,
            coefficient: item.coefficient ?? null,
            deliveryCostPerUnit,
            expiryDate,
            receivedAt,
          },
        });

        // Логирование прихода
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            supplyId: createdSupply.id,
            type: 'receipt',
            quantity: item.quantity,
            priceBuy: finalPriceBuy,
            priceSell: item.priceSell,
            reason: dto.supplier
              ? `Поставка от ${dto.supplier}`
              : 'Поставка',
          },
        });
      }

      const fresh = await tx.supply.findUnique({
        where: { id: supply.id },
        include: {
          items: {
            include: { product: { select: { name: true } } },
            orderBy: { id: 'asc' },
          },
        },
      });
      return fresh!;
    });

    return this.map(result);
  }

  // ============================================================
  // Маппинг
  // ============================================================

  private map(row: any): SupplyDocument {
    const items: SupplyDocumentItem[] = row.items.map((i: any) => {
      const priceBuy = Number(i.priceBuy);
      const deliveryCostPerUnit = Number(i.deliveryCostPerUnit ?? 0);
      return {
        id: i.id,
        productId: i.productId,
        productName: i.product.name,
        quantity: i.quantity,
        quantityCurrent: i.quantityCurrent,
        basePriceBuy: round2(priceBuy - deliveryCostPerUnit),
        deliveryCostPerUnit: round2(deliveryCostPerUnit),
        priceBuy: round2(priceBuy),
        priceSell: Number(i.priceSell),
        coefficient: i.coefficient != null ? Number(i.coefficient) : null,
        expiryDate: i.expiryDate
          ? i.expiryDate.toISOString().slice(0, 10)
          : null,
      };
    });

    const totalItemsCost = items.reduce(
      (sum, i) => sum + i.quantity * i.basePriceBuy,
      0,
    );

    return {
      id: row.id,
      deliveryCost: Number(row.deliveryCost),
      receivedAt: row.receivedAt.toISOString(),
      note: row.note,
      supplier: row.supplier,
      totalItemsCost: round2(totalItemsCost),
      totalCost: round2(totalItemsCost + Number(row.deliveryCost)),
      items,
      createdAt: row.createdAt.toISOString(),
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}