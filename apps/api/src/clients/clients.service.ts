import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  Client,
  ClientDate,
  ClientDateIcon,
  ClientLink,
  ClientListItem,
  ClientOrderSummary,
  ClientsStats,
  CreateClientDateDto,
  CreateClientDto,
  CreateClientLinkDto,
  OrderStatus,
  UpdateClientDto,
} from '@flora/shared';

/** Порог «постоянного клиента» — 3+ заказа */
const REGULAR_THRESHOLD = 3;

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Список клиентов с фильтрами
  // ============================================================

  async findAll(params: {
    filter?: 'all' | 'regular' | 'new';
    q?: string;
  }): Promise<ClientListItem[]> {
    const where: any = {};
    if (params.q?.trim()) {
      const q = params.q.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { address: { contains: q, mode: 'insensitive' } },
      ];
    }

    const clients = await this.prisma.client.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    if (clients.length === 0) return [];

    const stats = await this.prisma.order.groupBy({
      by: ['clientId'],
      _count: { _all: true },
      _sum: { totalCost: true },
      _max: { deliveryFrom: true },
      where: { clientId: { in: clients.map((c) => c.id) } },
    });

    const statsMap = new Map(
      stats.map((s) => [s.clientId!, s]),
    );

    let items: ClientListItem[] = clients.map((c) => {
      const s = statsMap.get(c.id);
      const count = s?._count._all ?? 0;
      const spent = Number(s?._sum.totalCost ?? 0);
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        address: c.address,
        ordersCount: count,
        totalSpent: round2(spent),
        lastOrderDate: s?._max.deliveryFrom?.toISOString() ?? null,
        isRegular: count >= REGULAR_THRESHOLD,
      };
    });

    if (params.filter === 'regular') {
      items = items.filter((i) => i.isRegular);
    } else if (params.filter === 'new') {
      items = items.filter((i) => !i.isRegular);
    }

    return items;
  }

  // ============================================================
  // Общая статистика (для шапки ClientsPage)
  // ============================================================

  async getStats(): Promise<ClientsStats> {
    const total = await this.prisma.client.count();
    const groups = await this.prisma.order.groupBy({
      by: ['clientId'],
      _count: { _all: true },
      where: { clientId: { not: null } },
    });
    const regular = groups.filter(
      (g) => g._count._all >= REGULAR_THRESHOLD,
    ).length;
    return { total, regular };
  }

  // ============================================================
  // Один клиент со всем содержимым
  // ============================================================

  async findOne(id: number): Promise<Client> {
    const row = await this.prisma.client.findUnique({
      where: { id },
      include: {
        links: { include: { type: true }, orderBy: { id: 'asc' } },
        dates: { orderBy: { date: 'asc' } },
        orders: {
          include: { items: true },
          orderBy: { deliveryFrom: 'desc' },
          take: 50,
        },
      },
    });
    if (!row) throw new NotFoundException('Клиент не найден');

    // Для точной статистики — отдельные агрегаты (не только последние 50)
    const [ordersCount, totalSpentAgg, lastOrder] = await Promise.all([
      this.prisma.order.count({ where: { clientId: id } }),
      this.prisma.order.aggregate({
        _sum: { totalCost: true },
        where: { clientId: id },
      }),
      this.prisma.order.findFirst({
        where: { clientId: id },
        orderBy: { deliveryFrom: 'desc' },
        select: { deliveryFrom: true },
      }),
    ]);

    const totalSpent = Number(totalSpentAgg._sum.totalCost ?? 0);

    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      address: row.address,
      comment: row.comment,
      links: row.links.map((l): ClientLink => ({
        id: l.id,
        typeId: l.typeId,
        typeName: l.type.name,
        value: l.value,
      })),
      dates: row.dates.map((d): ClientDate => ({
        id: d.id,
        date: d.date.toISOString().slice(0, 10),
        label: d.label,
        iconType: (d.iconType as ClientDateIcon | null) ?? null,
      })),
      stats: {
        totalOrders: ordersCount,
        totalSpent: round2(totalSpent),
        averageCheck:
          ordersCount > 0 ? round2(totalSpent / ordersCount) : 0,
        lastOrderDate: lastOrder?.deliveryFrom?.toISOString() ?? null,
        isRegular: ordersCount >= REGULAR_THRESHOLD,
      },
      orders: row.orders.map((o): ClientOrderSummary => {
        const names = o.items.map((i) => i.name);
        const title =
          names.length <= 3
            ? names.join(' + ') || `Заказ #${o.id}`
            : `${names.slice(0, 3).join(' + ')} + ещё ${names.length - 3}`;
        return {
          id: o.id,
          title,
          totalCost: Number(o.totalCost),
          deliveryFrom: o.deliveryFrom.toISOString(),
          status: o.status as OrderStatus,
        };
      }),
      createdAt: row.createdAt.toISOString(),
    };
  }

  // ============================================================
  // CRUD
  // ============================================================

  async create(dto: CreateClientDto): Promise<Client> {
    const row = await this.prisma.client.create({
      data: {
        name: dto.name.trim(),
        phone: dto.phone?.trim() || null,
        address: dto.address?.trim() || null,
        comment: dto.comment?.trim() || null,
      },
    });
    return this.findOne(row.id);
  }

  async update(id: number, dto: UpdateClientDto): Promise<Client> {
    const exists = await this.prisma.client.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Клиент не найден');

    await this.prisma.client.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.phone !== undefined && {
          phone: dto.phone?.trim() || null,
        }),
        ...(dto.address !== undefined && {
          address: dto.address?.trim() || null,
        }),
        ...(dto.comment !== undefined && {
          comment: dto.comment?.trim() || null,
        }),
      },
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const exists = await this.prisma.client.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Клиент не найден');
    // Заказы останутся, clientId станет null (onDelete: SetNull)
    await this.prisma.client.delete({ where: { id } });
  }

  // ============================================================
  // Ссылки (Telegram, Instagram, ...)
  // ============================================================

  async addLink(clientId: number, dto: CreateClientLinkDto): Promise<Client> {
    const [client, type] = await Promise.all([
      this.prisma.client.findUnique({ where: { id: clientId } }),
      this.prisma.clientLinkType.findUnique({ where: { id: dto.typeId } }),
    ]);
    if (!client) throw new NotFoundException('Клиент не найден');
    if (!type) throw new BadRequestException('Тип ссылки не найден');

    await this.prisma.clientLink.create({
      data: {
        clientId,
        typeId: dto.typeId,
        value: dto.value.trim(),
      },
    });
    return this.findOne(clientId);
  }

  async removeLink(clientId: number, linkId: number): Promise<Client> {
    const link = await this.prisma.clientLink.findFirst({
      where: { id: linkId, clientId },
    });
    if (!link) throw new NotFoundException('Ссылка не найдена');
    await this.prisma.clientLink.delete({ where: { id: linkId } });
    return this.findOne(clientId);
  }

  // ============================================================
  // Важные даты
  // ============================================================

  async addDate(
    clientId: number,
    dto: CreateClientDateDto,
  ): Promise<Client> {
    const client = await this.prisma.client.findUnique({
      where: { id: clientId },
    });
    if (!client) throw new NotFoundException('Клиент не найден');

    await this.prisma.clientDate.create({
      data: {
        clientId,
        date: new Date(`${dto.date}T00:00:00.000Z`),
        label: dto.label.trim(),
        iconType: dto.iconType ?? null,
      },
    });
    return this.findOne(clientId);
  }

  async removeDate(clientId: number, dateId: number): Promise<Client> {
    const date = await this.prisma.clientDate.findFirst({
      where: { id: dateId, clientId },
    });
    if (!date) throw new NotFoundException('Дата не найдена');
    await this.prisma.clientDate.delete({ where: { id: dateId } });
    return this.findOne(clientId);
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}