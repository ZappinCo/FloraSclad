import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import { CreateDiscountSchema } from '@flora/shared';
import type { CreateDiscountDto } from '@flora/shared';

@Controller('discounts')
@UseGuards(JwtAuthGuard)
export class DiscountsController {
  constructor(private discounts: DiscountsService) {}

  @Get()
  findAll() {
    return this.discounts.findAll();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateDiscountSchema)) body: CreateDiscountDto,
  ) {
    return this.discounts.create(body.name, body.percent);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.discounts.remove(id);
  }
}