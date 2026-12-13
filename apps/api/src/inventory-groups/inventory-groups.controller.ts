import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { InventoryGroupsService } from './inventory-groups.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import { CreateInventoryGroupSchema } from '@flora/shared';
import type { CreateInventoryGroupDto } from '@flora/shared';

@Controller('inventory-groups')
@UseGuards(JwtAuthGuard)
export class InventoryGroupsController {
  constructor(private groups: InventoryGroupsService) {}

  @Get()
  findAll() {
    return this.groups.findAll();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateInventoryGroupSchema))
    body: CreateInventoryGroupDto,
  ) {
    return this.groups.create(body);
  }
}