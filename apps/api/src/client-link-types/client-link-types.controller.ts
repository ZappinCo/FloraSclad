import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ClientLinkTypesService } from './client-link-types.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import { CreateClientLinkTypeSchema } from '@flora/shared';
import type { CreateClientLinkTypeDto } from '@flora/shared';

@Controller('client-link-types')
@UseGuards(JwtAuthGuard)
export class ClientLinkTypesController {
  constructor(private types: ClientLinkTypesService) {}

  @Get()
  findAll() {
    return this.types.findAll();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateClientLinkTypeSchema))
    body: CreateClientLinkTypeDto,
  ) {
    return this.types.create(body.name);
  }
}