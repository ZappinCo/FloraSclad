import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  Coefficient,
  Color,
  Dictionaries,
  Size,
} from '@flora/shared';

@Injectable()
export class DictionariesService {
  constructor(private prisma: PrismaService) {}

  // ============================================================
  // Чтение всех справочников
  // ============================================================

  async getAll(): Promise<Dictionaries> {
    const [colors, sizes, coefficients] = await Promise.all([
      this.prisma.color.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.size.findMany({ orderBy: { lengthCm: 'asc' } }),
      this.prisma.coefficient.findMany({ orderBy: { value: 'asc' } }),
    ]);

    return {
      colors: colors.map((c): Color => ({ id: c.id, name: c.name })),
      sizes: sizes.map((s): Size => ({ id: s.id, lengthCm: s.lengthCm })),
      coefficients: coefficients.map((c): Coefficient => ({
        id: c.id,
        value: Number(c.value),
      })),
    };
  }

  // ============================================================
  // Создание значений (creatable-селекты)
  // ============================================================

  async createColor(name: string): Promise<Color> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ConflictException('Название цвета не может быть пустым');
    }
    try {
      const row = await this.prisma.color.create({ data: { name: trimmed } });
      return { id: row.id, name: row.name };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Цвет «${trimmed}» уже существует`);
      }
      throw e;
    }
  }

  async createSize(lengthCm: number): Promise<Size> {
    try {
      const row = await this.prisma.size.create({ data: { lengthCm } });
      return { id: row.id, lengthCm: row.lengthCm };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Размер ${lengthCm} см уже существует`);
      }
      throw e;
    }
  }

  async createCoefficient(value: number): Promise<Coefficient> {
    try {
      const row = await this.prisma.coefficient.create({ data: { value } });
      return { id: row.id, value: Number(row.value) };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Коэффициент ${value} уже существует`);
      }
      throw e;
    }
  }
}