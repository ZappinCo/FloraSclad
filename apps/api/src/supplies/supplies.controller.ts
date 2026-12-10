import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SuppliesService } from './supplies.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import { CreateSupplyDocumentSchema } from '@flora/shared';
import type { CreateSupplyDocumentDto, UserPublic } from '@flora/shared';

@Controller('supplies')
@UseGuards(JwtAuthGuard)
export class SuppliesController {
  constructor(private supplies: SuppliesService) {}

  @Get()
  findAll() {
    return this.supplies.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.supplies.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateSupplyDocumentSchema))
    body: CreateSupplyDocumentDto,
    @CurrentUser() me: UserPublic,
  ) {
    return this.supplies.create(body, me.id);
  }
}