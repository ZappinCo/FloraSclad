import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({
    origin: [
      'https://zappinco.github.io/', // ваш фронтенд на GitHub Pages
      'http://localhost:5173',             // для локальной разработки
    ],
    credentials: true,
  });

  app.setGlobalPrefix('api');
  app.enableCors({ origin: true, credentials: true });
  console.log('DATABASE_URL:', process.env.DATABASE_URL);

  // Раздаём /uploads/* из папки uploads/.
  // ВАЖНО: setGlobalPrefix('api') к статике НЕ применяется — путь будет /uploads/xxx,
  // а не /api/uploads/xxx.
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
    maxAge: '7d',
  });

  await app.listen(3000, '0.0.0.0');
  console.log('API: http://localhost:3000/api');
  console.log('Uploads: http://localhost:3000/uploads/*');
}
bootstrap();