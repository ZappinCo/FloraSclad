import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  BouquetDocument,
  BouquetFilter,
  BouquetItem,
  BouquetStatus,
  BouquetType,
  CreateBouquetDto,
  UpdateBouquetDto,
} from '@flora/shared';

@Injectable()
export class BouquetsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filter: BouquetFilter = 'all'): Promise<BouquetDocument[]> {
    const where: any = {};

    if (filter === 'shop_window') where.type = 'shop_window';
    else if (filter === 'order') where.type = 'order';
    else if (filter === 'not_agreed') {
      where.type = 'order';
      where.status = 'not_agreed';
    } else if (filter === 'empty') {
      where.items = { none: {} };
    }

    const rows = await this.prisma.bouquet.findMany({
      where,
      include: {
        items: { orderBy: { id: 'asc' } },
        orderItems: { include: { order: { select: { status: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<BouquetDocument> {
    const row = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    if (!row) throw new NotFoundException('Букет не найден');
    return this.map(row);
  }

  async create(
    dto: CreateBouquetDto,
    userId: number,
  ): Promise<BouquetDocument> {
    if (dto.type === 'shop_window' && dto.items.length === 0) {
      throw new BadRequestException(
        'Букет на витрину должен содержать хотя бы один товар',
      );
    }

    const status: BouquetStatus =
      dto.type === 'shop_window' ? 'agreed' : 'not_agreed';

    if (dto.items.length === 0) {
      const row = await this.prisma.bouquet.create({
        data: {
          name: dto.name,
          type: dto.type,
          status,
          imageUrl: dto.imageUrl ?? null,
          referenceUrl: dto.referenceUrl ?? null,
          customerNote: dto.customerNote ?? null,
          requestedPrice: dto.requestedPrice ?? null,
          workCost: dto.workCost,
          createdById: userId,
        },
        include: {
          items: { orderBy: { id: 'asc' } },
          orderItems: { include: { order: { select: { status: true } } } },
        },
      });
      return this.map(row);
    }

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

    for (const item of dto.items) {
      const p = productMap.get(item.productId)!;
      const available = p.supplies.reduce(
        (sum, s) => sum + Number(s.quantityCurrent),
        0,
      );
      const qty = Number(item.quantity);
      if (available < qty) {
        throw new BadRequestException(
          `Товар «${p.name}»: на складе ${available}, нужно ${qty}.`,
        );
      }
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const bouquet = await tx.bouquet.create({
        data: {
          name: dto.name,
          type: dto.type,
          status,
          imageUrl: dto.imageUrl ?? null,
          referenceUrl: dto.referenceUrl ?? null,
          customerNote: dto.customerNote ?? null,
          requestedPrice: dto.requestedPrice ?? null,
          workCost: dto.workCost,
          createdById: userId,
        },
      });

      await this.applyItems(
        tx,
        bouquet.id,
        bouquet.name,
        dto.items,
        productMap,
      );

      const fresh = await tx.bouquet.findUnique({
        where: { id: bouquet.id },
        include: {
          items: { orderBy: { id: 'asc' } },
          orderItems: { include: { order: { select: { status: true } } } },
        },
      });
      return fresh!;
    });

    return this.map(row);
  }

  async update(id: number, dto: UpdateBouquetDto): Promise<BouquetDocument> {
    const bouquet = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            allocations: { include: { supply: true } },
          },
        },
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    if (!bouquet) throw new NotFoundException('Букет не найден');

    const isSold = bouquet.orderItems.some(
      (oi) => oi.order.status === 'delivered',
    );
    if (isSold) {
      throw new BadRequestException('Проданный букет нельзя редактировать');
    }
    if (bouquet.disassembledAt) {
      throw new BadRequestException('Разобранный букет нельзя редактировать');
    }

    if (dto.items !== undefined) {
      const productIds: number[] = [
        ...new Set(dto.items.map((i) => Number(i.productId))),
      ];

      if (dto.items.length > 0) {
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
          throw new BadRequestException(
            'Один или несколько товаров не найдены',
          );
        }

        const productMap = new Map(products.map((p) => [p.id, p]));

        // Доступно с учётом возврата старых аллокаций
        const revertByProduct = new Map<number, number>();
        for (const old of bouquet.items) {
          for (const alloc of old.allocations) {
            revertByProduct.set(
              old.productId,
              (revertByProduct.get(old.productId) ?? 0) +
                Number(alloc.quantity),
            );
          }
        }

        for (const item of dto.items) {
          const p = productMap.get(item.productId)!;
          const available =
            p.supplies.reduce(
              (s, x) => s + Number(x.quantityCurrent),
              0,
            ) + (revertByProduct.get(item.productId) ?? 0);
          const qty = Number(item.quantity);
          if (available < qty) {
            throw new BadRequestException(
              `Товар «${p.name}»: на складе ${available}, нужно ${qty}.`,
            );
          }
        }
      }

      await this.prisma.$transaction(async (tx) => {
        // 1. Вернуть старые аллокации
        for (const old of bouquet.items) {
          for (const alloc of old.allocations) {
            const allocQty = Number(alloc.quantity);
            await tx.productSupply.update({
              where: { id: alloc.supplyId },
              data: { quantityCurrent: { increment: allocQty } },
            });

            await tx.stockMovement.create({
              data: {
                productId: old.productId,
                supplyId: alloc.supplyId,
                type: 'receipt',
                quantity: allocQty,
                priceBuy: alloc.supply.priceBuy,
                priceSell: alloc.supply.priceSell,
                reason: `Изменение букета «${bouquet.name}»`,
              },
            });
          }
          await tx.bouquetItem.delete({ where: { id: old.id } });
        }

        // 2. Применить новые
        if (dto.items!.length > 0) {
          const freshProducts = await tx.product.findMany({
            where: { id: { in: productIds } },
            include: {
              supplies: {
                where: { quantityCurrent: { gt: 0 } },
                orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
              },
            },
          });
          const freshMap = new Map(freshProducts.map((p) => [p.id, p]));
          await this.applyItems(
            tx,
            bouquet.id,
            dto.name ?? bouquet.name,
            dto.items!,
            freshMap,
          );
        }
      });
    }

    const row = await this.prisma.bouquet.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.workCost !== undefined && { workCost: dto.workCost }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.referenceUrl !== undefined && {
          referenceUrl: dto.referenceUrl,
        }),
        ...(dto.customerNote !== undefined && {
          customerNote: dto.customerNote,
        }),
        ...(dto.requestedPrice !== undefined && {
          requestedPrice: dto.requestedPrice,
        }),
      },
      include: {
        items: { orderBy: { id: 'asc' } },
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    return this.map(row);
  }

  // ============================================================
  // FEFO-списание items + BouquetItem + movements
  // ============================================================

  private async applyItems(
    tx: any,
    bouquetId: number,
    bouquetName: string,
    items: Array<{ productId: number; quantity: number }>,
    productMap: Map<number, any>,
  ): Promise<void> {
    for (const item of items) {
      const p = productMap.get(item.productId)!;
      const priceSupply =
        [...p.supplies].sort(
          (a: any, b: any) =>
            b.receivedAt.getTime() - a.receivedAt.getTime(),
        )[0] ?? p.supplies[0];
      const pricePerUnit = priceSupply.priceSell;
      const qty = Number(item.quantity);

      const bouquetItem = await tx.bouquetItem.create({
        data: {
          bouquetId,
          productId: item.productId,
          productName: p.name,
          quantity: qty,
          pricePerUnit,
        },
      });

      let remaining = qty;
      for (const supply of p.supplies) {
        if (remaining <= 0) break;
        const currentQty = Number(supply.quantityCurrent);
        const take = Math.min(currentQty, remaining);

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

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            supplyId: supply.id,
            type: 'sale',
            quantity: -take,
            priceBuy: supply.priceBuy,
            priceSell: supply.priceSell,
            reason: `Букет «${bouquetName}»`,
          },
        });

        supply.quantityCurrent = currentQty - take;
        remaining -= take;
      }

      if (remaining > 0) {
        throw new BadRequestException(`Не удалось списать «${p.name}»`);
      }
    }
  }

  // ============================================================
  // Статус
  // ============================================================

  async updateStatus(
    id: number,
    status: BouquetStatus,
  ): Promise<BouquetDocument> {
    const bouquet = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: true,
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    if (!bouquet) throw new NotFoundException('Букет не найден');

    if (bouquet.type !== 'order') {
      throw new BadRequestException(
        'Букет на витрине не требует согласования',
      );
    }

    const row = await this.prisma.bouquet.update({
      where: { id },
      data: { status },
      include: {
        items: { orderBy: { id: 'asc' } },
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    return this.map(row);
  }

  // ============================================================
  // Разбор
  // ============================================================

  async disassemble(id: number): Promise<BouquetDocument> {
    const bouquet = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: { include: { allocations: true } },
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    if (!bouquet) throw new NotFoundException('Букет не найден');
    if (bouquet.disassembledAt) {
      throw new BadRequestException('Букет уже разобран');
    }

    const isSold = bouquet.orderItems.some(
      (oi) => oi.order.status === 'delivered',
    );
    if (isSold) {
      throw new BadRequestException('Проданный букет нельзя разобрать');
    }

    const row = await this.prisma.$transaction(async (tx) => {
      for (const item of bouquet.items) {
        for (const alloc of item.allocations) {
          const allocQty = Number(alloc.quantity);
          await tx.productSupply.update({
            where: { id: alloc.supplyId },
            data: { quantityCurrent: { increment: allocQty } },
          });

          const supply = await tx.productSupply.findUnique({
            where: { id: alloc.supplyId },
          });
          if (supply) {
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                supplyId: alloc.supplyId,
                type: 'receipt',
                quantity: allocQty,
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
        include: {
          items: { orderBy: { id: 'asc' } },
          orderItems: { include: { order: { select: { status: true } } } },
        },
      });
      return fresh!;
    });

    return this.map(row);
  }

  // ============================================================
  // Удаление
  // ============================================================

  async remove(id: number): Promise<void> {
    const bouquet = await this.prisma.bouquet.findUnique({
      where: { id },
      include: {
        items: true,
        orderItems: { include: { order: { select: { status: true } } } },
      },
    });
    if (!bouquet) throw new NotFoundException('Букет не найден');

    const isSold = bouquet.orderItems.some(
      (oi) => oi.order.status === 'delivered',
    );
    if (isSold) {
      throw new BadRequestException('Проданный букет нельзя удалить');
    }

    if (bouquet.items.length === 0 || bouquet.disassembledAt) {
      await this.prisma.bouquet.delete({ where: { id } });
      return;
    }

    throw new BadRequestException(
      'Сначала разберите букет — иначе товары останутся списанными',
    );
  }

  // ============================================================
  // Маппинг
  // ============================================================

  private map(row: any): BouquetDocument {
    const items: BouquetItem[] = row.items.map((i: any) => {
      const pricePerUnit = Number(i.pricePerUnit);
      const quantity = Number(i.quantity);
      return {
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        quantity,
        pricePerUnit,
        lineTotal: round2(quantity * pricePerUnit),
      };
    });

    const itemsTotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
    const workCost = Number(row.workCost);

    const isSold = (row.orderItems ?? []).some(
      (oi: any) => oi.order?.status === 'delivered',
    );

    return {
      id: row.id,
      name: row.name,
      type: row.type as BouquetType,
      status: row.status as BouquetStatus,
      imageUrl: row.imageUrl ?? null,
      referenceUrl: row.referenceUrl ?? null,
      customerNote: row.customerNote ?? null,
      requestedPrice:
        row.requestedPrice != null ? Number(row.requestedPrice) : null,
      workCost,
      itemsTotal,
      totalCost: round2(itemsTotal + workCost),
      disassembledAt: row.disassembledAt
        ? row.disassembledAt.toISOString()
        : null,
      isSold,
      items,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}