import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateUserDto,
  UpdateUserDto,
  UserPublic,
  UserRole,
} from '@flora/shared';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // ---- Аутентификация ----

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: number) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async create(dto: {
    email: string;
    password: string;
    name: string;
    role?: string;
  }): Promise<UserPublic> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email уже занят');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        role: dto.role ?? 'florist',
      },
    });

    return this.toPublic(user);
  }

  toPublic(user: {
    id: number;
    email: string;
    name: string;
    role: string;
    createdAt: Date;
  }): UserPublic {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      createdAt: user.createdAt.toISOString(),
    };
  }

  // ---- Управление пользователями (admin) ----

  async findAll(): Promise<UserPublic[]> {
    const users = await this.prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
    return users.map((u) => this.toPublic(u));
  }

  async adminCreate(dto: CreateUserDto): Promise<UserPublic> {
    return this.create(dto);
  }

  async update(
    id: number,
    dto: UpdateUserDto,
    actorId: number,
  ): Promise<UserPublic> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    // Нельзя понизить себя (потеряешь доступ)
    if (id === actorId && dto.role && dto.role !== 'admin') {
      throw new ForbiddenException(
        'Нельзя понизить собственную роль. Попросите другого админа.',
      );
    }

    // Нельзя понизить последнего админа
    if (
      user.role === 'admin' &&
      dto.role &&
      dto.role !== 'admin'
    ) {
      const adminCount = await this.prisma.user.count({
        where: { role: 'admin' },
      });
      if (adminCount <= 1) {
        throw new ForbiddenException(
          'Нельзя понизить последнего администратора',
        );
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.role !== undefined && { role: dto.role }),
      },
    });
    return this.toPublic(updated);
  }

  async changePassword(id: number, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    if (newPassword.length < 6) {
      throw new BadRequestException('Пароль должен быть не короче 6 символов');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }

  async remove(id: number, actorId: number): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    if (id === actorId) {
      throw new ForbiddenException('Нельзя удалить свою учётную запись');
    }

    if (user.role === 'admin') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'admin' },
      });
      if (adminCount <= 1) {
        throw new ForbiddenException(
          'Нельзя удалить последнего администратора',
        );
      }
    }

    await this.prisma.user.delete({ where: { id } });
  }
}