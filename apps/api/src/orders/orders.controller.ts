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
  Query,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  CreateOrderSchema,
  QuickSaleSchema,
  UpdateOrderSchema,
  UpdateOrderStatusSchema,
} from '@flora/shared';
import type {
  CreateOrderDto,
  OrderStatus,
  QuickSaleDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
  UserPublic,
} from '@flora/shared';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Get()
  findAll(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: OrderStatus,
  ) {
    return this.orders.findAll({ from, to, status });
  }

  @Get('calendar')
  getCalendar(
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('timezone') timezone?: string,
  ) {
    return this.orders.getCalendar({ from, to, timezone });
  }

  @Get('dashboard')
  getDashboard(
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('upcomingHours') upcomingHours?: string,
  ) {
    return this.orders.getDashboard({
      from,
      to,
      upcomingHours: upcomingHours ? Number(upcomingHours) : undefined,
    });
  }

  @Post('quick-sale')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  quickSale(
    @Body(new ZodValidationPipe(QuickSaleSchema)) body: QuickSaleDto,
    @CurrentUser() me: UserPublic,
  ) {
    return this.orders.quickSale(body, me.id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.orders.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateOrderSchema)) body: CreateOrderDto,
    @CurrentUser() me: UserPublic,
  ) {
    return this.orders.create(body, me.id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateOrderSchema)) body: UpdateOrderDto,
  ) {
    return this.orders.update(id, body);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateOrderStatusSchema))
    body: UpdateOrderStatusDto,
  ) {
    return this.orders.updateStatus(id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.orders.remove(id);
  }
}