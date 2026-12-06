import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthResponse, LoginDto, RegisterDto, UserPublic } from '@flora/shared';

@Injectable()
export class AuthService {
  constructor(
    private users: UsersService,
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async getBootstrapStatus() {
    const count = await this.prisma.user.count();
    const allowPublic = this.config.get<string>('ALLOW_PUBLIC_REGISTRATION', 'false') === 'true';
    return {
      needsBootstrap: count === 0,
      registrationOpen: count === 0 || allowPublic,
      userCount: count,
    };
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const count = await this.prisma.user.count();
    const allowPublic = this.config.get<string>('ALLOW_PUBLIC_REGISTRATION', 'false') === 'true';

    if (count > 0 && !allowPublic) {
      throw new ForbiddenException(
        'Публичная регистрация закрыта. Обратитесь к администратору.',
      );
    }

    // Первый пользователь всегда админ
    const role = count === 0 ? 'admin' : (dto.role ?? 'florist');

    const user = await this.users.create({ ...dto, role });
    return this.issueToken(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.users.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Неверный email или пароль');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Неверный email или пароль');

    return this.issueToken(this.users.toPublic(user));
  }

  private issueToken(user: UserPublic): AuthResponse {
    const accessToken = this.jwt.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return { accessToken, user };
  }
}