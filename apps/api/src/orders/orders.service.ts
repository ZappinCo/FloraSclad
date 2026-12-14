import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SHOP_CLIENT_NAME } from '@flora/shared';
import type {
  CreateOrderDto,
  DeliveryType,
  Order,
  OrderDashboard,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  QuickSaleDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from '@flora/shared';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: {
    from?: string;
    to?: string;
    status?: OrderStatus;
  }): Promise<Order[]> {
    const where: any = {};
    if (params.status) where.status = params.status;
    if (params.from || params.to) {
      where.deliveryFrom = {};
      if (params.from) where.deliveryFrom.gte = new Date(params.from);
      if (params.to) where.deliveryFrom.lte = new Date(params.to);
    }

    const rows = await this.prisma.order.findMany({
      where,
      include: {
        items: { orderBy: { id: 'asc' } },
        discount: true,
        client: { select: { name: true } },
      },
      orderBy: { deliveryFrom: 'asc' },
    });
    return rows.map((r) => this.map(r));
  }

  async findOne(id: number): Promise<Order> {
    const row = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        discount: true,
        client: { select: { name: true } },
      },
    });
    if (!row) throw new NotFoundException('Заказ не найден');
    return this.map(row);
  }

  async getCalendar(params: {
    from: string;
    to: string;
    timezone?: string;
  }): Promise<Array<{ date: string; count: number }>> {
    const tz = params.timezone?.trim() || 'UTC';
    const from = new Date(params.from);
    const to = new Date(params.to);

    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      throw new BadRequestException('Некорректные from/to');
    }
    if (from >= to) {
      throw new BadRequestException('from должен быть раньше to');
    }

    const rows = await this.prisma.$queryRaw<
      Array<{ date: string; count: number }>
    >`
      SELECT
        to_char((delivery_from AT TIME ZONE ${tz})::date, 'YYYY-MM-DD') AS date,
        count(*)::int AS count
      FROM orders
      WHERE delivery_from >= ${from} AND delivery_from <= ${to}
      GROUP BY 1
      ORDER BY 1
    `;

    return rows;
  }

  async getDashboard(params: {
    from: string;
    to: string;
    upcomingHours?: number;
  }): Promise<OrderDashboard> {
    const from = new Date(params.from);
    const to = new Date(params.to);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      throw new BadRequestException('Некорректные from/to');
    }
    if (from >= to) {
      throw new BadRequestException('from должен быть раньше to');
    }

    const hours = params.upcomingHours ?? 3;
    const until = new Date(Date.now() + hours * 60 * 60 * 1000);

    const [delivered, pendingCount, upcoming] = await Promise.all([
      this.prisma.order.aggregate({
        _sum: { totalCost: true },
        _count: true,
        where: {
          status: 'delivered',
          deliveryFrom: { gte: from, lte: to },
        },
      }),
      this.prisma.order.count({
        where: {
          status: { notIn: ['delivered', 'cancelled'] },
          deliveryFrom: { gte: from, lte: to },
        },
      }),
      this.prisma.order.findMany({
        where: {
          status: { notIn: ['delivered', 'cancelled'] },
          deliveryFrom: { lte: until },
        },
        include: {
          items: { orderBy: { id: 'asc' } },
          discount: true,
          client: { select: { name: true } },
        },
        orderBy: { deliveryFrom: 'asc' },
        take: 5,
      }),
    ]);

    return {
      revenue: round2(Number(delivered._sum.totalCost ?? 0)),
      deliveredCount: delivered._count,
      pendingCount,
      upcoming: upcoming.map((o) => this.map(o)),
    };
  }

  async create(dto: CreateOrderDto, userId: number): Promise<Order> {
    const built = await this.buildOrderData(dto.items, dto.discountId);

    const effectiveDeliveryCost =
      dto.deliveryType === 'pickup' ? 0 : dto.deliveryCost;

    const dailyNumber = await this.nextDailyNumber();

    const row = await this.prisma.order.create({
      data: {
        dailyNumber,
        recipientName: dto.recipientName?.trim() || null,
        recipientPhone: dto.recipientPhone?.trim() || null,
        clientId: dto.clientId ?? null,
        deliveryType: dto.deliveryType,
        address: dto.address?.trim() || null,
        deliveryFrom: new Date(dto.deliveryFrom),
        deliveryTo: new Date(dto.deliveryTo),
        itemsTotal: built.itemsTotal,
        deliveryCost: effectiveDeliveryCost,
        discountId: built.discountId,
        discountAmount: built.discountAmount,
        totalCost: round2(
          built.itemsTotal + effectiveDeliveryCost - built.discountAmount,
        ),
        imageUrl: dto.imageUrl ?? null,
        note: dto.note ?? null,
        createdById: userId,
        items: { create: built.items },
      },
      include: {
        items: { orderBy: { id: 'asc' } },
        discount: true,
        client: { select: { name: true } },
      },
    });

    return this.map(row);
  }

  async quickSale(dto: QuickSaleDto, userId: number): Promise<Order> {
    let shopClient = await this.prisma.client.findFirst({
      where: { name: SHOP_CLIENT_NAME },
    });
    if (!shopClient) {
      shopClient = await this.prisma.client.create({
        data: {
          name: SHOP_CLIENT_NAME,
          comment: 'Системный клиент для продаж из магазина',
        },
      });
    }

    const built = await this.buildOrderData(dto.items as any, null);

    const now = new Date();
    const to = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const dailyNumber = await this.nextDailyNumber();

    const row = await this.prisma.$transaction(async (tx) => {
      for (const input of dto.items) {
        if (input.type !== 'product') continue;
        const productId = (input as any).productId as number;
        const quantity = Number(input.quantity);

        const batches = await tx.productSupply.findMany({
          where: { productId, quantityCurrent: { gt: 0 } },
          orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
        });

        let remaining = quantity;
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
              type: 'sale',
              quantity: -take,
              priceBuy: batch.priceBuy,
              priceSell: batch.priceSell,
              reason: 'Продажа из магазина',
              userId,
            },
          });

          remaining -= take;
        }

        if (remaining > 0) {
          throw new BadRequestException(
            'Недостаточно остатка для продажи',
          );
        }
      }

      return tx.order.create({
        data: {
          dailyNumber,
          recipientName: SHOP_CLIENT_NAME,
          recipientPhone: null,
          clientId: shopClient!.id,
          deliveryType: 'pickup',
          address: null,
          deliveryFrom: now,
          deliveryTo: to,
          itemsTotal: built.itemsTotal,
          deliveryCost: 0,
          discountId: null,
          discountAmount: 0,
          totalCost: built.itemsTotal,
          imageUrl: null,
          note: dto.note?.trim() || 'Продажа из магазина',
          status: 'delivered',
          paymentStatus: dto.paymentStatus ?? 'paid',
          createdById: userId,
          items: { create: built.items },
        },
        include: {
          items: { orderBy: { id: 'asc' } },
          discount: true,
          client: { select: { name: true } },
        },
      });
    });

    return this.map(row);
  }

  async update(id: number, dto: UpdateOrderDto): Promise<Order> {
    const exists = await this.prisma.order.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Заказ не найден');

    const itemsChanged = dto.items !== undefined;
    const discountChanged = dto.discountId !== undefined;
    const deliveryCostChanged = dto.deliveryCost !== undefined;
    const deliveryTypeChanged = dto.deliveryType !== undefined;
    const recompute =
      itemsChanged ||
      discountChanged ||
      deliveryCostChanged ||
      deliveryTypeChanged;

    let itemsData: any = undefined;
    let itemsTotal = Number(exists.itemsTotal);
    let discountId: number | null = exists.discountId;
    let discountAmount = Number(exists.discountAmount);

    const newDeliveryType = dto.deliveryType ?? exists.deliveryType;
    const newDeliveryCost =
      newDeliveryType === 'pickup'
        ? 0
        : dto.deliveryCost !== undefined
          ? dto.deliveryCost
          : Number(exists.deliveryCost);

    if (recompute) {
      if (itemsChanged) {
        const built = await this.buildOrderData(
          dto.items!,
          discountChanged ? dto.discountId : exists.discountId,
        );
        itemsTotal = built.itemsTotal;
        discountId = built.discountId;
        discountAmount = built.discountAmount;
        itemsData = { create: built.items };
      } else if (discountChanged) {
        discountId = dto.discountId ?? null;
        if (discountId) {
          const disc = await this.prisma.discount.findUnique({
            where: { id: discountId },
          });
          if (!disc) throw new BadRequestException('Скидка не найдена');
          discountAmount = round2((itemsTotal * Number(disc.percent)) / 100);
        } else {
          discountAmount = 0;
        }
      }
    }

    const totalCost = round2(itemsTotal + newDeliveryCost - discountAmount);

    const row = await this.prisma.$transaction(async (tx) => {
      if (itemsChanged) {
        await tx.orderItem.deleteMany({ where: { orderId: id } });
      }
      return tx.order.update({
        where: { id },
        data: {
          ...(dto.recipientName !== undefined && {
            recipientName: dto.recipientName?.trim() || null,
          }),
          ...(dto.recipientPhone !== undefined && {
            recipientPhone: dto.recipientPhone?.trim() || null,
          }),
          ...(dto.clientId !== undefined && { clientId: dto.clientId }),
          ...(dto.deliveryType !== undefined && {
            deliveryType: dto.deliveryType,
          }),
          ...(dto.address !== undefined && {
            address: dto.address?.trim() || null,
          }),
          ...(dto.deliveryFrom !== undefined && {
            deliveryFrom: new Date(dto.deliveryFrom),
          }),
          ...(dto.deliveryTo !== undefined && {
            deliveryTo: new Date(dto.deliveryTo),
          }),
          ...(deliveryCostChanged || deliveryTypeChanged
            ? { deliveryCost: newDeliveryCost }
            : {}),
          ...(recompute && {
            itemsTotal,
            discountId,
            discountAmount,
            totalCost,
          }),
          ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
          ...(dto.note !== undefined && { note: dto.note }),
          ...(itemsData && { items: itemsData }),
        },
        include: {
          items: { orderBy: { id: 'asc' } },
          discount: true,
          client: { select: { name: true } },
        },
      });
    });

    return this.map(row);
  }

  async updateStatus(
    id: number,
    dto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const exists = await this.prisma.order.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Заказ не найден');

    const row = await this.prisma.order.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.paymentStatus !== undefined && {
          paymentStatus: dto.paymentStatus,
        }),
      },
      include: {
        items: { orderBy: { id: 'asc' } },
        discount: true,
        client: { select: { name: true } },
      },
    });
    return this.map(row);
  }

  async remove(id: number): Promise<void> {
    const exists = await this.prisma.order.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Заказ не найден');
    await this.prisma.order.delete({ where: { id } });
  }

  private async nextDailyNumber(): Promise<number> {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);
    const countToday = await this.prisma.order.count({
      where: { createdAt: { gte: startOfDay, lt: endOfDay } },
    });
    return countToday + 1;
  }

  private async buildOrderData(
    items: CreateOrderDto['items'],
    discountId: number | null | undefined,
  ): Promise<{
    items: Array<{
      bouquetId?: number;
      productId?: number;
      name: string;
      quantity: number;
      pricePerUnit: number;
      lineTotal: number;
    }>;
    itemsTotal: number;
    discountId: number | null;
    discountAmount: number;
  }> {
    const bouquetIds = items
      .filter((i) => i.type === 'bouquet')
      .map((i) => (i as any).bouquetId as number);
    const productIds = items
      .filter((i) => i.type === 'product')
      .map((i) => (i as any).productId as number);

    const bouquetSet = new Set<number>();
    for (const id of bouquetIds) {
      if (bouquetSet.has(id)) {
        throw new BadRequestException('Букет не может повторяться в заказе');
      }
      bouquetSet.add(id);
    }

    const [bouquets, products] = await Promise.all([
      bouquetIds.length
        ? this.prisma.bouquet.findMany({
            where: { id: { in: bouquetIds }, disassembledAt: null },
            include: { items: true },
          })
        : Promise.resolve(
            [] as Array<{
              id: number;
              name: string;
              type: string;
              status: string;
              workCost: any;
              requestedPrice: any;
              items: any[];
            }>,
          ),
      productIds.length
        ? this.prisma.product.findMany({
            where: { id: { in: productIds } },
            include: {
              supplies: {
                where: { quantityCurrent: { gt: 0 } },
                orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
                // УБРАН take: 1 — нужны все партии для проверки остатка
              },
            },
          })
        : Promise.resolve(
            [] as Array<{ id: number; name: string; supplies: any[] }>,
          ),
    ]);

    if (bouquets.length !== bouquetIds.length) {
      throw new BadRequestException(
        'Один или несколько букетов не найдены или уже разобраны',
      );
    }
    if (products.length !== productIds.length) {
      throw new BadRequestException('Один или несколько товаров не найдены');
    }

    const bouquetMap = new Map<number, (typeof bouquets)[number]>(
      bouquets.map((b) => [b.id, b]),
    );
    const productMap = new Map<number, (typeof products)[number]>(
      products.map((p) => [p.id, p]),
    );

    const orderItems: Array<{
      bouquetId?: number;
      productId?: number;
      name: string;
      quantity: number;
      pricePerUnit: number;
      lineTotal: number;
    }> = [];

    for (const input of items) {
      if (input.type === 'bouquet') {
        const b = bouquetMap.get(input.bouquetId)!;
        const hasItems = b.items.length > 0;
        let unitPrice: number;

        if (hasItems) {
          const itemsSum = b.items.reduce(
            (s: number, i: any) =>
              s + Number(i.pricePerUnit) * Number(i.quantity),
            0,
          );
          unitPrice = round2(itemsSum + Number(b.workCost));
        } else {
          const requested =
            b.requestedPrice != null ? Number(b.requestedPrice) : null;
          unitPrice = round2(
            requested != null ? requested : Number(b.workCost),
          );
        }

        orderItems.push({
          bouquetId: b.id,
          name: b.name,
          quantity: 1,
          pricePerUnit: unitPrice,
          lineTotal: unitPrice,
        });
      } else {
        const p = productMap.get(input.productId)!;
        const supplies = p.supplies ?? [];
        const supply = supplies[0];
        if (!supply) {
          throw new BadRequestException(
            `Товар «${p.name}» отсутствует на складе`,
          );
        }

        const available = supplies.reduce(
          (sum, s) => sum + Number(s.quantityCurrent),
          0,
        );
        const qty = Number(input.quantity);
        if (available < qty) {
          throw new BadRequestException(
            `Товар «${p.name}»: на складе ${available}, нужно ${qty}`,
          );
        }

        const price = Number(supply.priceSell);
        orderItems.push({
          productId: p.id,
          name: p.name,
          quantity: qty,
          pricePerUnit: price,
          lineTotal: round2(price * qty),
        });
      }
    }

    const itemsTotal = round2(
      orderItems.reduce((s, i) => s + i.lineTotal, 0),
    );

    let resolvedDiscountId: number | null = null;
    let discountAmount = 0;
    if (discountId) {
      const disc = await this.prisma.discount.findUnique({
        where: { id: discountId },
      });
      if (!disc) throw new BadRequestException('Скидка не найдена');
      resolvedDiscountId = disc.id;
      discountAmount = round2((itemsTotal * Number(disc.percent)) / 100);
    }

    return {
      items: orderItems,
      itemsTotal,
      discountId: resolvedDiscountId,
      discountAmount,
    };
  }

  private map(row: any): Order {
    const items: OrderItem[] = row.items.map((i: any) => ({
      id: i.id,
      bouquetId: i.bouquetId,
      productId: i.productId,
      name: i.name,
      quantity: Number(i.quantity),
      pricePerUnit: Number(i.pricePerUnit),
      lineTotal: Number(i.lineTotal),
    }));

    return {
      id: row.id,
      dailyNumber: row.dailyNumber ?? null,
      recipientName: row.recipientName,
      recipientPhone: row.recipientPhone,
      clientId: row.clientId,
      clientName: row.client?.name ?? null,
      deliveryType: row.deliveryType as DeliveryType,
      address: row.address,
      deliveryFrom: row.deliveryFrom.toISOString(),
      deliveryTo: row.deliveryTo.toISOString(),
      itemsTotal: Number(row.itemsTotal),
      deliveryCost: Number(row.deliveryCost),
      discountId: row.discountId,
      discountName: row.discount?.name ?? null,
      discountPercent: row.discount ? Number(row.discount.percent) : null,
      discountAmount: Number(row.discountAmount),
      totalCost: Number(row.totalCost),
      imageUrl: row.imageUrl,
      note: row.note,
      status: row.status as OrderStatus,
      paymentStatus: row.paymentStatus as PaymentStatus,
      items,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}