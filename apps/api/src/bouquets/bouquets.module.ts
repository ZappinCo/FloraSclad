import { Module } from '@nestjs/common';
import { BouquetsService } from './bouquets.service';
import { BouquetsController } from './bouquets.controller';

@Module({
  providers: [BouquetsService],
  controllers: [BouquetsController],
})
export class BouquetsModule {}