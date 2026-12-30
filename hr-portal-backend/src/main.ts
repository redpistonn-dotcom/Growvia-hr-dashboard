import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // 4000 by default: the frontend uses 3000.
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
