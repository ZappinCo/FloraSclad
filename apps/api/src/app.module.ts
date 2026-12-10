import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { DictionariesModule } from './dictionaries/dictionaries.module';
import { ProductsModule } from './products/products.module';
import { UploadsModule } from './uploads/uploads.module';
import { SuppliesModule } from './supplies/supplies.module';
import { BouquetsModule } from './bouquets/bouquets.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    DictionariesModule,
    ProductsModule,
    UploadsModule,
    SuppliesModule,
    BouquetsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}