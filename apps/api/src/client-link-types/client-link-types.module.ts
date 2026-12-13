import { Module } from '@nestjs/common';
import { ClientLinkTypesService } from './client-link-types.service';
import { ClientLinkTypesController } from './client-link-types.controller';

@Module({
  providers: [ClientLinkTypesService],
  controllers: [ClientLinkTypesController],
  exports: [ClientLinkTypesService],
})
export class ClientLinkTypesModule {}