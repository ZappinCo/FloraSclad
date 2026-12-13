import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateInventoryGroupDto,
  InventoryGroup,
} from '@flora/shared';

@Injectable()
export class InventoryGroupsService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<InventoryGroup[]> {
    const rows = await this.prisma.inventoryGroup.findMany({
      include: { color: true },
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type as 'flowers' | 'grass',
      colorId: r.colorId,
      colorName: r.color?.name ?? null,
    }));
  }

  async create(dto: CreateInventoryGroupDto): Promise<InventoryGroup> {
    try {
      const row = await this.prisma.inventoryGroup.create({
        data: {
          name: dto.name.trim(),
          type: dto.type,
          colorId: dto.colorId ?? null,
        },
        include: { color: true },
      });
      return {
        id: row.id,
        name: row.name,
        type: row.type as 'flowers' | 'grass',
        colorId: row.colorId,
        colorName: row.color?.name ?? null,
      };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Группа «${dto.name}» уже существует`);
      }
      throw e;
    }
  }
}