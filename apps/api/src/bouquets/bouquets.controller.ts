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
import { BouquetsService } from './bouquets.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  CreateBouquetSchema,
  UpdateBouquetSchema,
  UpdateBouquetStatusSchema,
} from '@flora/shared';
import type {
  BouquetFilter,
  CreateBouquetDto,
  UpdateBouquetDto,
  UpdateBouquetStatusDto,
  UserPublic,
} from '@flora/shared';

@Controller('bouquets')
@UseGuards(JwtAuthGuard)
export class BouquetsController {
  constructor(private bouquets: BouquetsService) {}

  @Get()
  findAll(@Query('filter') filter?: BouquetFilter) {
    return this.bouquets.findAll(filter ?? 'all');
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bouquets.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateBouquetSchema)) body: CreateBouquetDto,
    @CurrentUser() me: UserPublic,
  ) {
    return this.bouquets.create(body, me.id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateBouquetSchema)) body: UpdateBouquetDto,
  ) {
    return this.bouquets.update(id, body);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateBouquetStatusSchema))
    body: UpdateBouquetStatusDto,
  ) {
    return this.bouquets.updateStatus(id, body.status);
  }

  @Patch(':id/disassemble')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  disassemble(@Param('id', ParseIntPipe) id: number) {
    return this.bouquets.disassemble(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.bouquets.remove(id);
  }
}