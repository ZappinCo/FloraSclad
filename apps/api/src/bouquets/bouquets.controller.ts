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
import { BouquetsService } from './bouquets.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod.pipe';
import { CreateBouquetSchema } from '@flora/shared';
import type { CreateBouquetDto, UserPublic } from '@flora/shared';

@Controller('bouquets')
@UseGuards(JwtAuthGuard)
export class BouquetsController {
  constructor(private bouquets: BouquetsService) {}

  @Get()
  findAll() {
    return this.bouquets.findAll();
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

  @Patch(':id/disassemble')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  disassemble(@Param('id', ParseIntPipe) id: number) {
    return this.bouquets.disassemble(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.bouquets.remove(id);
  }
}