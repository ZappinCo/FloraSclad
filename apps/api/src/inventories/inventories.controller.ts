import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InventoriesService } from './inventories.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  AddInventoryItemSchema,
  FinishInventorySchema,
  UpdateInventoryItemSchema,
} from '@flora/shared';
import type {
  AddInventoryItemDto,
  FinishInventoryDto,
  UpdateInventoryItemDto,
  UserPublic,
} from '@flora/shared';

@Controller('inventories')
@UseGuards(JwtAuthGuard)
export class InventoriesController {
  constructor(private inventories: InventoriesService) {}

  @Get()
  findAll() {
    return this.inventories.findAll();
  }

  @Get('current')
  getCurrent() {
    return this.inventories.getCurrent();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.inventories.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(@CurrentUser() me: UserPublic) {
    return this.inventories.create(me.id);
  }

  @Patch(':id/items/:itemId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  updateItem(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body(new ZodValidationPipe(UpdateInventoryItemSchema))
    body: UpdateInventoryItemDto,
  ) {
    return this.inventories.updateItem(id, itemId, body);
  }

  @Post(':id/items')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  addItem(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(AddInventoryItemSchema))
    body: AddInventoryItemDto,
  ) {
    return this.inventories.addItem(id, body);
  }

  @Delete(':id/items/:itemId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  removeItem(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    return this.inventories.removeItem(id, itemId);
  }

  @Post(':id/finish')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  finish(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(FinishInventorySchema))
    body: FinishInventoryDto,
  ) {
    return this.inventories.finish(id, body);
  }

  @Post(':id/cancel')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.inventories.cancel(id);
  }
}