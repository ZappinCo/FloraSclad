import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  ChangePasswordSchema,
  CreateUserSchema,
  UpdateUserSchema,
} from '@flora/shared';
import type {
  ChangePasswordDto,
  CreateUserDto,
  UpdateUserDto,
  UserPublic,
} from '@flora/shared';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get()
  findAll(): Promise<UserPublic[]> {
    return this.users.findAll();
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(CreateUserSchema)) body: CreateUserDto,
  ): Promise<UserPublic> {
    return this.users.adminCreate(body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateUserSchema)) body: UpdateUserDto,
    @CurrentUser() me: UserPublic,
  ): Promise<UserPublic> {
    return this.users.update(id, body, me.id);
  }

  @Patch(':id/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  changePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(ChangePasswordSchema))
    body: ChangePasswordDto,
  ): Promise<void> {
    return this.users.changePassword(id, body.password);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() me: UserPublic,
  ): Promise<void> {
    return this.users.remove(id, me.id);
  }
}