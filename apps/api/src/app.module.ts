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
import { DiscountsModule } from './discounts/discounts.module';
import { OrdersModule } from './orders/orders.module';
import { ClientsModule } from './clients/clients.module';
import { ClientLinkTypesModule } from './client-link-types/client-link-types.module';
import { HealthController } from './health.controller';
import { InventoriesModule } from './inventories/inventories.module';
import { InventoryGroupsModule } from './inventory-groups/inventory-groups.module';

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
    DiscountsModule,
    OrdersModule,
    ClientsModule,
    ClientLinkTypesModule,
    InventoriesModule,
    InventoryGroupsModule,
  ],
  controllers: [HealthController],
})
export class AppModule { }