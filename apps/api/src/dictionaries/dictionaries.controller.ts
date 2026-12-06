import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { DictionariesService } from './dictionaries.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  CreateCoefficientSchema,
  CreateColorSchema,
  CreateSizeSchema,
} from '@flora/shared';
import type {
  CreateCoefficientDto,
  CreateColorDto,
  CreateSizeDto,
} from '@flora/shared';

@Controller('dictionaries')
@UseGuards(JwtAuthGuard)
export class DictionariesController {
  constructor(private dict: DictionariesService) {}

  @Get()
  getAll() {
    return this.dict.getAll();
  }

  @Post('colors')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')  // ← было ('admin', 'manager')
  createColor(
    @Body(new ZodValidationPipe(CreateColorSchema)) body: CreateColorDto,
  ) {
    return this.dict.createColor(body.name);
  }

  @Post('sizes')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  createSize(
    @Body(new ZodValidationPipe(CreateSizeSchema)) body: CreateSizeDto,
  ) {
    return this.dict.createSize(body.lengthCm);
  }

  @Post('coefficients')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  createCoefficient(
    @Body(new ZodValidationPipe(CreateCoefficientSchema))
    body: CreateCoefficientDto,
  ) {
    return this.dict.createCoefficient(body.value);
  }
}