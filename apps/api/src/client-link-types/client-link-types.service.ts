import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ClientLinkType } from '@flora/shared';

@Injectable()
export class ClientLinkTypesService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<ClientLinkType[]> {
    const rows = await this.prisma.clientLinkType.findMany({
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => ({ id: r.id, name: r.name }));
  }

  async create(name: string): Promise<ClientLinkType> {
    const trimmed = name.trim();
    try {
      const row = await this.prisma.clientLinkType.create({
        data: { name: trimmed },
      });
      return { id: row.id, name: row.name };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Тип «${trimmed}» уже существует`);
      }
      throw e;
    }
  }
}