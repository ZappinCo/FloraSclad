import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { ProductsModule } from './products/products.module';
import { DictionariesModule } from './dictionaries/dictionaries.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    AuthModule,
    DictionariesModule,
    ProductsModule,
    UploadsModule,
  ],
  controllers: [HealthController],
})
export class AppModule { }