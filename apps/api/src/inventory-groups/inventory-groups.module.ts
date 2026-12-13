import { Module } from '@nestjs/common';
import { InventoryGroupsService } from './inventory-groups.service';
import { InventoryGroupsController } from './inventory-groups.controller';

@Module({
  providers: [InventoryGroupsService],
  controllers: [InventoryGroupsController],
})
export class InventoryGroupsModule {}