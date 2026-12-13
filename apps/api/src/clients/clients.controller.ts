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
import { ClientsService } from './clients.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod.pipe';
import {
  CreateClientDateSchema,
  CreateClientLinkSchema,
  CreateClientSchema,
  UpdateClientSchema,
} from '@flora/shared';
import type {
  CreateClientDateDto,
  CreateClientDto,
  CreateClientLinkDto,
  UpdateClientDto,
} from '@flora/shared';

@Controller('clients')
@UseGuards(JwtAuthGuard)
export class ClientsController {
  constructor(private clients: ClientsService) {}

  @Get()
  findAll(
    @Query('filter') filter?: 'all' | 'regular' | 'new',
    @Query('q') q?: string,
  ) {
    return this.clients.findAll({ filter, q });
  }

  // ⚠️ ДО /:id
  @Get('stats')
  getStats() {
    return this.clients.getStats();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clients.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  create(
    @Body(new ZodValidationPipe(CreateClientSchema)) body: CreateClientDto,
  ) {
    return this.clients.create(body);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateClientSchema)) body: UpdateClientDto,
  ) {
    return this.clients.update(id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clients.remove(id);
  }

  // ---- Ссылки ----

  @Post(':id/links')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  addLink(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(CreateClientLinkSchema))
    body: CreateClientLinkDto,
  ) {
    return this.clients.addLink(id, body);
  }

  @Delete(':id/links/:linkId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  removeLink(
    @Param('id', ParseIntPipe) id: number,
    @Param('linkId', ParseIntPipe) linkId: number,
  ) {
    return this.clients.removeLink(id, linkId);
  }

  // ---- Даты ----

  @Post(':id/dates')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  addDate(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(CreateClientDateSchema))
    body: CreateClientDateDto,
  ) {
    return this.clients.addDate(id, body);
  }

  @Delete(':id/dates/:dateId')
  @UseGuards(RolesGuard)
  @Roles('admin', 'florist')
  removeDate(
    @Param('id', ParseIntPipe) id: number,
    @Param('dateId', ParseIntPipe) dateId: number,
  ) {
    return this.clients.removeDate(id, dateId);
  }
}