import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  BouquetDocument,
  BouquetItem,
  CreateBouquetDto,
} from '@flora/shared';

@Injectable()
export class BouquetsService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Чтение
  // ============================================================

  async findAll(): Promise<BouquetDocument[]> {
    const rows = await this.prisma.bouquet.findMany({
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<BouquetDocument> {
    const row = await this.prisma.bouquet.findUnique({
      where: { id },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    if (!row) throw new NotFoundException('Букет не найден');
    return this.map(row);
  }

  // ============================================================
  // Сборка: FEFO-списание с allocation + логирование продажи
  // ============================================================

  async create(
    dto: CreateBouquetDto,
    userId: number,
  ): Promise<BouquetDocument> {
    const productIds: number[] = [
      ...new Set(dto.items.map((i) => Number(i.productId))),
    ];

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      include: {
        supplies: {
          where: { quantityCurrent: { gt: 0 } },
          orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
        },
      },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException('Один или несколько товаров не найдены');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Проверка остатков
    for (const item of dto.items) {
      const p = productMap.get(item.productId)!;
      const available = p.supplies.reduce(
        (sum, s) => sum + s.quantityCurrent,
        0,
      );
      if (available < item.quantity) {
        throw new BadRequestException(
          `Товар «${p.name}»: на складе ${available} шт, нужно ${item.quantity}. Сначала оформите поставку.`,
        );
      }
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const bouquet = await tx.bouquet.create({
        data: {
          name: dto.name,
          workCost: dto.workCost,
          imageUrl: dto.imageUrl ?? null,
          createdById: userId,
        },
      });

      for (const item of dto.items) {
        const p = productMap.get(item.productId)!;

        // Цена snapshot — из самой свежей по receivedAt непустой партии
        const priceSupply =
          [...p.supplies].sort(
            (a, b) => b.receivedAt.getTime() - a.receivedAt.getTime(),
          )[0] ?? p.supplies[0];
        const pricePerUnit = priceSupply.priceSell;

        const bouquetItem = await tx.bouquetItem.create({
          data: {
            bouquetId: bouquet.id,
            productId: item.productId,
            productName: p.name,
            quantity: item.quantity,
            pricePerUnit,
          },
        });

        // FEFO-списание + allocation + stockMovement
        let remaining = item.quantity;
        for (const supply of p.supplies) {
          if (remaining <= 0) break;
          const take = Math.min(supply.quantityCurrent, remaining);

          await tx.productSupply.update({
            where: { id: supply.id },
            data: { quantityCurrent: { decrement: take } },
          });

          await tx.bouquetItemAllocation.create({
            data: {
              bouquetItemId: bouquetItem.id,
              supplyId: supply.id,
              quantity: take,
            },
          });

          // Логирование продажи
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              supplyId: supply.id,
              type: 'sale',
              quantity: -take,
              priceBuy: supply.priceBuy,
              priceSell: supply.priceSell,
              reason: `Букет «${dto.name}»`,
              userId,
            },
          });

          supply.quantityCurrent -= take;
          remaining -= take;
        }

        if (remaining > 0) {
          throw new BadRequestException(
            `Не удалось списать «${p.name}»: не хватило остатка`,
          );
        }
      }

      const fresh = await tx.bouquet.findUnique({
        where: { id: bouquet.id },
        include: { items: { orderBy: { id: 'asc' } } },
      });
      return fresh!;
    });

    return this.map(row);
  }

  // ============================================================
  // Разбор: возврат в те же партии
  // ============================================================

  async disassemble(id: number): Promise<BouquetDocument> {
    const bouquet = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: { include: { allocations: true } },
      },
    });
    if (!bouquet) throw new NotFoundException('Букет не найден');
    if (bouquet.disassembledAt) {
      throw new BadRequestException('Букет уже разобран');
    }

    const row = await this.prisma.$transaction(async (tx) => {
      for (const item of bouquet.items) {
        for (const alloc of item.allocations) {
          await tx.productSupply.update({
            where: { id: alloc.supplyId },
            data: { quantityCurrent: { increment: alloc.quantity } },
          });

          // Логирование возврата как receipt (или отдельный тип?)
          // Используем receipt с понятным reason
          const supply = await tx.productSupply.findUnique({
            where: { id: alloc.supplyId },
          });
          if (supply) {
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                supplyId: alloc.supplyId,
                type: 'receipt',
                quantity: alloc.quantity,
                priceBuy: supply.priceBuy,
                priceSell: supply.priceSell,
                reason: `Разбор букета «${bouquet.name}»`,
              },
            });
          }
        }
      }

      await tx.bouquet.update({
        where: { id },
        data: { disassembledAt: new Date() },
      });

      const fresh = await tx.bouquet.findUnique({
        where: { id },
        include: { items: { orderBy: { id: 'asc' } } },
      });
      return fresh!;
    });

    return this.map(row);
  }

  // ============================================================
  // Удаление: только для разобранных
  // ============================================================

  async remove(id: number): Promise<void> {
    const bouquet = await this.prisma.bouquet.findUnique({ where: { id } });
    if (!bouquet) throw new NotFoundException('Букет не найден');

    if (!bouquet.disassembledAt) {
      throw new BadRequestException(
        'Сначала разберите букет — иначе товары останутся списанными со склада',
      );
    }

    await this.prisma.bouquet.delete({ where: { id } });
  }

  // ============================================================
  // Маппинг
  // ============================================================

  private map(row: any): BouquetDocument {
    const items: BouquetItem[] = row.items.map((i: any) => {
      const pricePerUnit = Number(i.pricePerUnit);
      return {
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        quantity: i.quantity,
        pricePerUnit,
        lineTotal: round2(i.quantity * pricePerUnit),
      };
    });

    const itemsTotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
    const workCost = Number(row.workCost);

    return {
      id: row.id,
      name: row.name,
      imageUrl: row.imageUrl ?? null,
      workCost,
      itemsTotal,
      totalCost: round2(itemsTotal + workCost),
      disassembledAt: row.disassembledAt
        ? row.disassembledAt.toISOString()
        : null,
      items,
      createdAt: row.createdAt.toISOString(),
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}