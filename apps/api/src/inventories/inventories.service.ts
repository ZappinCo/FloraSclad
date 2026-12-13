import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AddInventoryItemDto,
  FinishInventoryDto,
  Inventory,
  InventoryItem,
  InventoryStatus,
  UpdateInventoryItemDto,
} from '@flora/shared';

@Injectable()
export class InventoriesService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Список (история)
  // ============================================================

  async findAll(): Promise<Inventory[]> {
    const rows = await this.prisma.inventory.findMany({
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { startedAt: 'desc' },
    });
    return rows.map((r) => this.map(r));
  }

  // ============================================================
  // Активная инвентаризация (для «Продолжить»)
  // ============================================================

  async getCurrent(): Promise<Inventory | null> {
    const row = await this.prisma.inventory.findFirst({
      where: { status: 'in_progress' },
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { startedAt: 'desc' },
    });
    return row ? this.map(row) : null;
  }

  async findOne(id: number): Promise<Inventory> {
    const row = await this.prisma.inventory.findUnique({
      where: { id },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    if (!row) throw new NotFoundException('Инвентаризация не найдена');
    return this.map(row);
  }

  // ============================================================
  // Создание
  // ============================================================

  async create(userId: number): Promise<Inventory> {
    const active = await this.prisma.inventory.findFirst({
      where: { status: 'in_progress' },
    });
    if (active) {
      throw new BadRequestException(
        `Уже есть незавершённая инвентаризация #${active.id}`,
      );
    }

    // Авто-привязка «бесхозных» продуктов к группам
    await this.autoAssignGroups();

    // Группы с остатком (только flowers/grass)
    const groups = await this.prisma.inventoryGroup.findMany({
      where: { type: { in: ['flowers', 'grass'] } },
      include: {
        color: true,
        products: {
          include: { supplies: { where: { quantityCurrent: { gt: 0 } } } },
        },
      },
    });

    const items = groups
      .map((g) => {
        const qty = g.products.reduce(
          (sum, p) =>
            sum + p.supplies.reduce((s, b) => s + b.quantityCurrent, 0),
          0,
        );
        if (qty <= 0) return null;
        return {
          groupId: g.id,
          groupName: g.name,
          type: g.type,
          colorId: g.colorId,
          colorName: g.color?.name ?? null,
          accountingQuantity: qty,
          actualQuantity: null,
        };
      })
      .filter(Boolean) as any[];

    if (items.length === 0) {
      throw new BadRequestException(
        'На складе нет цветов/зелени с остатком для инвентаризации',
      );
    }

    const row = await this.prisma.inventory.create({
      data: {
        status: 'in_progress',
        startedById: userId,
        items: { create: items },
      },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    return this.map(row);
  }

  // ============================================================
  // Обновить фактическое количество
  // ============================================================

  async updateItem(
    inventoryId: number,
    itemId: number,
    dto: UpdateInventoryItemDto,
  ): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });
    if (!inventory) throw new NotFoundException('Инвентаризация не найдена');
    if (inventory.status !== 'in_progress') {
      throw new BadRequestException(
        'Нельзя редактировать завершённую инвентаризацию',
      );
    }

    const item = await this.prisma.inventoryItem.findFirst({
      where: { id: itemId, inventoryId },
    });
    if (!item) throw new NotFoundException('Позиция не найдена');

    const discrepancy =
      dto.actualQuantity !== null
        ? dto.actualQuantity - item.accountingQuantity
        : null;

    await this.prisma.inventoryItem.update({
      where: { id: itemId },
      data: {
        actualQuantity: dto.actualQuantity,
        discrepancy,
        ...(dto.note !== undefined && { note: dto.note }),
      },
    });
    return this.findOne(inventoryId);
  }

  // ============================================================
  // Добавить/удалить позицию вручную
  // ============================================================

  async addItem(
    inventoryId: number,
    dto: AddInventoryItemDto,
  ): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });
    if (!inventory) throw new NotFoundException('Инвентаризация не найдена');
    if (inventory.status !== 'in_progress') {
      throw new BadRequestException('Инвентаризация уже не в процессе');
    }

    const group = await this.prisma.inventoryGroup.findUnique({
      where: { id: dto.groupId },
      include: { color: true },
    });
    if (!group) throw new NotFoundException('Группа не найдена');
    if (!['flowers', 'grass'].includes(group.type)) {
      throw new BadRequestException('Только цветы и зелень');
    }

    const existing = await this.prisma.inventoryItem.findFirst({
      where: { inventoryId, groupId: dto.groupId },
    });
    if (existing) {
      throw new BadRequestException('Позиция уже есть в инвентаризации');
    }

    await this.prisma.inventoryItem.create({
      data: {
        inventoryId,
        groupId: group.id,
        groupName: group.name,
        type: group.type,
        colorId: group.colorId,
        colorName: group.color?.name ?? null,
        accountingQuantity: 0,
        actualQuantity: null,
        addedManually: true,
      },
    });
    return this.findOne(inventoryId);
  }

  async removeItem(inventoryId: number, itemId: number): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });
    if (!inventory) throw new NotFoundException('Инвентаризация не найдена');
    if (inventory.status !== 'in_progress') {
      throw new BadRequestException('Инвентаризация уже не в процессе');
    }
    const item = await this.prisma.inventoryItem.findFirst({
      where: { id: itemId, inventoryId, addedManually: true },
    });
    if (!item) {
      throw new BadRequestException(
        'Удалить можно только вручную добавленную позицию',
      );
    }
    await this.prisma.inventoryItem.delete({ where: { id: itemId } });
    return this.findOne(inventoryId);
  }

  // ============================================================
  // Завершение: применяет корректировки + логирует движения
  // ============================================================

  async finish(
    inventoryId: number,
    dto: FinishInventoryDto,
  ): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
      include: { items: true },
    });
    if (!inventory) throw new NotFoundException('Инвентаризация не найдена');
    if (inventory.status !== 'in_progress') {
      throw new BadRequestException('Инвентаризация уже завершена');
    }

    const uncounted = inventory.items.filter(
      (i) => i.actualQuantity === null,
    );
    if (uncounted.length > 0) {
      throw new BadRequestException(
        `Не пересчитано ${uncounted.length} позиций`,
      );
    }

    const cfgMap = new Map<number, any>();
    for (const x of dto.items ?? []) cfgMap.set(x.itemId, x);

    await this.prisma.$transaction(async (tx) => {
      for (const item of inventory.items) {
        if (!item.groupId) continue;

        // Актуальный остаток на момент завершения
        const products = await tx.product.findMany({
          where: { inventoryGroupId: item.groupId },
          include: {
            supplies: { where: { quantityCurrent: { gt: 0 } } },
          },
        });
        const currentAccounting = products.reduce(
          (sum, p) =>
            sum + p.supplies.reduce((s, b) => s + b.quantityCurrent, 0),
          0,
        );
        const diff = (item.actualQuantity ?? 0) - currentAccounting;

        await tx.inventoryItem.update({
          where: { id: item.id },
          data: { appliedDifference: diff },
        });

        if (diff < 0) {
          await this.writeOffGroup(tx, item.groupId, Math.abs(diff));
        } else if (diff > 0) {
          const cfg = cfgMap.get(item.id);
          await this.addSurplus(
            tx,
            item.groupId,
            diff,
            cfg?.surplusProductId,
            cfg?.surplusPriceBuy,
          );
        }
      }

      await tx.inventory.update({
        where: { id: inventoryId },
        data: { status: 'completed', completedAt: new Date() },
      });
    });

    return this.findOne(inventoryId);
  }

  async cancel(inventoryId: number): Promise<Inventory> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
    });
    if (!inventory) throw new NotFoundException('Инвентаризация не найдена');
    if (inventory.status !== 'in_progress') {
      throw new BadRequestException('Инвентаризация уже завершена');
    }
    await this.prisma.inventory.update({
      where: { id: inventoryId },
      data: { status: 'cancelled', completedAt: new Date() },
    });
    return this.findOne(inventoryId);
  }

  // ============================================================
  // FEFO-списание по всем продуктам группы + логирование
  // ============================================================

  private async writeOffGroup(
    tx: any,
    groupId: number,
    quantity: number,
  ): Promise<void> {
    const products = await tx.product.findMany({
      where: { inventoryGroupId: groupId },
      select: { id: true },
    });
    const productIds = products.map((p: any) => p.id);

    const batches = await tx.productSupply.findMany({
      where: {
        productId: { in: productIds },
        quantityCurrent: { gt: 0 },
      },
      orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
    });

    let remaining = quantity;
    for (const batch of batches) {
      if (remaining <= 0) break;
      const take = Math.min(batch.quantityCurrent, remaining);

      await tx.productSupply.update({
        where: { id: batch.id },
        data: { quantityCurrent: { decrement: take } },
      });

      // Логирование недостачи
      await tx.stockMovement.create({
        data: {
          productId: batch.productId,
          supplyId: batch.id,
          type: 'inventory_shortage',
          quantity: -take,
          priceBuy: batch.priceBuy,
          priceSell: batch.priceSell,
          reason: 'Инвентаризация',
        },
      });

      remaining -= take;
    }
  }

  // ============================================================
  // Оприходование излишка + логирование
  // ============================================================

  private async addSurplus(
    tx: any,
    groupId: number,
    quantity: number,
    productId?: number | null,
    priceBuy?: number | null,
  ): Promise<void> {
    let targetId = productId ?? null;

    if (!targetId) {
      const first = await tx.product.findFirst({
        where: { inventoryGroupId: groupId },
        orderBy: { id: 'asc' },
      });
      if (first) {
        targetId = first.id;
      } else {
        // Группа без продуктов — создаём
        const group = await tx.inventoryGroup.findUnique({
          where: { id: groupId },
        });
        const newP = await tx.product.create({
          data: {
            name: group.name,
            type: group.type,
            colorId: group.colorId,
            inventoryGroupId: groupId,
          },
        });
        targetId = newP.id;
      }
    }

    // Цена по умолчанию — из последней партии
    let effectivePriceBuy = priceBuy ?? null;
    let effectivePriceSell: number | null = null;
    const last = await tx.productSupply.findFirst({
      where: { productId: targetId },
      orderBy: { receivedAt: 'desc' },
    });
    if (last) {
      if (effectivePriceBuy == null) {
        effectivePriceBuy = Number(last.priceBuy);
      }
      effectivePriceSell = Number(last.priceSell);
    }
    if (effectivePriceBuy == null) effectivePriceBuy = 0;
    if (effectivePriceSell == null)
      effectivePriceSell = effectivePriceBuy * 2;

    const newSupply = await tx.productSupply.create({
      data: {
        productId: targetId,
        quantity,
        quantityCurrent: quantity,
        priceBuy: effectivePriceBuy,
        priceSell: effectivePriceSell,
        receivedAt: new Date(),
      },
    });

    // Логирование излишка
    await tx.stockMovement.create({
      data: {
        productId: targetId,
        supplyId: newSupply.id,
        type: 'inventory_surplus',
        quantity,
        priceBuy: effectivePriceBuy,
        priceSell: effectivePriceSell,
        reason: 'Инвентаризация',
      },
    });
  }

  // ============================================================
  // Авто-привязка продуктов без группы
  // ============================================================

  private async autoAssignGroups(): Promise<void> {
    const orphans = await this.prisma.product.findMany({
      where: {
        type: { in: ['flowers', 'grass'] },
        inventoryGroupId: null,
        supplies: { some: { quantityCurrent: { gt: 0 } } },
      },
      include: { color: true },
    });

    for (const p of orphans) {
      const firstWord = p.name.split(/\s+/)[0] || p.name;
      const groupName = p.color?.name
        ? `${firstWord} ${p.color.name.toLowerCase()}`
        : firstWord;

      let group = await this.prisma.inventoryGroup.findUnique({
        where: { name: groupName },
      });
      if (!group) {
        group = await this.prisma.inventoryGroup.create({
          data: {
            name: groupName,
            type: p.type,
            colorId: p.colorId,
          },
        });
      }
      await this.prisma.product.update({
        where: { id: p.id },
        data: { inventoryGroupId: group.id },
      });
    }
  }

  // ============================================================
  // Маппинг
  // ============================================================

  private map(row: any): Inventory {
    const items: InventoryItem[] = row.items.map((i: any) => ({
      id: i.id,
      groupId: i.groupId,
      groupName: i.groupName,
      type: i.type,
      colorName: i.colorName,
      accountingQuantity: i.accountingQuantity,
      actualQuantity: i.actualQuantity,
      discrepancy: i.discrepancy,
      appliedDifference: i.appliedDifference,
      surplusProductId: i.surplusProductId,
      surplusPriceBuy:
        i.surplusPriceBuy != null ? Number(i.surplusPriceBuy) : null,
      addedManually: i.addedManually,
      note: i.note,
    }));

    const countedItems = items.filter((i) => i.actualQuantity !== null).length;
    const matches = items.filter((i) => i.discrepancy === 0).length;
    const shortageUnits = items
      .filter((i) => (i.discrepancy ?? 0) < 0)
      .reduce((s, i) => s + Math.abs(i.discrepancy!), 0);
    const surplusUnits = items
      .filter((i) => (i.discrepancy ?? 0) > 0)
      .reduce((s, i) => s + i.discrepancy!, 0);

    return {
      id: row.id,
      status: row.status as InventoryStatus,
      startedAt: row.startedAt.toISOString(),
      completedAt: row.completedAt
        ? row.completedAt.toISOString()
        : null,
      note: row.note,
      items,
      summary: {
        totalItems: items.length,
        countedItems,
        matches,
        shortageUnits,
        surplusUnits,
        shortageCost: 0,
        surplusCost: 0,
      },
    };
  }
}