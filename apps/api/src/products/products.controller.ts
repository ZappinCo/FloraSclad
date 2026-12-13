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
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  CreateProductSchema,
  CreateSupplySchema,
  UpdateProductSchema,
  UpdateSupplyPriceSchema,
  WriteOffSchema,
} from '@flora/shared';
import type {
  CreateProductDto,
  CreateSupplyDto,
  GoodsType,
  UpdateProductDto,
  UpdateSupplyPriceDto,
  WriteOffDto,
} from '@flora/shared';

@Controller('products')
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(private products: ProductsService) { }

  @Get()
  findAll(
    @Query('type') type?: GoodsType,
    @Query('q') q?: string,
  ) {
    return this.products.findAll(type, q);
  }

  @Get(':id/movements')
  getMovements(@Param('id', ParseIntPipe) id: number) {
    return this.products.getMovements(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.products.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateProductSchema)) body: CreateProductDto,
  ) {
    return this.products.create(body);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateProductSchema)) body: UpdateProductDto,
  ) {
    return this.products.update(id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.products.remove(id);
  }

  @Post(':id/supplies')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  addSupply(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(CreateSupplySchema)) body: CreateSupplyDto,
  ) {
    return this.products.addSupply(id, body);
  }

  @Patch(':id/supplies/:supplyId/price')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  updateSupplyPrice(
    @Param('id', ParseIntPipe) id: number,
    @Param('supplyId', ParseIntPipe) supplyId: number,
    @Body(new ZodValidationPipe(UpdateSupplyPriceSchema))
    body: UpdateSupplyPriceDto,
  ) {
    return this.products.updateSupplyPrice(id, supplyId, body);
  }

  @Post(':id/write-offs')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  writeOff(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(WriteOffSchema)) body: WriteOffDto,
  ) {
    return this.products.writeOff(id, body);
  }
}