import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';

import { AppModule } from './app.module.js';
import { ConfigService } from './config/config.service.js';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  const configService = app.get(ConfigService);

  /**
   * Configure global prefix
   */
  const GLOBAL_PREFIX = configService.get('GLOBAL_PREFIX');
  app.setGlobalPrefix(GLOBAL_PREFIX);

  /**
   * Launch application
   */
  await app.listen(
    configService.get('REST_PORT'),
    configService.get('REST_HOST'),
  );

  const serverUrl = await app.getUrl();
  Logger.log(`Server is running at ${serverUrl + GLOBAL_PREFIX}`, 'Bootstrap');
}

void bootstrap();
