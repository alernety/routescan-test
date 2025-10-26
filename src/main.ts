import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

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
   * Configure CORS
   */
  app.enableCors({
    origin: configService.get('CORS_ORIGIN') ?? true,
    credentials: true,
  });

  /**
   * Configure swagger
   */
  if (configService.get('SWAGGER')) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Routescan Test')
      .setDescription('The test API description')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const openAPIObject = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(GLOBAL_PREFIX, app, openAPIObject, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
        urls: [{ url: 'swagger.json' }],
      },
      jsonDocumentUrl: 'swagger.json',
    });
  }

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
